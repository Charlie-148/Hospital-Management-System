import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    mobile: "",
    emailOtp: "",
    mobileOtp: "",
    password: "",
    confirmPassword: "",
  });

  const [emailSent, setEmailSent] = useState(false);
  const [mobileSent, setMobileSent] = useState(false);

  const [emailVerified, setEmailVerified] = useState(false);
  const [mobileVerified, setMobileVerified] = useState(false);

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
    if (!form.email) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading("sendEmail");
      setError("");
      setSuccess("");

      const response = await axios.post(`${API_URL}/api/auth/send-email-otp`, {
        email: form.email,
      });

      if (response.data?.success) {
        setEmailSent(true);
        setSuccess(response.data?.message || "Email OTP sent successfully.");
      } else {
        setError(response.data?.message || "Unable to send email OTP.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send email OTP."
      );
    } finally {
      setLoading("");
    }
  };

  // -------------------------
  // VERIFY EMAIL OTP
  // -------------------------
  const verifyEmailOtp = async () => {
    if (form.emailOtp.length !== 6) {
      setError("Please enter the 6-digit email OTP.");
      return;
    }

    try {
      setLoading("verifyEmail");
      setError("");
      setSuccess("");

      const response = await axios.post(
        `${API_URL}/api/auth/verify-email-otp`,
        {
          email: form.email,
          otp: form.emailOtp,
        }
      );

      if (response.data?.success) {
        setEmailVerified(true);
        setSuccess("Email verified successfully.");
      } else {
        setError(
          response.data?.message ||
            "Invalid email OTP."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid or expired email OTP."
      );
    } finally {
      setLoading("");
    }
  };

  // -------------------------
  // SEND MOBILE OTP
  // -------------------------
  const sendMobileOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setError(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    try {
      setLoading("sendMobile");
      setError("");
      setSuccess("");

      const response = await axios.post(`${API_URL}/api/auth/send-mobile-otp`, {
        mobile: form.mobile,
      });

      if (response.data?.success) {
        setMobileSent(true);
        setSuccess(response.data?.message || "Mobile OTP sent successfully.");
      } else {
        setError(response.data?.message || "Unable to send mobile OTP.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send mobile OTP."
      );
    } finally {
      setLoading("");
    }
  };

  // -------------------------
  // VERIFY MOBILE OTP
  // -------------------------
  const verifyMobileOtp = async () => {
    if (form.mobileOtp.length !== 6) {
      setError("Please enter the 6-digit mobile OTP.");
      return;
    }

    try {
      setLoading("verifyMobile");
      setError("");
      setSuccess("");

      const response = await axios.post(
        `${API_URL}/api/auth/verify-mobile-otp`,
        {
          mobile: form.mobile,
          otp: form.mobileOtp,
        }
      );

      if (response.data?.success) {
        setMobileVerified(true);
        setSuccess(
          "Mobile number verified successfully."
        );
      } else {
        setError(
          response.data?.message ||
            "Invalid mobile OTP."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid or expired mobile OTP."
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

    // BOTH ARE REQUIRED
    if (!emailVerified) {
      setError(
        "Please verify your email before creating an account."
      );
      return;
    }

    if (!mobileVerified) {
      setError(
        "Please verify your mobile number before creating an account."
      );
      return;
    }

    if (form.password.length < 8) {
      setError(
        "Password must be at least 8 characters long."
      );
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
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          mobile: form.mobile,
          password: form.password,
        }
      );

      if (response.data?.success) {
        setSuccess(
          "Account created successfully. Redirecting to login..."
        );

        setTimeout(() => {
          navigate("/login");
        }, 1500);
      } else {
        setError(
          response.data?.message ||
            "Registration failed."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create account."
      );
    } finally {
      setLoading("");
    }
  };

  const bothVerified =
    emailVerified && mobileVerified;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">

      <div className="w-full max-w-[480px] bg-white rounded-2xl shadow-lg p-8">

        {/* HEADER */}
        <div className="text-center mb-7">
          <h1 className="text-3xl font-bold text-gray-900">
            Create Account
          </h1>

          <p className="text-gray-500 mt-2">
            Register as a patient
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUCCESS */}
        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          {/* FIRST + LAST NAME */}
          <div className="grid grid-cols-2 gap-4">

            <div>
              <label className="block text-sm font-medium mb-1">
                First Name
              </label>

              <input
                type="text"
                name="firstName"
                value={form.firstName}
                onChange={change}
                required
                placeholder="First name"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Last Name
              </label>

              <input
                type="text"
                name="lastName"
                value={form.lastName}
                onChange={change}
                required
                placeholder="Last name"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

          </div>

          {/* EMAIL */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Email
            </label>

            <div className="flex gap-2">

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={change}
                disabled={emailVerified}
                required
                placeholder="you@example.com"
                className="flex-1 rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />

              {!emailVerified && (
                <button
                  type="button"
                  onClick={sendEmailOtp}
                  disabled={loading === "sendEmail"}
                  className="px-4 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading === "sendEmail"
                    ? "Sending..."
                    : emailSent
                    ? "Resend"
                    : "Send OTP"}
                </button>
              )}

            </div>
          </div>

          {/* EMAIL OTP */}
          {!emailVerified && (
            <div>

              <label className="block text-sm font-medium mb-1">
                Email OTP
              </label>

              <div className="flex gap-2">

                <input
                  type="text"
                  name="emailOtp"
                  value={form.emailOtp}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      emailOtp: e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6),
                    })
                  }
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="Enter 6-digit OTP"
                  disabled={!emailSent}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-3 tracking-widest outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                />

                <button
                  type="button"
                  onClick={verifyEmailOtp}
                  disabled={
                    !emailSent ||
                    form.emailOtp.length !== 6 ||
                    loading === "verifyEmail"
                  }
                  className="px-5 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 disabled:bg-gray-300"
                >
                  {loading === "verifyEmail"
                    ? "..."
                    : "Verify"}
                </button>

              </div>

            </div>
          )}

          {emailVerified && (
            <div className="text-sm font-semibold text-green-600">
              ✓ Email verified
            </div>
          )}

          {/* MOBILE */}
          <div>

            <label className="block text-sm font-medium mb-1">
              Mobile Number
            </label>

            <div className="flex gap-2">

              <div className="flex items-center px-3 rounded-lg border border-gray-300 bg-gray-50 text-gray-600">
                +91
              </div>

              <input
                type="tel"
                name="mobile"
                value={form.mobile}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mobile: e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10),
                  })
                }
                disabled={mobileVerified}
                required
                placeholder="9876543210"
                className="flex-1 rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />

              {!mobileVerified && (
                <button
                  type="button"
                  onClick={sendMobileOtp}
                  disabled={loading === "sendMobile"}
                  className="px-4 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading === "sendMobile"
                    ? "Sending..."
                    : mobileSent
                    ? "Resend"
                    : "Send OTP"}
                </button>
              )}

            </div>
          </div>

          {/* MOBILE OTP */}
          {!mobileVerified && (
            <div>

              <label className="block text-sm font-medium mb-1">
                Mobile OTP
              </label>

              <div className="flex gap-2">

                <input
                  type="text"
                  name="mobileOtp"
                  value={form.mobileOtp}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      mobileOtp: e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6),
                    })
                  }
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="Enter 6-digit OTP"
                  disabled={!mobileSent}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-3 tracking-widest outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                />

                <button
                  type="button"
                  onClick={verifyMobileOtp}
                  disabled={
                    !mobileSent ||
                    form.mobileOtp.length !== 6 ||
                    loading === "verifyMobile"
                  }
                  className="px-5 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 disabled:bg-gray-300"
                >
                  {loading === "verifyMobile"
                    ? "..."
                    : "Verify"}
                </button>

              </div>

            </div>
          )}

          {mobileVerified && (
            <div className="text-sm font-semibold text-green-600">
              ✓ Mobile number verified
            </div>
          )}

          {/* VERIFICATION STATUS */}
          {!bothVerified && (
            <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-700">
              Please verify both your email and mobile
              number to continue.
            </div>
          )}

          {/* PASSWORD */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Password
            </label>

            <input
              type="password"
              name="password"
              value={form.password}
              onChange={change}
              disabled={!bothVerified}
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {/* CONFIRM PASSWORD */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Confirm Password
            </label>

            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={change}
              disabled={!bothVerified}
              required
              minLength={8}
              placeholder="Confirm password"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {/* CREATE ACCOUNT */}
          <button
            type="submit"
            disabled={
              !bothVerified ||
              loading === "register"
            }
            className="w-full rounded-lg bg-blue-600 py-3.5 font-semibold text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {loading === "register"
              ? "Creating Account..."
              : "Create Account"}
          </button>

        </form>

        {/* LOGIN */}
        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Login
          </button>
        </p>

      </div>
    </div>
  );
}