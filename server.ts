import path            from "path";
import fs              from "fs";
import { fileURLToPath } from "url";
import cors from "cors";
import express, {
  Request, Response, NextFunction, RequestHandler,
} from "express";
import helmet           from "helmet";
import cors             from "cors";
import rateLimit        from "express-rate-limit";
import multer           from "multer";
import bcrypt           from "bcryptjs";
import jwt              from "jsonwebtoken";
import sqlite3          from "sqlite3";
import dotenv           from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

// ── Environment validation ────────────────────────────────────────────────────
const REQUIRED_ENV = ["JWT_SECRET"] as const;
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    console.error(`[FATAL] Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const JWT_SECRET  = process.env.JWT_SECRET as string;
const PORT        = parseInt(process.env.PORT ?? "3000", 10);
const NODE_ENV    = process.env.NODE_ENV ?? "development";
const IS_PROD     = NODE_ENV === "production";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173,http://localhost:3000").split(",");

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// ── Uploads directory ─────────────────────────────────────────────────────────
const UPLOADS_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ── Logger ────────────────────────────────────────────────────────────────────
const log = {
  info:  (...args: unknown[]) => console.log (`[INFO] `,  ...args),
  warn:  (...args: unknown[]) => console.warn(`[WARN] `,  ...args),
  error: (...args: unknown[]) => console.error(`[ERROR]`, ...args),
};

// ─────────────────────────────────────────────────────────────────────────────
//  DATABASE
// ─────────────────────────────────────────────────────────────────────────────

const db = new sqlite3.Database("namma_kelsa.db", (err) => {
  if (err) { log.error("Failed to open database:", err.message); process.exit(1); }
  log.info("SQLite connected.");
});

/** Promise wrapper for db.run */
function dbRun(sql: string, params: unknown[] = []): Promise<sqlite3.RunResult> {
  return new Promise((resolve, reject) =>
    db.run(sql, params, function (err) { err ? reject(err) : resolve(this); })
  );
}

/** Promise wrapper for db.get */
function dbGet<T = unknown>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return new Promise((resolve, reject) =>
    db.get(sql, params, (err, row) => { err ? reject(err) : resolve(row as T); })
  );
}

/** Promise wrapper for db.all */
function dbAll<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  return new Promise((resolve, reject) =>
    db.all(sql, params, (err, rows) => { err ? reject(err) : resolve(rows as T[]); })
  );
}

db.serialize(() => {
  db.run(`PRAGMA journal_mode=WAL`);
  db.run(`PRAGMA foreign_keys=ON`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    username   TEXT UNIQUE NOT NULL,
    email      TEXT UNIQUE NOT NULL,
    phone      TEXT UNIQUE NOT NULL,
    password   TEXT NOT NULL,
    role       TEXT CHECK(role IN ('worker','customer')),
    isVerified INTEGER DEFAULT 0,
    createdAt  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS skills (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS workers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    userId      INTEGER UNIQUE,
    name        TEXT,
    phone       TEXT,
    skillId     INTEGER,
    wage        INTEGER,
    location    TEXT,
    description TEXT,
    imageUrl    TEXT,
    isAvailable INTEGER DEFAULT 1,
    FOREIGN KEY(userId)  REFERENCES users(id),
    FOREIGN KEY(skillId) REFERENCES skills(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reviews (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    workerId   INTEGER,
    customerId INTEGER,
    rating     INTEGER,
    comment    TEXT,
    createdAt  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(workerId) REFERENCES workers(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS otp_store (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    email     TEXT,
    otp       TEXT,
    type      TEXT,
    expiresAt INTEGER,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS job_requests (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    customerId    INTEGER,
    workerId      INTEGER,
    service       TEXT,
    description   TEXT,
    location      TEXT,
    scheduledDate TEXT,
    status        TEXT DEFAULT 'pending',
    amount        REAL,
    createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(customerId) REFERENCES users(id),
    FOREIGN KEY(workerId)   REFERENCES workers(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS work_photos (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    workerId  INTEGER,
    imageUrl  TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(workerId) REFERENCES workers(id)
  )`);

  db.get("SELECT count(*) as count FROM skills", (err, row: any) => {
    if (!err && row?.count === 0) {
      const skills = ["Painter","Plumber","Electrician","Gardener","Carpenter","Mason","Driver"];
      const stmt = db.prepare("INSERT INTO skills (name) VALUES (?)");
      skills.forEach(s => stmt.run(s));
      stmt.finalize();
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface JwtPayload { id: number; role: string; }
interface AuthRequest extends Request { user?: JwtPayload; }

// ─────────────────────────────────────────────────────────────────────────────
//  UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function sendOtp(phone: string, otp: string, purpose: string): void {
  // Replace with Twilio / MSG91 / Fast2SMS in production
  log.info(`📱 OTP [${purpose}] → Phone: ${phone} | OTP: ${otp}`);
}

function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

/** Wraps an async route handler so errors propagate to the global error handler */
function asyncHandler(
  fn: (req: AuthRequest, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => fn(req as AuthRequest, res, next).catch(next);
}

function baseImageUrl(req: Request): string {
  return `${req.protocol}://${req.get("host")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
//  MULTER  –  file upload config
// ─────────────────────────────────────────────────────────────────────────────

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename:    (_req, file, cb) =>
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname).toLowerCase()}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP and GIF images are allowed."));
    }
  },
});

// ─────────────────────────────────────────────────────────────────────────────
//  MIDDLEWARE
// ─────────────────────────────────────────────────────────────────────────────

/** Validate required body fields.  Usage: validate("email","password") */
function validate(...fields: string[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const missing = fields.filter(f => !req.body?.[f]?.toString().trim());
    if (missing.length) {
      res.status(400).json({ error: `Missing required fields: ${missing.join(", ")}` });
      return;
    }
    next();
  };
}

/** JWT authentication – attaches req.user or returns 401/403 */
const authenticateToken: RequestHandler = (req: AuthRequest, res, next) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const token = auth.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET) as JwtPayload;
    next();
  } catch {
    res.status(403).json({ error: "Token is invalid or expired." });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  APP  –  initialise
// ─────────────────────────────────────────────────────────────────────────────

const app = express();

app.use((req, res, next) => {

  res.header(
    "Access-Control-Allow-Origin",
    "*"
  );

  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );



  if (req.method === "OPTIONS") {

    return res.sendStatus(200);
  }



  next();
});

app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.options("*", cors());

// ── Security headers ──────────────────────────────────────────────────────────
app.use(

  helmet({

    contentSecurityPolicy:

      process.env.NODE_ENV === "production"

        ? undefined

        : false

  })

);

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / Postman in dev; enforce list in prod
      if (!origin || !IS_PROD || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed.`));
      }
    },
    credentials: true,
  })
);

