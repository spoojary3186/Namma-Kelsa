import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Briefcase,
  User,
  Eye,
  EyeOff,
  Phone,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { api } from "../services/api";

import { toast } from "sonner";

type Step = "form" | "otp";

export default function Register() {

  const [step, setStep] =
    useState<Step>("form");

  const [name, setName] =
    useState("");

  const [username, setUsername] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [confirmPassword,
    setConfirmPassword] =
    useState("");

  const [role, setRole] =
    useState<"worker" | "customer">(
      "customer"
    );

  const [otp, setOtp] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [showPass, setShowPass] =
    useState(false);

  const [showConfirm,
    setShowConfirm] =
    useState(false);

  const [error, setError] =
    useState("");

  const navigate = useNavigate();



  // REGISTER

  const handleRegister = async (
    e: React.FormEvent
  ) => {

    e.preventDefault();

    setError("");



    if (
      password !== confirmPassword
    ) {

      setError(
        "Passwords do not match"
      );

      return;
    }



    if (password.length < 6) {

      setError(
        "Password must be at least 6 characters"
      );

      return;
    }



    if (
      !phone.match(/^[6-9]\d{9}$/)
    ) {

      setError(
        "Enter a valid 10-digit mobile number"
      );

      return;
    }



    setLoading(true);

    try {

      await api.post(
        "/auth/register",
        {
          name,
          username,
          email,
          password,
          role,
          phone
        }
      );



      toast.success(
        `OTP sent to +91 ${phone}`
      );

      setStep("otp");

    } catch (err: any) {

      console.error(err);

      setError(
        err?.message ||
        "Registration failed"
      );

    } finally {

      setLoading(false);
    }
  };



  // VERIFY OTP

  const handleVerifyOtp = async (
    e: React.FormEvent
  ) => {

    e.preventDefault();

    setLoading(true);

    setError("");



    try {

      await api.post(
        "/auth/verify-register-otp",
        {
          email,
          otp
        }
      );



      toast.success(
        "Account created successfully"
      );

      navigate("/login");

    } catch (err: any) {

      console.error(err);

      setError(
        "Invalid OTP"
      );

    } finally {

      setLoading(false);
    }
  };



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



          {/* ERROR */}

          {error && (

            <div
              className="
                mb-5
                flex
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
                {error}
              </p>

            </div>
          )}



          {step === "form" ? (

            <>

              <h2
                className="
                  text-3xl
                  font-bold
                  text-slate-800
                  mb-1
                "
              >
                Create Account
              </h2>

              <p
                className="
                  text-sm
                  text-slate-400
                  mb-6
                "
              >
                Join workers and customers
              </p>



              {/* ROLE */}

              <div
                className="
                  grid
                  grid-cols-2
                  gap-3
                  mb-6
                "
              >

                {["customer", "worker"]
                  .map((item) => (

                  <button
                    key={item}

                    type="button"

                    onClick={() =>
                      setRole(
                        item as
                        "customer" |
                        "worker"
                      )
                    }

                    className={`
                      flex
                      items-center
                      justify-center
                      gap-2
                      py-3
                      rounded-2xl
                      font-semibold
                      text-sm
                      transition-all

                      ${
                        role === item

                        ? "text-white shadow-lg"

                        : "text-slate-500 bg-white/60 border border-black/5"
                      }
                    `}

                    style={
                      role === item
                      ? {
                        background:
                          "oklch(0.52 0.20 258)"
                      }
                      : {}
                    }
                  >

                    {item === "customer"

                      ? <User className="w-4 h-4" />

                      : <Briefcase className="w-4 h-4" />
                    }

                    {
                      item.charAt(0)
                        .toUpperCase()
                      +
                      item.slice(1)
                    }

                  </button>

                ))}

              </div>



              {/* FORM */}

              <form
                onSubmit={handleRegister}
                className="space-y-4"
              >

                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                  placeholder="Full Name"
                  className="input-glass h-12"
                />



                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value
                    )
                  }
                  placeholder="Username"
                  className="input-glass h-12"
                />



                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) =>
                    setEmail(
                      e.target.value
                    )
                  }
                  placeholder="Email Address"
                  className="input-glass h-12"
                />



                {/* PHONE */}

                <div
                  className="
                    flex
                    w-full
                    overflow-hidden
                    rounded-2xl
                    border
                    border-black/5
                    bg-white/70
                  "
                >

                  <div
                    className="
                      flex
                      items-center
                      justify-center
                      px-4
                      min-w-[80px]
                      border-r
                      border-black/5
                      font-semibold
                      text-slate-600
                    "
                  >
                    +91
                  </div>



                  <input
                    type="tel"
                    required
                    maxLength={10}

                    value={phone}

                    onChange={(e) =>
                      setPhone(
                        e.target.value
                          .replace(/\D/g, "")
                      )
                    }

                    placeholder="Mobile Number"

                    className="
                      h-12
                      w-full
                      bg-transparent
                      px-4
                      outline-none
                    "
                  />

                </div>



                {/* PASSWORD */}

                <div className="relative">

                  <input
                    type={
                      showPass
                        ? "text"
                        : "password"
                    }

                    required

                    value={password}

                    onChange={(e) =>
                      setPassword(
                        e.target.value
                      )
                    }

                    placeholder="Password"

                    className="
                      input-glass
                      h-12
                      pr-12
                    "
                  />



                  <button
                    type="button"

                    onClick={() =>
                      setShowPass(
                        !showPass
                      )
                    }

                    className="
                      absolute
                      right-4
                      top-1/2
                      -translate-y-1/2
                      text-slate-400
                    "
                  >

                    {showPass

                      ? <EyeOff className="w-4 h-4" />

                      : <Eye className="w-4 h-4" />
                    }

                  </button>

                </div>



                {/* CONFIRM */}

                <div className="relative">

                  <input
                    type={
                      showConfirm
                        ? "text"
                        : "password"
                    }

                    required

                    value={confirmPassword}

                    onChange={(e) =>
                      setConfirmPassword(
                        e.target.value
                      )
                    }

                    placeholder="Confirm Password"

                    className="
                      input-glass
                      h-12
                      pr-12
                    "
                  />



                  <button
                    type="button"

                    onClick={() =>
                      setShowConfirm(
                        !showConfirm
                      )
                    }

                    className="
                      absolute
                      right-4
                      top-1/2
                      -translate-y-1/2
                      text-slate-400
                    "
                  >

                    {showConfirm

                      ? <EyeOff className="w-4 h-4" />

                      : <Eye className="w-4 h-4" />
                    }

                  </button>

                </div>



                {/* PASSWORD STATUS */}

                {
                  confirmPassword &&
                  password === confirmPassword && (

                    <p
                      className="
                        text-xs
                        text-green-600
                        flex
                        items-center
                        gap-1
                      "
                    >

                      <CheckCircle2
                        className="
                          w-3
                          h-3
                        "
                      />

                      Passwords match

                    </p>
                  )
                }



                <button
                  type="submit"

                  disabled={loading}

                  className="
                    btn-primary
                    w-full
                    h-12
                    justify-center
                    mt-2
                  "
                >

                  {loading

                    ? "Sending OTP..."

                    : "Continue with OTP Verification"
                  }

                </button>

              </form>

            </>

          ) : (

            <>

              <div
                className="
                  flex
                  items-center
                  gap-3
                  mb-6
                "
              >

                <div
                  className="
                    w-14
                    h-14
                    rounded-2xl
                    flex
                    items-center
                    justify-center
                    bg-indigo-100
                  "
                >

                  <Phone
                    className="
                      w-6
                      h-6
                      text-indigo-600
                    "
                  />

                </div>



                <div>

                  <h2
                    className="
                      text-2xl
                      font-bold
                      text-slate-800
                    "
                  >
                    Verify OTP
                  </h2>

                  <p
                    className="
                      text-sm
                      text-slate-400
                    "
                  >
                    OTP sent to +91 {phone}
                  </p>

                </div>

              </div>



              <form
                onSubmit={handleVerifyOtp}
                className="space-y-5"
              >

                <input
                  type="text"
                  required
                  maxLength={6}

                  value={otp}

                  onChange={(e) =>
                    setOtp(
                      e.target.value
                        .replace(/\D/g, "")
                    )
                  }

                  placeholder="000000"

                  className="
                    input-glass
                    h-14
                    text-center
                    text-2xl
                    tracking-[0.4em]
                    font-bold
                  "
                />



                <button
                  type="submit"

                  disabled={loading}

                  className="
                    btn-primary
                    w-full
                    h-12
                    justify-center
                  "
                >

                  {loading

                    ? "Verifying..."

                    : "Verify & Create Account"
                  }

                </button>



                <button
                  type="button"

                  onClick={() =>
                    setStep("form")
                  }

                  className="
                    w-full
                    text-sm
                    text-slate-500
                    hover:text-slate-700
                  "
                >
                  ← Change details
                </button>

              </form>

            </>
          )}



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

              Already have an account?{" "}

              <Link
                to="/login"

                className="
                  font-bold
                  text-indigo-600
                  hover:underline
                "
              >
                Sign In
              </Link>

            </p>

          </div>

        </div>

      </div>

    </div>
  );
}