import { useEffect, useMemo, useRef, useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  Eye,
  EyeOff,
  AlertCircle,
  Loader2
} from "lucide-react";

import { toast } from "sonner";

import { useAuth } from "../context/AuthContext";

import { api } from "../services/api";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

type AuthErrorType =
  | "EMAIL_NOT_FOUND"
  | "INCORRECT_PASSWORD"
  | "ACCOUNT_NOT_VERIFIED"
  | "TOO_MANY_ATTEMPTS"
  | "SERVER_UNAVAILABLE"
  | "INVALID_CREDENTIALS"
  | "UNKNOWN";

interface AuthError {
  type: AuthErrorType;
  message: string;
}



// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────

const REQUEST_TIMEOUT = 12000;

const MIN_PASSWORD_LENGTH = 4;

const ERROR_MESSAGES: Record<
  AuthErrorType,
  string
> = {

  EMAIL_NOT_FOUND:
    "No account found with this email.",

  INCORRECT_PASSWORD:
    "Incorrect password.",

  ACCOUNT_NOT_VERIFIED:
    "Your account is not verified yet.",

  TOO_MANY_ATTEMPTS:
    "Too many login attempts. Please try again later.",

  SERVER_UNAVAILABLE:
    "Unable to connect to the server right now.",

  INVALID_CREDENTIALS:
    "Email or password is incorrect.",

  UNKNOWN:
    "Something went wrong. Please try again."
};



// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function sanitizeEmail(
  value: string
): string {

  return value
    .trim()
    .toLowerCase();
}



function validateEmail(
  email: string
): boolean {

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    email
  );
}



function classifyError(
  err: any
): AuthError {

  const status =
    err?.response?.status ||
    err?.status ||
    0;

  const raw =
    (
      err?.response?.data?.error ||
      err?.message ||
      ""
    )
      .toString()
      .toLowerCase();



  // NETWORK / SERVER

  if (
    raw.includes("network") ||
    raw.includes("fetch") ||
    raw.includes("timeout") ||
    status === 0
  ) {

    return {
      type: "SERVER_UNAVAILABLE",
      message:
        ERROR_MESSAGES.SERVER_UNAVAILABLE
    };
  }



  // TOO MANY ATTEMPTS

  if (
    status === 429 ||
    raw.includes("too many")
  ) {

    return {
      type: "TOO_MANY_ATTEMPTS",
      message:
        ERROR_MESSAGES.TOO_MANY_ATTEMPTS
    };
  }



  // EMAIL NOT FOUND

  if (
    raw.includes("email not found") ||
    raw.includes("no account")
  ) {

    return {
      type: "EMAIL_NOT_FOUND",
      message:
        ERROR_MESSAGES.EMAIL_NOT_FOUND
    };
  }



  // WRONG PASSWORD

  if (
    raw.includes("incorrect password") ||
    raw.includes("wrong password")
  ) {

    return {
      type: "INCORRECT_PASSWORD",
      message:
        ERROR_MESSAGES.INCORRECT_PASSWORD
    };
  }



  // ACCOUNT NOT VERIFIED

  if (
    raw.includes("not verified")
  ) {

    return {
      type: "ACCOUNT_NOT_VERIFIED",
      message:
        ERROR_MESSAGES.ACCOUNT_NOT_VERIFIED
    };
  }



  // INVALID CREDENTIALS

  if (
    raw.includes("invalid") ||
    raw.includes("credentials")
  ) {

    return {
      type: "INVALID_CREDENTIALS",
      message:
        ERROR_MESSAGES.INVALID_CREDENTIALS
    };
  }



  return {
    type: "UNKNOWN",
    message:
      ERROR_MESSAGES.UNKNOWN
  };
}



// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────