// ── Rate limiting ─────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many authentication attempts. Please wait 15 minutes." },
});

app.use(globalLimiter);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// ── Static file serving ───────────────────────────────────────────────────────
app.use("/uploads", express.static(UPLOADS_DIR));




app.post(

  "/api/upload-profile-image",

  authenticateToken,

  upload.single("photo"),

  asyncHandler(async (
    req: AuthRequest,
    res
  ) => {

    if (!req.file) {

      res.status(400).json({
        error: "No image uploaded"
      });

      return;
    }



    const imageUrl =
      `/uploads/${req.file.filename}`;



    await dbRun(

      `UPDATE workers
       SET imageUrl = ?
       WHERE userId = ?`,

      [
        imageUrl,
        req.user!.id
      ]
    );



    res.json({

      success: true,

      imageUrl:
        `${baseImageUrl(req)}${imageUrl}`
    });
  })
);




// ─────────────────────────────────────────────────────────────────────────────
//  AUTH ROUTES
// ─────────────────────────────────────────────────────────────────────────────

const authRouter = express.Router();
authRouter.use(authLimiter);

// POST /api/auth/register
authRouter.post(
  "/register",
  validate("name", "username", "email", "password", "role", "phone"),
  asyncHandler(async (req, res) => {
    const { name, username, email, password, role, phone } = req.body;

    if (!["worker", "customer"].includes(role)) {
      res.status(400).json({ error: "Role must be 'worker' or 'customer'." });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp       = generateOtp();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    try {
      await dbRun(
        `INSERT INTO users (name, username, email, phone, password, role, isVerified)
         VALUES (?,?,?,?,?,?,0)
         ON CONFLICT(email) DO UPDATE SET
           phone=excluded.phone, password=excluded.password,
           role=excluded.role, isVerified=0`,
        [name, username, email, phone, hashedPassword, role]
      );
    } catch (err: any) {
      if (err.message?.includes("UNIQUE")) {
        res.status(409).json({ error: "A user with that username, email, or phone already exists." });
        return;
      }
      throw err;
    }

    await dbRun(`DELETE FROM otp_store WHERE email=? AND type='register'`, [email]);
    await dbRun(
      `INSERT INTO otp_store (email, otp, type, expiresAt) VALUES (?,?,?,?)`,
      [email, otp, "register", expiresAt]
    );

    sendOtp(phone, otp, "Registration");
    res.status(202).json({ message: "OTP sent to your registered mobile number." });
  })
);

// POST /api/auth/verify-register-otp
authRouter.post(
  "/verify-register-otp",
  validate("email", "otp"),
  asyncHandler(async (req, res) => {
    const { email, otp } = req.body;

    const row = await dbGet<any>(
      `SELECT * FROM otp_store WHERE email=? AND type='register' ORDER BY id DESC LIMIT 1`,
      [email]
    );
    if (!row)             { res.status(400).json({ error: "OTP not found. Please register again." }); return; }
    if (Date.now() > row.expiresAt) { res.status(400).json({ error: "OTP has expired. Please register again." }); return; }
    if (row.otp !== otp)  { res.status(400).json({ error: "Incorrect OTP. Please try again." }); return; }

    await dbRun(`UPDATE users SET isVerified=1 WHERE email=?`, [email]);
    await dbRun(`DELETE FROM otp_store WHERE email=? AND type='register'`, [email]);

    res.json({ message: "Account verified successfully. You can now log in." });
  })
);

// POST /api/auth/login
authRouter.post(
  "/login",
  validate("email", "password"),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await dbGet<any>(`SELECT * FROM users WHERE email=?`, [email]);

    if (!user) {
     res.status(401).json({error: "Invalid email or password"});
      return;
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      res.status(401).json({ error: "Incorrect password." });
      return;
    }

    if (!user.isVerified) {
      res.status(403).json({ error: "Account not verified. Please complete OTP verification." });
      return;
    }

    const token = signToken({ id: user.id, role: user.role });

    res.json({
      token,
      role:     user.role,
      userId:   user.id,
      name:     user.name,
      username: user.username,
      email:    user.email,
    });
  })
);

