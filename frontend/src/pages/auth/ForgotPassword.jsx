import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../../api/auth.api';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Mail,
  Lock,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/ui/Input';

export const ForgotPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = Request OTP, 2 = Enter OTP & New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // STEP 1: Request Password Reset OTP
  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setSuccess('');

    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await authApi.forgotPassword({ email: targetEmail });
      setSuccess(
        response.message ||
          `A 6-digit password reset code has been sent to ${targetEmail}.`
      );
      setStep(2);
      setCooldown(60);
    } catch (err) {
      setError(
        err.userMessage ||
          err.response?.data?.message ||
          'Unable to send reset code. Please verify your email address.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP handler
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setError('');
    setSuccess('');
    setResending(true);

    try {
      const response = await authApi.forgotPassword({
        email: email.trim().toLowerCase(),
      });
      setSuccess(
        response.message || 'A new verification code has been sent to your email.'
      );
      setCooldown(60);
    } catch (err) {
      setError(
        err.userMessage ||
          err.response?.data?.message ||
          'Failed to resend code. Please try again.'
      );
    } finally {
      setResending(false);
    }
  };

  // STEP 2: Verify OTP and Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    // Password strength check: lowercase, uppercase, number, special char
    const strongPasswordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=])[A-Za-z\d@$!%*?&#^()_\-+=]{8,}$/;
    if (!strongPasswordRegex.test(newPassword)) {
      setError(
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await authApi.resetPassword({
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
        newPassword,
      });

      setSuccess(
        response.message ||
          'Password reset successfully! Redirecting to login...'
      );

      setTimeout(() => {
        navigate('/login', {
          state: {
            email: email.trim().toLowerCase(),
            verified: true,
          },
        });
      }, 2000);
    } catch (err) {
      setError(
        err.userMessage ||
          err.response?.data?.message ||
          'Failed to reset password. Please verify the code and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md">
            <KeyRound className="w-6 h-6" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Reset Your Password
        </h2>
        <p className="mt-1 text-center text-sm text-slate-600">
          {step === 1
            ? 'Enter your registered email to receive a 6-digit reset code'
            : 'Enter the code sent to your email along with your new password'}
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-xl sm:px-10">
          {/* SUCCESS MESSAGE */}
          {success && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start text-emerald-700 text-xs gap-2">
              <CheckCircle2 className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start text-rose-700 text-xs gap-2">
              <AlertCircle className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 ? (
            /* STEP 1 FORM: REQUEST RESET OTP */
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <Input
                  label="Registered Email Address"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@hospital.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  className="w-full justify-center py-2.5 font-medium"
                >
                  Send Verification Code
                </Button>
              </div>
            </form>
          ) : (
            /* STEP 2 FORM: ENTER OTP & NEW PASSWORD */
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg text-xs text-sky-800 flex items-center justify-between">
                <span>
                  Code sent to: <strong>{email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError('');
                    setSuccess('');
                  }}
                  className="text-sky-700 hover:underline font-semibold"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  6-Digit Verification Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="w-full rounded-md border text-center font-mono tracking-widest text-lg py-2 border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-md border text-sm px-3 py-2 border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Minimum 8 characters with uppercase, lowercase, number and symbol.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Confirm New Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-md border text-sm px-3 py-2 border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  className="w-full justify-center py-2.5 font-medium"
                >
                  Reset Password
                </Button>
              </div>

              {/* Resend Link with Cooldown */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  disabled={cooldown > 0 || resending}
                  onClick={handleResendOtp}
                  className="text-xs text-sky-600 hover:text-sky-800 disabled:text-slate-400 font-medium inline-flex items-center gap-1 hover:underline"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`}
                  />
                  {cooldown > 0
                    ? `Resend code in ${cooldown}s`
                    : 'Resend verification code'}
                </button>
              </div>
            </form>
          )}

          {/* BACK TO LOGIN */}
          <div className="mt-6 pt-5 border-t border-slate-200 text-center">
            <Link
              to="/login"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;

