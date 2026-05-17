import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { KeyRound, ArrowLeft, Phone, Lock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

type Step = "email" | "otp" | "newpass" | "done";

export default function ForgotPassword() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const navigate = useNavigate();

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      toast.success("OTP sent to your registered mobile number!");
      setStep("otp");
    } catch (err: any) {
      toast.error(err.message || "Email not found");
    } finally { setLoading(false); }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post("/auth/verify-otp", { email, otp });
      setResetToken(data.resetToken);
      toast.success("OTP verified!");
      setStep("newpass");
    } catch (err: any) {
      toast.error(err.message || "Invalid OTP");
    } finally { setLoading(false); }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { toast.error("Passwords do not match"); return; }
    if (newPassword.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { resetToken, newPassword });
      toast.success("Password updated successfully!");
      setStep("done");
    } catch (err: any) {
      toast.error(err.message || "Failed to reset password");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ 
      backgroundImage: "radial-gradient(ellipse 100% 70% at 0% 0%, oklch(0.82 0.09 258 / 50%) 0%, transparent 55%), radial-gradient(ellipse 70% 60% at 100% 5%, oklch(0.84 0.07 195 / 40%) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 50% 100%, oklch(0.86 0.06 280 / 35%) 0%, transparent 50%)",
      backgroundColor: "oklch(0.955 0.018 248)",
      backgroundAttachment: "fixed"
    }}>
      <div className="w-full max-w-md animate-fade-up">
        {/* Back */}
        <Link to="/login" className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-700 mb-6 transition-all">
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>

        <div className="card-glass p-8">
          {/* Steps indicator */}
          <div className="flex items-center gap-2 mb-8">
            {(["email","otp","newpass","done"] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === s ? "text-white shadow-lg" :
                  (["email","otp","newpass","done"].indexOf(step) > i) ? "bg-green-100 text-green-600" :
                  "bg-white/50 text-slate-400"
                }`} style={step === s ? { background: "oklch(0.52 0.20 258)", boxShadow: "0 4px 12px oklch(0.52 0.20 258 / 40%)" } : {}}>
                  {["email","otp","newpass","done"].indexOf(step) > i ? <CheckCircle2 className="w-4 h-4" /> : i+1}
                </div>
                {i < 3 && <div className={`flex-1 h-0.5 rounded-full transition-all ${["email","otp","newpass","done"].indexOf(step) > i ? "bg-green-300" : "bg-slate-200"}`} />}
              </div>
            ))}
          </div>

          {step === "email" && (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "oklch(0.52 0.20 258 / 12%)" }}>
                  <KeyRound className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">Forgot Password</h1>
                  <p className="text-sm text-slate-500">We'll send an OTP to your phone</p>
                </div>
              </div>
              <form onSubmit={handleRequestOtp} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="name@example.com" className="input-glass h-12" />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full h-12 justify-center">
                  {loading ? "Sending OTP..." : "Send OTP to Mobile"}
                </button>
              </form>
            </>
          )}

          {step === "otp" && (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "oklch(0.58 0.20 195 / 12%)" }}>
                  <Phone className="w-6 h-6 text-teal-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">Enter OTP</h1>
                  <p className="text-sm text-slate-500">Check your registered mobile number</p>
                </div>
              </div>
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">6-Digit OTP</label>
                  <input type="text" required maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000" className="input-glass h-12 text-center text-2xl tracking-[0.5em] font-bold" />
                  <p className="text-xs text-slate-400 text-center">OTP expires in 10 minutes</p>
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full h-12 justify-center">
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>
                <button type="button" onClick={() => setStep("email")} className="w-full text-center text-sm text-slate-400 hover:text-slate-600 transition-all">
                  Didn't receive OTP? Go back
                </button>
              </form>
            </>
          )}

          {step === "newpass" && (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "oklch(0.62 0.18 160 / 12%)" }}>
                  <Lock className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">New Password</h1>
                  <p className="text-sm text-slate-500">Choose a strong password</p>
                </div>
              </div>
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">New Password</label>
                  <input type="password" required value={newPassword} onChange={e => setNewPassword(e.target.value)}
                    placeholder="Min. 6 characters" className="input-glass h-12" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Confirm Password</label>
                  <input type="password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password" className="input-glass h-12" />
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-red-500">Passwords do not match</p>
                  )}
                </div>
                <button type="submit" disabled={loading || (!!confirmPassword && newPassword !== confirmPassword)} className="btn-primary w-full h-12 justify-center">
                  {loading ? "Updating..." : "Update Password"}
                </button>
              </form>
            </>
          )}

          {step === "done" && (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-slate-800 mb-2">Password Updated!</h1>
              <p className="text-slate-500 mb-6">You can now sign in with your new password.</p>
              <button onClick={() => navigate("/login")} className="btn-primary w-full h-12 justify-center">
                Go to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