// POST /api/auth/forgot-password
authRouter.post(
  "/forgot-password",
  validate("email"),
  asyncHandler(async (req, res) => {
    const { email } = req.body;

    const user = await dbGet<any>(`SELECT * FROM users WHERE email=?`, [email]);
    // Always return 200 to prevent account enumeration
    if (!user) {
      res.json({ message: "If that email exists, an OTP has been sent." });
      return;
    }

    const otp       = generateOtp();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    await dbRun(`DELETE FROM otp_store WHERE email=? AND type='reset'`, [email]);
    await dbRun(
      `INSERT INTO otp_store (email, otp, type, expiresAt) VALUES (?,?,?,?)`,
      [email, otp, "reset", expiresAt]
    );

    sendOtp(user.phone ?? email, otp, "Password Reset");
    res.json({ message: "If that email exists, an OTP has been sent." });
  })
);

// POST /api/auth/verify-otp  (password reset)
authRouter.post(
  "/verify-otp",
  validate("email", "otp"),
  asyncHandler(async (req, res) => {
    const { email, otp } = req.body;

    const row = await dbGet<any>(
      `SELECT * FROM otp_store WHERE email=? AND type='reset' ORDER BY id DESC LIMIT 1`,
      [email]
    );
    if (!row)                       { res.status(400).json({ error: "OTP not found." }); return; }
    if (Date.now() > row.expiresAt) { res.status(400).json({ error: "OTP has expired." }); return; }
    if (row.otp !== otp)            { res.status(400).json({ error: "Incorrect OTP." }); return; }

    const resetToken = jwt.sign({ email, purpose: "reset" }, JWT_SECRET, { expiresIn: "15m" });
    await dbRun(`DELETE FROM otp_store WHERE email=? AND type='reset'`, [email]);

    res.json({ resetToken });
  })
);

// POST /api/auth/reset-password  (consume resetToken)
authRouter.post(
  "/reset-password",
  validate("resetToken", "newPassword"),
  asyncHandler(async (req, res) => {
    const { resetToken, newPassword } = req.body;

    let payload: any;
    try {
      payload = jwt.verify(resetToken, JWT_SECRET);
    } catch {
      res.status(403).json({ error: "Reset token is invalid or expired." });
      return;
    }

    if (payload.purpose !== "reset") {
      res.status(403).json({ error: "Invalid token type." });
      return;
    }

    const hashed = await bcrypt.hash(newPassword, 12);
    await dbRun(`UPDATE users SET password=? WHERE email=?`, [hashed, payload.email]);

    res.json({ message: "Password reset successfully." });
  })
);

