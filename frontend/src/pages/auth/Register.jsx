import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { CheckCircle2, Mail, ShieldCheck, ArrowRight, ArrowLeft, Lock, User, Phone, Eye, EyeOff } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    gender: "MALE",
    dob: "",
    bloodGroup: "Don't Know",
    mobile: "",
    emailOtp: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [emailSent, setEmailSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const change = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
    setError("");
  };

  // -------------------------
  // SEND EMAIL OTP
  // -------------------------
  const sendEmailOtp = async () => {
    const targetEmail = form.email.trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading("sendEmail");
      setError("");
      setSuccess("");

      const response = await axios.post(`${API_URL}/api/auth/send-email-otp`, {
        email: targetEmail,
      });

      if (response.data?.success) {
        setEmailSent(true);
        setSuccess(`Verification code sent to ${targetEmail}. Please check your inbox.`);
      } else {
        setError(response.data?.message || "Unable to send email OTP.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send verification email. Please check your email address."
      );
    } finally {
      setLoading("");
    }
  };

  // -------------------------
  // VERIFY EMAIL OTP
  // -------------------------
  const verifyEmailOtp = async () => {
    const cleanOtp = form.emailOtp.trim();
    if (cleanOtp.length !== 6) {
      setError("Please enter the complete 6-digit email OTP.");
      return;
    }

    try {
      setLoading("verifyEmail");
      setError("");
      setSuccess("");

      const response = await axios.post(
        `${API_URL}/api/auth/verify-email-otp`,
        {
          email: form.email.trim().toLowerCase(),
          otp: cleanOtp,
        }
      );

      if (response.data?.success) {
        setEmailVerified(true);
        setSuccess("Email address verified successfully!");
      } else {
        setError(response.data?.message || "Invalid email OTP.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid or expired email OTP. Please request a new code."
      );
    } finally {
      setLoading("");
    }
  };

  // -------------------------
  // CREATE ACCOUNT
  // -------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!emailVerified) {
      setError("Please verify your email address before creating an account.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading("register");

      const response = await axios.post(
        `${API_URL}/api/auth/register`,
        {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          gender: form.gender,
          dob: form.dob || undefined,
          dateOfBirth: form.dob || undefined,
          bloodGroup: form.bloodGroup || "Don't Know",
          mobile: form.mobile ? form.mobile.replace(/\D/g, "").slice(-10) : undefined,
          password: form.password,
        }
      );

      if (response.data?.success) {
        setSuccess("Account created successfully! Redirecting to login...");
        setTimeout(() => {
          navigate("/login", {
            state: {
              email: form.email.trim().toLowerCase(),
              registered: true,
            },
          });
        }, 1500);
      } else {
        setError(response.data?.message || "Registration failed.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create account. Please try again."
      );
    } finally {
      setLoading("");
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Full-Height Medical Onboarding Showcase */}
      <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-12 xl:p-16 bg-slate-900 text-white overflow-hidden">
        <img
          src="/images/critical-care-suite.jpg"
          alt="MediFlow Medical Centre Suite"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/75 to-sky-950/60" />
        <div className="relative z-10">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center space-x-2.5 text-white"
          >
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-400 flex items-center justify-center shadow-lg font-extrabold">
              M
            </span>
            <span className="font-extrabold text-lg tracking-tight">
              MediFlow <span className="text-sky-300">Medical</span>
            </span>
          </button>
        </div>
        <div className="relative z-10 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200">
            Patient Self-Service Onboarding
          </span>
          <h2 className="text-3xl font-extrabold leading-snug">
            Instant Access to Verified Specialists & Digital Records.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Verify your email once with a 6-digit OTP to unlock online appointment booking,
            Gemini AI clinical triage, digital prescriptions, and billing history.
          </p>
        </div>
      </div>

      {/* Right Full-Width Registration Area */}
      <div className="lg:col-span-7 flex items-center justify-center px-4 py-8 sm:px-10 lg:px-14">
      <div className="w-full max-w-2xl bg-white rounded-[28px] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.08)] border border-slate-200/80 p-6 sm:p-9">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Medical Centre Home
          </button>
          <button
            type="button"
            onClick={() => navigate("/careers")}
            className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline"
          >
            Apply as Staff →
          </button>
        </div>
        {/* HEADER */}
        <div className="text-center mb-6">
          <div className="mx-auto w-12 h-12 bg-gradient-to-br from-sky-50 to-teal-50 border border-sky-100 text-sky-600 rounded-2xl flex items-center justify-center mb-3 shadow-sm">
            <User className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Create Patient Account
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Fast onboarding with verified email & instant doctor booking
          </p>
        </div>

        {/* ERROR NOTIFICATION */}
        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* SUCCESS NOTIFICATION */}
        {success && (
          <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* FIRST + LAST NAME */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                First Name *
              </label>
              <input
                type="text"
                name="firstName"
                value={form.firstName}
                onChange={change}
                required
                placeholder="John"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Last Name *
              </label>
              <input
                type="text"
                name="lastName"
                value={form.lastName}
                onChange={change}
                required
                placeholder="Doe"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* GENDER SELECTOR: MALE, FEMALE, OTHERS */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gender *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Male", value: "MALE" },
                { label: "Female", value: "FEMALE" },
                { label: "Others", value: "OTHER" },
              ].map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setForm({ ...form, gender: g.value })}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all text-center flex items-center justify-center gap-1.5 ${
                    form.gender === g.value
                      ? "border-sky-600 bg-sky-50 text-sky-700 font-semibold ring-1 ring-sky-500 shadow-sm"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      form.gender === g.value ? "bg-sky-600" : "bg-slate-300"
                    }`}
                  />
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* DATE OF BIRTH + BLOOD GROUP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date of Birth *
              </label>
              <input
                type="date"
                name="dob"
                value={form.dob}
                onChange={change}
                required
                max={new Date().toISOString().split("T")[0]}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Blood Group (Default: Don't Know)
              </label>
              <select
                name="bloodGroup"
                value={form.bloodGroup}
                onChange={change}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500 bg-white text-slate-700 font-medium"
              >
                <option value="Don't Know">Don't Know (Default)</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          {/* EMAIL WITH SEND OTP BUTTON */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address * (OTP will be sent here)
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={change}
                disabled={emailVerified}
                required
                placeholder="your.email@example.com"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500 disabled:bg-slate-100 disabled:text-slate-600"
              />
              {!emailVerified && (
                <button
                  type="button"
                  onClick={sendEmailOtp}
                  disabled={loading === "sendEmail" || !form.email}
                  className="px-4 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {loading === "sendEmail"
                    ? "Sending..."
                    : emailSent
                    ? "Resend Code"
                    : "Send OTP"}
                </button>
              )}
            </div>
          </div>

          {/* EMAIL OTP VERIFICATION BOX */}
          {!emailVerified && (
            <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-xl">
              <label className="block text-xs font-semibold text-sky-900 mb-1">
                Enter 6-Digit Email Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  name="emailOtp"
                  value={form.emailOtp}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      emailOtp: e.target.value.replace(/\D/g, "").slice(0, 6),
                    })
                  }
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="123456"
                  disabled={!emailSent}
                  className="flex-1 rounded-lg border border-sky-300 px-3.5 py-2.5 text-sm font-mono tracking-widest outline-none focus:ring-2 focus:ring-sky-500 bg-white disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={verifyEmailOtp}
                  disabled={
                    !emailSent ||
                    form.emailOtp.length !== 6 ||
                    loading === "verifyEmail"
                  }
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:bg-slate-300 transition-colors whitespace-nowrap"
                >
                  {loading === "verifyEmail" ? "Verifying..." : "Verify Code"}
                </button>
              </div>
              <p className="text-[11px] text-sky-700 mt-1.5">
                {emailSent
                  ? "Check your email inbox (and spam folder) for the 6-digit verification code."
                  : "Click 'Send OTP' above to receive your verification code."}
              </p>
            </div>
          )}

          {emailVerified && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Email verified: <strong>{form.email}</strong></span>
            </div>
          )}

          {/* MOBILE NUMBER (OPTIONAL / NO OTP) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mobile Number (Optional)
            </label>
            <div className="flex gap-2">
              <div className="flex items-center px-3 rounded-lg border border-slate-300 bg-slate-50 text-slate-600 text-xs font-medium">
                +91
              </div>
              <input
                type="tel"
                name="mobile"
                value={form.mobile}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                  })
                }
                placeholder="9876543210 (Optional)"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Mobile OTP is no longer required. Mobile number is optional for hospital contact only.
            </p>
          </div>

          {/* PASSWORD */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={change}
                disabled={!emailVerified}
                required
                minLength={8}
                placeholder="Minimum 8 characters (Uppercase, number, symbol)"
                className="w-full rounded-lg border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={!emailVerified}
                tabIndex="-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none disabled:opacity-40"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* CONFIRM PASSWORD */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm Password *
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={change}
                disabled={!emailVerified}
                required
                minLength={8}
                placeholder="Confirm password"
                className="w-full rounded-lg border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={!emailVerified}
                tabIndex="-1"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none disabled:opacity-40"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={!emailVerified || loading === "register"}
            className="w-full rounded-lg bg-sky-600 py-3 font-semibold text-white text-sm hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {loading === "register" ? "Creating Account..." : "Create Patient Account"}
          </button>
        </form>

        {/* LOGIN LINK */}
        <p className="text-center text-xs text-slate-500 mt-5">
          Already registered?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-semibold text-sky-600 hover:text-sky-800 hover:underline"
          >
            Sign in to your account
          </button>
        </p>
      </div>
      </div>
    </div>
  );
}
