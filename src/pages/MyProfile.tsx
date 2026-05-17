import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

import {
  User,
  Mail,
  Briefcase,
  MapPin,
  Phone,
  Star,
  Edit2,
  Loader2,
  ShieldCheck
} from "lucide-react";

import { toast } from "sonner";

import { Link } from "react-router-dom";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

interface WorkerData {
  id: number;
  userId: number;
  name: string;
  phone: string;
  skillName: string;
  wage: number;
  location: string;
  description?: string;
  imageUrl?: string;
  isAvailable?: number;
}



// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────

export default function MyProfile() {

  const { user } = useAuth();



  const [workerData,
    setWorkerData] =
    useState<WorkerData | null>(null);

  const [loading,
    setLoading] =
    useState(true);

  const [savingPassword,
    setSavingPassword] =
    useState(false);

  const [showPasswordForm,
    setShowPasswordForm] =
    useState(false);



  const [currentPassword,
    setCurrentPassword] =
    useState("");

  const [newPassword,
    setNewPassword] =
    useState("");

  const [confirmPassword,
    setConfirmPassword] =
    useState("");

  const passwordsMatch =
  confirmPassword.length === 0 ||
  newPassword === confirmPassword;



  // ───────────────────────────
  // FETCH WORKER PROFILE
  // ───────────────────────────

  useEffect(() => {

    let mounted = true;



    async function fetchProfile() {

      if (!user) {

        setLoading(false);

        return;
      }



      try {

        if (user.role === "worker") {

          const workers =
            await api.get<any[]>(
              "/workers",
              user.token
            );



          const mine =
            workers.find(
              (w) =>
                w.userId ===
                user.userId
            ) || null;



          if (mounted) {

            setWorkerData(mine);
          }
        }

      } catch {

        toast.error(
          "Failed to load profile."
        );

      } finally {

        if (mounted) {

          setLoading(false);
        }
      }
    }



    fetchProfile();



    return () => {
      mounted = false;
    };

  }, [user]);



  // ───────────────────────────
  // CHANGE PASSWORD
  // ───────────────────────────

  const handlePasswordChange =
    async () => {

      if (
        !currentPassword ||
        !newPassword ||
        !confirmPassword
      ) {

        toast.error(
          "Please fill all password fields."
        );

        return;
      }



      if (newPassword.length < 6) {

        toast.error(
          "Password must be at least 6 characters."
        );

        return;
      }



      if (
        newPassword !==
        confirmPassword
      ) {

        toast.error(
          "Passwords do not match."
        );

        return;
      }



      try {

        setSavingPassword(true);



        await api.post(

          "/auth/change-password",

          {
            currentPassword,
            newPassword
          },

          user?.token
        );



        toast.success(
          "Password updated successfully."
        );



        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");

        setShowPasswordForm(false);

      } catch (err: any) {

        toast.error(
          err?.message ||
          "Incorrect current password."
        );

      } finally {

        setSavingPassword(false);
      }
    };



  // ───────────────────────────
  // UNAUTHORIZED
  // ───────────────────────────

  if (!user) {

    return (

      <div className="flex items-center justify-center h-full p-6">

        <div className="card-glass p-8 text-center max-w-sm w-full">

          <p className="text-slate-600 mb-5">

            Please login to access your profile.

          </p>



          <Link to="/login">

            <button className="btn-primary w-full h-11">

              Sign In

            </button>

          </Link>

        </div>

      </div>
    );
  }



  // ───────────────────────────
  // LOADING
  // ───────────────────────────

  if (loading) {

    return (

      <div className="flex items-center justify-center min-h-[60vh]">

        <div className="flex flex-col items-center gap-4">

          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />

          <p className="text-slate-500">

            Loading profile...

          </p>

        </div>

      </div>
    );
  }



  // ───────────────────────────
  // UI
  // ───────────────────────────

  return (

    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6 animate-fade-up">



      {/* HEADER */}

      <div className="card-glass p-8 text-center overflow-hidden relative">

        <div
          className="absolute inset-0 opacity-20"
          style={{
            background:
              "radial-gradient(circle at top right, oklch(0.52 0.20 258 / 20%), transparent 40%)"
          }}
        />



        {/* PROFILE IMAGE */}

        {workerData?.imageUrl ? (

          <img
            src={workerData.imageUrl}
            alt={workerData.name}

            className="
              w-28
              h-28
              rounded-full
              object-cover
              border-4
              border-white
              shadow-2xl
              mx-auto
              relative
              z-10
            "
          />

        ) : (

          <div
            className="
              w-28
              h-28
              rounded-full
              mx-auto
              flex
              items-center
              justify-center
              text-4xl
              font-bold
              text-white
              shadow-2xl
              relative
              z-10
            "
            style={{
              background:
                "linear-gradient(135deg, oklch(0.52 0.20 258), oklch(0.58 0.20 195))"
            }}
          >

            {(workerData?.name ||
              user.name ||
              "U")
              .charAt(0)
              .toUpperCase()}

          </div>

        )}



        <h2 className="text-3xl font-bold text-slate-800 mt-5 relative z-10">

          {workerData?.name ||
            user.name ||
            "User"}

        </h2>



        <div className="flex items-center justify-center gap-2 mt-3 flex-wrap relative z-10">

          <span className="tag-indigo capitalize">

            {user.role === "worker"
              ? workerData?.skillName || "Worker"
              : "Customer"}

          </span>



          <span className="tag-glass flex items-center gap-1">

            <ShieldCheck className="w-3 h-3" />

            Verified

          </span>

        </div>

      </div>



      {/* ACCOUNT DETAILS */}

      <div className="card-glass p-6 space-y-4">

        <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider">

          Account Details

        </h3>



        <div className="divider-glass" />



        <InfoRow
          icon={<User className="w-4 h-4" />}
          label="Full Name"
          value={user.name || "Not provided"}
        />



        <InfoRow
          icon={<User className="w-4 h-4" />}
          label="Username"
          value={user.username || "Not set"}
        />



        <InfoRow
          icon={<Mail className="w-4 h-4" />}
          label="Email Address"
          value={user.email || "Not provided"}
        />



        {/* PASSWORD BUTTON */}

        <div className="pt-3 flex justify-end">

          <button
            onClick={() =>
              setShowPasswordForm(
                !showPasswordForm
              )
            }

            className={`
              h-11
              px-5
              rounded-xl
              font-semibold
              transition-all
              ${
                showPasswordForm
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "btn-primary"
              }
            `}
          >

            {showPasswordForm
              ? "Cancel"
              : "Change Password"}

          </button>

        </div>



        {/* PASSWORD FORM */}

        {showPasswordForm && (

          <div className="space-y-3 pt-4">

            <input
              type="password"

              placeholder="Current Password"

              value={currentPassword}

              onChange={(e) =>
                setCurrentPassword(
                  e.target.value
                )
              }

              className="input-glass h-11 w-full"
            />



            <input
              type="password"

              placeholder="New Password"

              value={newPassword}

              onChange={(e) =>
                setNewPassword(
                  e.target.value
                )
              }

              className="input-glass h-11 w-full"
            />



            <div className="space-y-1">

              <input
                type="password"

                placeholder="Confirm New Password"

                value={confirmPassword}

                onChange={(e) =>
                  setConfirmPassword(
                    e.target.value
                  )
                }

                className={`
                  input-glass
                  h-11
                  w-full

                  ${
                    confirmPassword.length > 0
                      ? passwordsMatch
                        ? "border-green-500 focus:border-green-500"
                        : "border-red-500 focus:border-red-500"
                      : ""
                  }
                `}
              />



              {confirmPassword.length > 0 && (

                passwordsMatch ? (

                  <p className="text-xs text-green-600 font-medium px-1">

                    Passwords match

                  </p>

                ) : (

                  <p className="text-xs text-red-500 font-medium px-1">

                    Passwords do not match

                  </p>

                )

              )}

            </div>



            <button
              onClick={handlePasswordChange}

              disabled={
                savingPassword ||
                !passwordsMatch
              }

              className="
                btn-primary
                w-full
                h-11
                flex
                items-center
                justify-center
                gap-2
              "
            >

              {savingPassword ? (

                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>

              ) : (

                "Save New Password"

              )}

            </button>

          </div>

        )}

      </div>



      {/* WORKER DETAILS */}

      {user.role === "worker" && workerData && (

        <div className="card-glass p-6 space-y-4">

          <div className="flex items-center justify-between">

            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider">

              Work Profile

            </h3>



            <Link to="/onboarding">

              <button className="btn-glass text-xs px-3 py-2 gap-1">

                <Edit2 className="w-3 h-3" />

                Edit

              </button>

            </Link>

          </div>



          <div className="divider-glass" />



          <InfoRow
            icon={<Briefcase className="w-4 h-4" />}
            label="Skill"
            value={workerData.skillName}
          />



          <InfoRow
            icon={<MapPin className="w-4 h-4" />}
            label="Location"
            value={workerData.location}
          />



          <InfoRow
            icon={<Phone className="w-4 h-4" />}
            label="Phone"
            value={workerData.phone}
          />



          <InfoRow
            icon={<Star className="w-4 h-4" />}
            label="Daily Wage"
            value={`₹${workerData.wage}/day`}
          />



          <div className="flex items-center gap-2 pt-2">

            <span
              className={`
                w-2
                h-2
                rounded-full
                ${
                  workerData.isAvailable
                    ? "bg-green-500"
                    : "bg-slate-300"
                }
              `}
            />



            <span className="text-sm font-medium text-slate-600">

              {workerData.isAvailable
                ? "Available for work"
                : "Currently busy"}

            </span>

          </div>



          {workerData.description && (

            <div
              className="
                mt-4
                p-4
                rounded-2xl
                text-sm
                text-slate-600
                leading-relaxed
              "
              style={{
                background:
                  "oklch(1 0 0 / 40%)",

                border:
                  "1px solid oklch(0 0 0 / 6%)"
              }}
            >

              {workerData.description}

            </div>

          )}

        </div>

      )}



      {/* EMPTY WORKER PROFILE */}

      {user.role === "worker" && !workerData && (

        <div className="card-glass p-8 text-center">

          <Briefcase className="w-12 h-12 mx-auto mb-4 text-slate-300" />



          <p className="text-slate-500 font-medium mb-5">

            You haven't created your work profile yet.

          </p>



          <Link to="/onboarding">

            <button className="btn-primary px-6 py-3">

              Set Up Work Profile

            </button>

          </Link>

        </div>

      )}

    </div>
  );
}



// ─────────────────────────────────────────────
// INFO ROW
// ─────────────────────────────────────────────

function InfoRow({
  icon,
  label,
  value
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {

  return (

    <div className="flex items-center gap-3">

      <div
        className="
          w-9
          h-9
          rounded-xl
          flex
          items-center
          justify-center
          text-indigo-500
          flex-shrink-0
        "
        style={{
          background:
            "oklch(0.52 0.20 258 / 10%)"
        }}
      >

        {icon}

      </div>



      <div className="flex-1 flex justify-between items-center gap-4">

        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">

          {label}

        </span>



        <span className="text-sm font-medium text-slate-700 text-right break-all">

          {value}

        </span>

      </div>

    </div>
  );
}