// POST /api/auth/change-password  (authenticated)
authRouter.post(
  "/change-password",
  authenticateToken,
  validate("currentPassword", "newPassword"),
  asyncHandler(async (req: AuthRequest, res) => {
    const { currentPassword, newPassword } = req.body;

    const user = await dbGet<any>(`SELECT * FROM users WHERE id=?`, [req.user!.id]);
    if (!user) { res.status(404).json({ error: "User not found." }); return; }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) { res.status(400).json({ error: "Current password is incorrect." }); return; }

    const hashed = await bcrypt.hash(newPassword, 12);
    await dbRun(`UPDATE users SET password=? WHERE id=?`, [hashed, req.user!.id]);

    res.json({ message: "Password updated successfully." });
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  WORKERS ROUTES
// ─────────────────────────────────────────────────────────────────────────────

const workersRouter = express.Router();

// GET /api/workers  – all available workers (public)
workersRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rows = await dbAll(
      `SELECT workers.*, skills.name AS skillName
       FROM workers
       LEFT JOIN skills ON skills.id = workers.skillId
       WHERE workers.isAvailable = 1`
    );
    res.json(rows);
  })
);

// GET /api/workers/me  – current worker profile (authenticated)
workersRouter.get(
  "/me",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const worker = await dbGet(
      `SELECT workers.*, skills.name AS skillName
       FROM workers
       LEFT JOIN skills ON skills.id = workers.skillId
       WHERE workers.userId = ?`,
      [req.user!.id]
    );
    if (!worker) { res.status(404).json({ error: "Worker profile not found." }); return; }
    res.json(worker);
  })
);

// GET /api/workers/:id  – single worker (public)
workersRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const worker = await dbGet(
      `SELECT workers.*, skills.name AS skillName
       FROM workers
       LEFT JOIN skills ON skills.id = workers.skillId
       WHERE workers.id = ?`,
      [req.params.id]
    );
    if (!worker) { res.status(404).json({ error: "Worker not found." }); return; }
    res.json(worker);
  })
);

// POST /api/workers  – create worker profile
workersRouter.post(
  "/",
  authenticateToken,
  validate("name", "phone", "skillId", "wage", "location"),
  asyncHandler(async (req: AuthRequest, res) => {
    const { name, phone, skillId, wage, location, description, imageUrl } = req.body;

    try {
      const result = await dbRun(
        `INSERT INTO workers (userId, name, phone, skillId, wage, location, description, imageUrl)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user!.id, name, phone, skillId, wage, location, description ?? null, imageUrl ?? null]
      );
      res.status(201).json({ id: result.lastID });
    } catch (err: any) {
      if (err.message?.includes("UNIQUE")) {
        res.status(409).json({ error: "Worker profile already exists for this account." });
        return;
      }
      throw err;
    }
  })
);

// PATCH /api/workers/availability  – toggle availability
workersRouter.patch(
  "/availability",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { isAvailable } = req.body;
    if (typeof isAvailable !== "boolean" && isAvailable !== 0 && isAvailable !== 1) {
      res.status(400).json({ error: "isAvailable must be a boolean." });
      return;
    }
    await dbRun(
      `UPDATE workers SET isAvailable=? WHERE userId=?`,
      [isAvailable ? 1 : 0, req.user!.id]
    );
    res.json({ success: true });
  })
);

// PATCH /api/workers/:id  – update worker profile
workersRouter.patch(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { name, phone, skillId, wage, location, description, imageUrl } = req.body;
    const result = await dbRun(
      `UPDATE workers
       SET name=?, phone=?, skillId=?, wage=?, location=?, description=?, imageUrl=?
       WHERE id=? AND userId=?`,
      [name, phone, skillId, wage, location, description, imageUrl, req.params.id, req.user!.id]
    );
    if (result.changes === 0) {
      res.status(403).json({ error: "Update failed or you are not authorised to edit this profile." });
      return;
    }
    res.json({ success: true });
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  JOB REQUESTS ROUTES
// ─────────────────────────────────────────────────────────────────────────────

const jobsRouter = express.Router();
jobsRouter.use(authenticateToken);

// GET /api/job-requests/worker  – requests for the authenticated worker
jobsRouter.get(
  "/worker",
  asyncHandler(async (req: AuthRequest, res) => {
    const rows = await dbAll(
      `SELECT job_requests.*, users.name AS customerName, users.phone AS customerPhone
       FROM job_requests
       JOIN users    ON users.id    = job_requests.customerId
       JOIN workers  ON workers.id  = job_requests.workerId
       WHERE workers.userId = ?
       ORDER BY job_requests.createdAt DESC`,
      [req.user!.id]
    );
    res.json(rows);
  })
);

// GET /api/job-requests/customer  – requests by the authenticated customer
jobsRouter.get(
  "/customer",
  asyncHandler(async (req: AuthRequest, res) => {
    const rows = await dbAll(
      `SELECT job_requests.*, workers.name AS workerName, workers.phone AS workerPhone
       FROM job_requests
       JOIN workers ON workers.id = job_requests.workerId
       WHERE job_requests.customerId = ?
       ORDER BY job_requests.createdAt DESC`,
      [req.user!.id]
    );
    res.json(rows);
  })
);

// POST /api/job-requests  – create a job request
jobsRouter.post(
  "/",
  validate("workerId", "service", "location", "scheduledDate"),
  asyncHandler(async (req: AuthRequest, res) => {
    const { workerId, service, description, location, scheduledDate } = req.body;

    const result = await dbRun(
      `INSERT INTO job_requests (customerId, workerId, service, description, location, scheduledDate)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user!.id, workerId, service, description ?? null, location, scheduledDate]
    );
    res.status(201).json({ success: true, requestId: result.lastID });
  })
);

