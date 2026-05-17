import WorkerDashboard from "./pages/WorkerDashboard";
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import WorkerProfile from "./pages/WorkerProfile";
import Onboarding from "./pages/Onboarding";
import MyProfile from "./pages/MyProfile";
import ForgotPassword from "./pages/ForgotPassword";
import { Home as HomeIcon, User as UserIcon, LogOut, Briefcase, ChevronDown } from "lucide-react";
import { Toaster } from "sonner";
import { useState, useRef, useEffect } from "react";

function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(location.pathname);
  if (isAuthPage) return <>{children}</>;

  return (
    <div className="flex flex-col h-screen text-slate-900 overflow-hidden">
      {/* Top Nav */}
      <nav className="nav-glass h-16 flex items-center justify-between px-4 md:px-8 flex-shrink-0 z-50">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "oklch(0.52 0.20 258)", boxShadow: "0 4px 14px oklch(0.52 0.20 258 / 45%)" }}>
            <div className="w-5 h-5 border-[3px] border-white rounded-full border-t-transparent animate-spin-slow" />
          </div>
          <span className="text-xl font-bold tracking-tight" style={{ color: "oklch(0.30 0.12 258)" }}>Namma-Kelsa</span>
        </Link>
        <UserMenuInner />
      </nav>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="hidden md:flex w-60 sidebar-glass flex-col p-4 gap-1 flex-shrink-0">
          <NavLink to="/" icon={<HomeIcon className="w-4 h-4" />} label="Dashboard" active={location.pathname === "/"} />
          {user?.role === "worker" && (
            <>
              <NavLink to="/my-profile" icon={<UserIcon className="w-4 h-4" />} label="My Profile" active={location.pathname === "/my-profile"} />
              <NavLink to="/onboarding" icon={<Briefcase className="w-4 h-4" />} label="Edit Work Profile" active={location.pathname === "/onboarding"} />
            </>
          )}
          {user?.role === "customer" && (
            <NavLink to="/my-profile" icon={<UserIcon className="w-4 h-4" />} label="My Profile" active={location.pathname === "/my-profile"} />
          )}

          <div className="mt-auto">
            <div className="divider-glass mb-3" />
            {user ? (
              <button
                onClick={() => { useLogout(); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            ) : (
              <div className="rounded-2xl p-4 text-white relative overflow-hidden"
                style={{ background: "linear-gradient(135deg, oklch(0.45 0.22 258), oklch(0.40 0.18 230))" }}>
                <p className="text-xs font-bold opacity-70 mb-1">Kelsa Pro</p>
                <p className="text-sm leading-snug">Join as a worker and start earning today.</p>
                <Link to="/register">
                  <button className="mt-3 bg-white text-indigo-900 text-[10px] font-bold py-2 px-4 rounded-lg uppercase">Join Now</button>
                </Link>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0 glass-scroll">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 flex items-center justify-around z-50"
        style={{ background: "oklch(1 0 0 / 82%)", backdropFilter: "blur(32px) saturate(180%)", borderTop: "1px solid oklch(0 0 0 / 7%)" }}>
        <MobileNavLink to="/" icon={<HomeIcon className="w-6 h-6" />} label="Home" active={location.pathname === "/"} />
        <MobileNavLink to="/my-profile" icon={<UserIcon className="w-6 h-6" />} label="Profile" active={location.pathname === "/my-profile"} />
        {user?.role === "worker" && (
          <MobileNavLink to="/onboarding" icon={<Briefcase className="w-6 h-6" />} label="Work" active={location.pathname === "/onboarding"} />
        )}
      </nav>
    </div>
  );
}

function useLogout() {
  // Handled inline via useAuth in components
}

function NavLink({ to, icon, label, active }: { to: string; icon: React.ReactNode; label: string; active: boolean }) {
  return (
    <Link to={to} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-sm font-medium ${
      active
        ? "text-white shadow-lg"
        : "text-slate-600 hover:bg-white/50"
    }`}
      style={active ? { background: "oklch(0.52 0.20 258)", boxShadow: "0 4px 14px oklch(0.52 0.20 258 / 38%)" } : {}}>
      {icon} {label}
    </Link>
  );
}

function MobileNavLink({ to, icon, label, active }: { to: string; icon: React.ReactNode; label: string; active: boolean }) {
  return (
    <Link to={to} className={`flex flex-col items-center gap-1 transition-all ${active ? "text-indigo-600" : "text-slate-400"}`}>
      {icon}
      <span className="text-[10px] font-semibold">{label}</span>
    </Link>
  );
}

// Fix logout in sidebar
function SidebarLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <button
      onClick={() => { logout(); navigate("/login"); }}
      className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all"
    >
      <LogOut className="w-4 h-4" /> Logout
    </button>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayoutWithAuth />
        <Toaster position="top-center" richColors />
      </Router>
    </AuthProvider>
  );
}

function AppLayoutWithAuth() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(location.pathname);

  if (isAuthPage) return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
    </Routes>
  );

  return (
    <div className="flex flex-col h-screen text-slate-900 overflow-hidden">
      <nav className="nav-glass h-16 flex items-center justify-between px-4 md:px-8 flex-shrink-0 z-50">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "oklch(0.52 0.20 258)", boxShadow: "0 4px 14px oklch(0.52 0.20 258 / 45%)" }}>
            <div className="w-5 h-5 border-[3px] border-white rounded-full border-t-transparent animate-spin-slow" />
          </div>
          <span className="text-xl font-bold tracking-tight" style={{ color: "oklch(0.30 0.12 258)" }}>Namma-Kelsa</span>
        </Link>
        <UserMenuInner />
      </nav>

      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden md:flex w-60 sidebar-glass flex-col p-4 gap-1 flex-shrink-0">
          <SideNavLink to="/" icon={<HomeIcon className="w-4 h-4" />} label="Dashboard" />
          {user?.role === "worker" && (
            <>
              <SideNavLink to="/my-profile" icon={<UserIcon className="w-4 h-4" />} label="My Profile" />
              <SideNavLink to="/onboarding" icon={<Briefcase className="w-4 h-4" />} label="Edit Work Profile" />
            </>
          )}
          {user?.role === "customer" && (
            <SideNavLink to="/my-profile" icon={<UserIcon className="w-4 h-4" />} label="My Profile" />
          )}
          <div className="mt-auto">
            <div className="divider-glass mb-3" />
            {user ? (
              <button onClick={() => { logout(); navigate("/login"); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            ) : (
              <div className="rounded-2xl p-4 text-white"
                style={{ background: "linear-gradient(135deg, oklch(0.45 0.22 258), oklch(0.40 0.18 230))" }}>
                <p className="text-xs font-bold opacity-70 mb-1">Kelsa Pro</p>
                <p className="text-sm leading-snug">Join as a worker and start earning today.</p>
                <Link to="/register"><button className="mt-3 bg-white text-indigo-900 text-[10px] font-bold py-2 px-4 rounded-lg uppercase">Join Now</button></Link>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0 glass-scroll">
          <Routes>
            <Route
              path="/"
              element={
                user?.role === "worker"
                  ? <WorkerDashboard />
                  : <Home />
              }
            />
            <Route path="/worker/:id" element={<WorkerProfile />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/my-profile" element={<MyProfile />} />
          </Routes>
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 flex items-center justify-around z-50"
        style={{ background: "oklch(1 0 0 / 82%)", backdropFilter: "blur(32px) saturate(180%)", borderTop: "1px solid oklch(0 0 0 / 7%)" }}>
        <BottomLink to="/" icon={<HomeIcon className="w-6 h-6" />} label="Home" />
        <BottomLink to="/my-profile" icon={<UserIcon className="w-6 h-6" />} label="Profile" />
        {user?.role === "worker" && <BottomLink to="/onboarding" icon={<Briefcase className="w-6 h-6" />} label="Work" />}
      </nav>
    </div>
  );
}

function UserMenuInner() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [workerProfile, setWorkerProfile] = useState<any>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  useEffect(() => {
  const fetchProfile = async () => {
    if (user?.role === "worker") {
      try {
        const res = await fetch("http://10.69.73.117:3000/api/workers");
        const data = await res.json();
        const mine = data.find((w: any) => w.userId === user.userId);
        if (mine) {
          setWorkerProfile(mine);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };
  fetchProfile();
}, [user]);
  if (!user) return <Link to="/login"><button className="btn-glass text-sm px-4 py-2">Sign In</button></Link>;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/40 transition-all">
        <div className="w-9 h-9 rounded-full bg-indigo-100 border-2 border-white shadow-sm flex items-center justify-center text-indigo-700 font-bold text-sm">
          {user.role[0].toUpperCase()}
        </div>
       <div className="hidden md:block text-left">
        <p className="text-sm font-bold text-slate-800">
          {user.role === "worker"
            ? workerProfile?.name || user.name || user.email?.split("@")[0]
            : user.name || user.email?.split("@")[0]}
        </p>
        <p className="text-[10px] text-slate-400 uppercase tracking-wider">{user.role === "worker"? workerProfile?.skillName || "Worker" : "Customer"}</p>
       </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl overflow-hidden z-50 animate-fade-up"
          style={{ background: "oklch(1 0 0 / 92%)", backdropFilter: "blur(32px) saturate(180%)", border: "1px solid oklch(0 0 0 / 8%)", boxShadow: "0 8px 40px oklch(0 0 0 / 14%)" }}>
          <div className="p-2">
            <button onClick={() => { setOpen(false); navigate("/my-profile"); }}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-all">
              <UserIcon className="w-4 h-4" /> My Profile
            </button>
            {user.role === "worker" && (
              <button onClick={() => { setOpen(false); navigate("/onboarding"); }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-all">
                <Briefcase className="w-4 h-4" /> Edit Work Profile
              </button>
            )}
            <div className="divider-glass my-1" />
            <button onClick={() => { setOpen(false); logout(); navigate("/login"); }}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-all">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SideNavLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-sm font-medium ${active ? "text-white" : "text-slate-600 hover:bg-white/50"}`}
      style={active ? { background: "oklch(0.52 0.20 258)", boxShadow: "0 4px 14px oklch(0.52 0.20 258 / 38%)" } : {}}>
      {icon} {label}
    </Link>
  );
}

function BottomLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`flex flex-col items-center gap-1 transition-all ${active ? "text-indigo-600" : "text-slate-400"}`}>
      {icon}<span className="text-[10px] font-semibold">{label}</span>
    </Link>
  );
}