export default function Login() {

  const navigate = useNavigate();

  const { login } = useAuth();



  // FORM STATE

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword,
    setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<AuthError | null>(null);



  // REQUEST CONTROL

  const abortControllerRef =
    useRef<AbortController | null>(
      null
    );



  // ─────────────────────────────
  // CLEANUP
  // ─────────────────────────────

  useEffect(() => {

    return () => {

      abortControllerRef.current?.abort();
    };

  }, []);



  // ─────────────────────────────
  // AUTO CLEAR ERROR
  // ─────────────────────────────

  useEffect(() => {

    if (!error) return;

    const timer =
      setTimeout(() => {

        setError(null);

      }, 5000);

    return () => clearTimeout(timer);

  }, [error]);



  // ─────────────────────────────
  // FORM VALIDATION
  // ─────────────────────────────

  const isFormValid =
    useMemo(() => {

      return (
        validateEmail(email) &&
        password.length >=
          MIN_PASSWORD_LENGTH
      );

    }, [email, password]);



  // ─────────────────────────────
  // WORKER REDIRECT
  // ─────────────────────────────

  const resolveWorkerRoute =
    async (
      userId: number
    ): Promise<string> => {

      try {

        const workers =
          await api.get("/workers");

        const myProfile =
          workers.find(
            (w: any) =>
              Number(w.userId) ===
              Number(userId)
          );

        return myProfile
          ? "/"
          : "/onboarding";

      } catch {

        return "/";
      }
    };



  // ─────────────────────────────
  // LOGIN HANDLER
  // ─────────────────────────────

  const handleLogin = async (
    e: React.FormEvent
  ) => {

    e.preventDefault();



    // PREVENT DUPLICATE SUBMIT

    if (loading) return;



    const cleanEmail =
      sanitizeEmail(email);



    // CLIENT VALIDATION

    if (
      !validateEmail(cleanEmail)
    ) {

      setError({
        type: "INVALID_CREDENTIALS",
        message:
          "Please enter a valid email address."
      });

      return;
    }



    if (
      password.length <
      MIN_PASSWORD_LENGTH
    ) {

      setError({
        type: "INVALID_CREDENTIALS",
        message:
          `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
      });

      return;
    }



    setLoading(true);

    setError(null);



    // ABORT PREVIOUS REQUEST

    abortControllerRef.current?.abort();

    const controller =
      new AbortController();

    abortControllerRef.current =
      controller;



    // REQUEST TIMEOUT

    const timeout =
      setTimeout(() => {

        controller.abort();

      }, REQUEST_TIMEOUT);



    try {

      const data =
        await api.post(
          "/auth/login",
          {
            email: cleanEmail,
            password
          }
        );



      clearTimeout(timeout);



      // RESPONSE VALIDATION

      if (
        !data ||
        typeof data !== "object" ||
        !data.userId
      ) {

        throw new Error(
          "Invalid server response"
        );
      }



      // LOGIN

      login(data);



      toast.success(
        `Welcome back, ${
          data.name || "User"
        }`
      );



      // WORKER FLOW

      if (
        data.role === "worker"
      ) {

        const route =
          await resolveWorkerRoute(
            data.userId
          );

        navigate(route);

      }

      // CUSTOMER FLOW

      else {

        navigate("/");
      }

    } catch (err: any) {

      clearTimeout(timeout);



      // IGNORE ABORT ERRORS

      if (
        err?.name ===
        "AbortError"
      ) {

        setError({
          type:
            "SERVER_UNAVAILABLE",
          message:
            ERROR_MESSAGES.SERVER_UNAVAILABLE
        });

        return;
      }



      const classified =
        classifyError(err);

      setError(classified);

    } finally {

      setLoading(false);
    }
  };



  // ─────────────────────────────
  // UI
  // ─────────────────────────────

  return (

    <div
      className="
        min-h-screen
        flex
        items-center
        justify-center
        px-6
        py-10
      "
      style={{

        backgroundImage:
          `
          radial-gradient(
            ellipse 100% 70% at 0% 0%,
            oklch(0.82 0.09 258 / 50%) 0%,
            transparent 55%
          ),

          radial-gradient(
            ellipse 70% 60% at 100% 5%,
            oklch(0.84 0.07 195 / 40%) 0%,
            transparent 55%
          ),

          radial-gradient(
            ellipse 60% 50% at 50% 100%,
            oklch(0.86 0.06 280 / 35%) 0%,
            transparent 50%
          )
          `,

        backgroundColor:
          "oklch(0.955 0.018 248)",

        backgroundAttachment:
          "fixed"
      }}
    >

      <div
        className="
          w-full
          max-w-md
          animate-fade-up
        "
      >



        {/* LOGO */}

        <div className="text-center mb-8">

          <div
            className="
              w-16
              h-16
              rounded-2xl
              flex
              items-center
              justify-center
              mx-auto
              mb-4
            "
            style={{
              background:
                "oklch(0.52 0.20 258)",

              boxShadow:
                "0 10px 30px oklch(0.52 0.20 258 / 45%)"
            }}
          >

            <div
              className="
                w-8
                h-8
                border-[3.5px]
                border-white
                rounded-full
                border-t-transparent
                animate-spin-slow
              "
            />

          </div>



          <h1
            className="
              text-4xl
              font-extrabold
              tracking-tight
            "
            style={{
              color:
                "oklch(0.28 0.12 258)"
            }}
          >
            Namma-Kelsa
          </h1>



          <p
            className="
              text-xs
              uppercase
              tracking-[0.35em]
              text-slate-400
              mt-2
            "
          >
            Local Labor Marketplace
          </p>

        </div>



        {/* CARD */}

        <div
          className="
            card-glass
            p-8
            rounded-[32px]
          "
        >

          <h2
            className="
              text-3xl
              font-bold
              text-slate-800
              mb-1
            "
          >
            Welcome Back
          </h2>



          <p
            className="
              text-sm
              text-slate-400
              mb-6
            "
          >
            Sign in to your account
          </p>



          {/* ERROR */}

          {error && (

            <div
              role="alert"
              aria-live="polite"

              className="
                mb-5
                flex
                items-start
                gap-3
                rounded-2xl
                border
                border-red-200
                bg-red-50
                px-4
                py-3
              "
            >

              <AlertCircle
                className="
                  w-5
                  h-5
                  text-red-500
                  mt-0.5
                  flex-shrink-0
                "
              />

              <p
                className="
                  text-sm
                  font-medium
                  text-red-600
                "
              >
                {error.message}
              </p>

            </div>
          )}



          {/* FORM */}

          <form
            onSubmit={handleLogin}
            className="space-y-5"
            noValidate
          >



            {/* EMAIL */}

            <div className="space-y-2">

              <label
                htmlFor="email"

                className="
                  text-xs
                  font-bold
                  uppercase
                  tracking-wider
                  text-slate-500
                "
              >
                Email Address
              </label>



              <input
                id="email"

                type="email"

                autoComplete="email"

                required

                value={email}

                onChange={(e) => {

                  setEmail(
                    e.target.value
                  );

                  if (error)
                    setError(null);
                }}

                placeholder="name@example.com"

                disabled={loading}

                aria-label="Email Address"

                className="
                  input-glass
                  h-12
                  disabled:opacity-60
                  disabled:cursor-not-allowed
                "
              />

            </div>



            {/* PASSWORD */}

            <div className="space-y-2">

              <div
                className="
                  flex
                  justify-between
                  items-center
                "
              >

                <label
                  htmlFor="password"

                  className="
                    text-xs
                    font-bold
                    uppercase
                    tracking-wider
                    text-slate-500
                  "
                >
                  Password
                </label>



                <Link
                  to="/forgot-password"

                  className="
                    text-xs
                    font-semibold
                    text-indigo-600
                    hover:underline
                  "
                >
                  Forgot Password?
                </Link>

              </div>



              <div className="relative">

                <input
                  id="password"

                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }

                  autoComplete="current-password"

                  required

                  value={password}

                  onChange={(e) => {

                    setPassword(
                      e.target.value
                    );

                    if (error)
                      setError(null);
                  }}

                  placeholder="Your password"

                  disabled={loading}

                  aria-label="Password"

                  className="
                    input-glass
                    h-12
                    pr-12
                    disabled:opacity-60
                    disabled:cursor-not-allowed
                  "
                />



                <button
                  type="button"

                  onClick={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }

                  aria-label={
                    showPassword
                      ? "Hide Password"
                      : "Show Password"
                  }

                  className="
                    absolute
                    right-3
                    top-1/2
                    -translate-y-1/2
                    text-slate-400
                    hover:text-slate-600
                    transition-all
                  "
                >

                  {showPassword ? (

                    <EyeOff
                      className="
                        w-4
                        h-4
                      "
                    />

                  ) : (

                    <Eye
                      className="
                        w-4
                        h-4
                      "
                    />

                  )}

                </button>

              </div>

            </div>



            {/* SUBMIT */}

            <button
              type="submit"

              disabled={
                loading ||
                !isFormValid
              }

              className="
                btn-primary
                w-full
                h-12
                justify-center
                mt-2
                disabled:opacity-70
                disabled:cursor-not-allowed
                flex
                items-center
                gap-2
              "
            >

              {loading ? (

                <>
                  <Loader2
                    className="
                      w-4
                      h-4
                      animate-spin
                    "
                  />

                  Signing in...

                </>

              ) : (

                "Sign In"

              )}

            </button>

          </form>



          {/* FOOTER */}

          <div
            className="
              mt-7
              pt-5
              border-t
              border-slate-200/60
              text-center
            "
          >

            <p
              className="
                text-sm
                text-slate-500
              "
            >

              New here?{" "}

              <Link
                to="/register"

                className="
                  font-bold
                  text-indigo-600
                  hover:underline
                "
              >
                Create an account
              </Link>

            </p>

          </div>

        </div>

      </div>

    </div>
  );
}