// PATCH /api/job-requests/:id/status  – worker updates status
jobsRouter.patch(
  "/:id/status",
  asyncHandler(async (req: AuthRequest, res) => {
    const { status } = req.body;
    const VALID = ["pending", "accepted", "rejected", "completed", "cancelled"];
    if (!VALID.includes(status)) {
      res.status(400).json({ error: `Status must be one of: ${VALID.join(", ")}.` });
      return;
    }
    const result = await dbRun(
      `UPDATE job_requests SET status=? WHERE id=?`,
      [status, req.params.id]
    );
    if (result.changes === 0) { res.status(404).json({ error: "Job request not found." }); return; }
    res.json({ success: true });
  })
);

// PATCH /api/job-requests/:id/complete  – mark complete with amount
jobsRouter.patch(
  "/:id/complete",
  asyncHandler(async (req: AuthRequest, res) => {
    const { amount } = req.body;
    if (amount !== undefined && (isNaN(Number(amount)) || Number(amount) < 0)) {
      res.status(400).json({ error: "amount must be a non-negative number." });
      return;
    }
    const result = await dbRun(
      `UPDATE job_requests SET status='completed', amount=? WHERE id=?`,
      [amount ?? null, req.params.id]
    );
    if (result.changes === 0) { res.status(404).json({ error: "Job request not found." }); return; }
    res.json({ success: true });
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  WORK PHOTOS ROUTES
// ─────────────────────────────────────────────────────────────────────────────

const photosRouter = express.Router();

// POST /api/work-photos  – upload a photo (worker only)
photosRouter.post(
  "/",
  authenticateToken,
  upload.single("photo"),
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No image file provided." });
      return;
    }

    const worker = await dbGet<any>(
      `SELECT * FROM workers WHERE userId = ?`,
      [req.user!.id]
    );
    if (!worker) {
      // Clean up orphaned file
      fs.unlink(req.file.path, () => {});
      res.status(404).json({ error: "Worker profile not found." });
      return;
    }

    const relativeUrl = `/uploads/${req.file.filename}`;

    await dbRun(
      `INSERT INTO work_photos (workerId, imageUrl) VALUES (?, ?)`,
      [worker.id, relativeUrl]
    );

    res.status(201).json({
      success:  true,
      imageUrl: `${baseImageUrl(req)}${relativeUrl}`,
    });
  })
);

// GET /api/work-photos/:workerId  – list photos for a worker (public)
photosRouter.get(
  "/:workerId",
  asyncHandler(async (req, res) => {
    const rows = await dbAll<any>(
      `SELECT * FROM work_photos WHERE workerId = ? ORDER BY createdAt DESC`,
      [req.params.workerId]
    );
    const photos = rows.map(p => ({
      ...p,
      imageUrl: `${baseImageUrl(req)}${p.imageUrl}`,
    }));
    res.json(photos);
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  SKILLS ROUTE
// ─────────────────────────────────────────────────────────────────────────────

const skillsRouter = express.Router();

skillsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rows = await dbAll(`SELECT * FROM skills ORDER BY name`);
    res.json(rows);
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  REVIEWS ROUTE
// ─────────────────────────────────────────────────────────────────────────────

const reviewsRouter = express.Router();

// POST /api/reviews
reviewsRouter.post(
  "/",
  authenticateToken,
  validate("workerId", "rating"),
  asyncHandler(async (req: AuthRequest, res) => {
    const { workerId, rating, comment } = req.body;

    if (isNaN(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
      res.status(400).json({ error: "Rating must be a number between 1 and 5." });
      return;
    }

    const result = await dbRun(
      `INSERT INTO reviews (workerId, customerId, rating, comment) VALUES (?, ?, ?, ?)`,
      [workerId, req.user!.id, rating, comment ?? null]
    );
    res.status(201).json({ success: true, reviewId: result.lastID });
  })
);

// GET /api/reviews/:workerId
reviewsRouter.get(
  "/:workerId",
  asyncHandler(async (req, res) => {
    const rows = await dbAll(
      `SELECT reviews.*, users.name AS customerName
       FROM reviews
       LEFT JOIN users ON users.id = reviews.customerId
       WHERE reviews.workerId = ?
       ORDER BY reviews.createdAt DESC`,
      [req.params.workerId]
    );
    res.json(rows);
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  MOUNT ROUTERS
// ─────────────────────────────────────────────────────────────────────────────

app.use("/api/auth",          authRouter);
app.use("/api/workers",       workersRouter);
app.use("/api/job-requests",  jobsRouter);
app.use("/api/work-photos",   photosRouter);
app.use("/api/skills",        skillsRouter);
app.use("/api/reviews",       reviewsRouter);

// ─────────────────────────────────────────────────────────────────────────────
//  GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────────────────────────────────────

// Multer file-type/size errors
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ error: "File is too large. Maximum allowed size is 5 MB." });
      return;
    }
    res.status(400).json({ error: `File upload error: ${err.message}` });
    return;
  }
  if (err?.message?.includes("Only JPEG")) {
    res.status(415).json({ error: err.message });
    return;
  }
  next(err);
});

// Generic error handler – never expose stack traces in production
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  log.error(err);
  const statusCode = typeof err.statusCode === "number" ? err.statusCode : 500;
  const message    = IS_PROD
    ? "An unexpected error occurred. Please try again later."
    : (err.message ?? "Internal Server Error");
  res.status(statusCode).json({ error: message });
});

// ─────────────────────────────────────────────────────────────────────────────
//  SERVER STARTUP
// ─────────────────────────────────────────────────────────────────────────────

async function startServer(): Promise<void> {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    log.info("Vite dev server middleware attached.");
  } else {
    const distPath = path.join(__dirname, "dist");
    if (!fs.existsSync(distPath)) {
      log.warn(`[WARN] dist/ not found at ${distPath}. Run 'npm run build' first.`);
    }
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) =>
      res.sendFile(path.join(distPath, "index.html"))
    );
  }

  const server = app.listen(

  PORT,

  "0.0.0.0",

  () => {

    log.info(
      `🚀 Local:   http://localhost:${PORT}`
    );



    log.info(
      `🌐 Network: http://10.72.19.117:${PORT}`
    );



    log.info(
      `[${NODE_ENV}]`
    );
  }
);

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      log.error(`Port ${PORT} is already in use.`);
    } else {
      log.error("Server error:", err);
    }
    process.exit(1);
  });

  // Graceful shutdown
  const shutdown = (signal: string) => {
    log.info(`${signal} received – shutting down gracefully.`);
    server.close(() => {
      db.close(() => {
        log.info("Database closed. Goodbye.");
        process.exit(0);
      });
    });
    // Force exit if connections don't close within 10 s
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT",  () => shutdown("SIGINT"));
  process.on("uncaughtException",  (err) => { log.error("Uncaught exception:",  err); });
  process.on("unhandledRejection", (err) => { log.error("Unhandled rejection:", err); });
}

startServer();