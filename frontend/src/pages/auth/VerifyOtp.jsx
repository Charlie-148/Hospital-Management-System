import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/auth.api';
import { Activity, Mail, AlertCircle, CheckCircle2, ArrowLeft, RefreshCw, KeyRound } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/ui/Input';

export const VerifyOtp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  // Retrieve email from routing state or sessionStorage for page refresh persistence
  const initialEmail =
    location.state?.email ||
    sessionStorage.getItem('verificationEmail') ||
    '';

  const [email, setEmail] = useState(initialEmail);
  const [isEditingEmail, setIsEditingEmail] = useState(false);

  // 6 separate digit inputs for high UX
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef([]);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState(
    location.state?.registered
      ? "We've sent a 6-digit verification code to your email."
      : ''
  );
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);

  // 60-second cooldown timer
  const [cooldown, setCooldown] = useState(60);

  // If already authenticated, redirect
  useEffect(() => {
    if (isAuthenticated && user?.role) {
      if (user.role.toUpperCase() === 'PATIENT') navigate('/patient/dashboard', { replace: true });
      else if (user.role.toUpperCase() === 'ADMIN') navigate('/admin/dashboard', { replace: true });
      else if (user.role.toUpperCase() === 'DOCTOR') navigate('/doctor/dashboard', { replace: true });
      else navigate('/receptionist/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // Keep sessionStorage updated
  useEffect(() => {
    if (email) {
      sessionStorage.setItem('verificationEmail', email);
    }
  }, [email]);

  // Auto-focus first input on mount
  useEffect(() => {
    if (email && !isEditingEmail && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [email, isEditingEmail]);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (index, value) => {
    // Only accept numeric input
    const cleanVal = value.replace(/\D/g, '');
    if (!cleanVal && value !== '') return;

    const newDigits = [...digits];

    if (cleanVal.length > 1) {
      // Handle rapid input or paste in single box
      const pastedChars = cleanVal.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pastedChars[i] || '';
      }
      setDigits(newDigits);
      const nextFocus = Math.min(pastedChars.length, 5);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    newDigits[index] = cleanVal;
    setDigits(newDigits);
    setError('');

    // Advance to next box if digit entered
    if (cleanVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Move back and clear previous box
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        setDigits(newDigits);
        inputRefs.current[index - 1]?.focus();
      } else if (digits[index]) {
        const newDigits = [...digits];
        newDigits[index] = '';
        setDigits(newDigits);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').trim().replace(/\D/g, '');
    if (!pasteData) return;

    const newDigits = [...digits];
    const pasteDigits = pasteData.slice(0, 6).split('');
    pasteDigits.forEach((char, i) => {
      if (i < 6) newDigits[i] = char;
    });
    setDigits(newDigits);
    setError('');

    const targetIndex = Math.min(pasteDigits.length, 5);
    inputRefs.current[targetIndex]?.focus();
  };

  const handleVerify = async (e) => {
    e?.preventDefault();
    setError('');
    setInfoMsg('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      setIsEditingEmail(true);
      return;
    }

    const otpCode = digits.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setLoading(true);

    try {
      await authApi.verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otpCode,
      });

      // Clear stored verification session email
      sessionStorage.removeItem('verificationEmail');
      setVerifiedSuccess(true);

      // Auto redirect after 2.5 seconds
      setTimeout(() => {
        navigate('/login', {
          state: {
            email: email.trim(),
            verified: true,
          },
        });
      }, 2500);
    } catch (err) {
      const serverMsg =
        err.response?.data?.message ||
        err.userMessage ||
        'Invalid verification code. Please check and try again.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;

    if (!email.trim()) {
      setError('Please provide a valid email address.');
      setIsEditingEmail(true);
      return;
    }

    setResending(true);
    setError('');
    setInfoMsg('');

    try {
      await authApi.resendOtp({
        email: email.trim().toLowerCase(),
      });

      setInfoMsg('A new verification code has been dispatched to your email.');
      setCooldown(60);
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.userMessage ||
        'Failed to resend code. Please wait a moment.';
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md">
            <KeyRound className="w-7 h-7" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          Verify your email
        </h2>
        <p className="mt-1 text-center text-sm text-slate-600">
          Enter the 6-digit confirmation code to activate your account
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-200 rounded-xl sm:px-10">
          {!email && !isEditingEmail ? (
            /* Direct access without session */
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">No verification session found</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Please register again or enter the email associated with your account.
                </p>
              </div>
              <div className="space-y-2 pt-2">
                <Button
                  variant="primary"
                  className="w-full justify-center py-2 text-xs"
                  onClick={() => setIsEditingEmail(true)}
                >
                  Enter Email Address
                </Button>
                <Link to="/register" className="block">
                  <Button
                    variant="ghost"
                    className="w-full justify-center py-2 text-xs text-slate-600"
                  >
                    Back to Register
                  </Button>
                </Link>
              </div>
            </div>
          ) : verifiedSuccess ? (
            /* Success State */
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Email verified successfully.</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Your account is now active. Please log in to continue.
                </p>
              </div>
              <div className="pt-3">
                <Button
                  variant="primary"
                  className="w-full justify-center py-2.5"
                  onClick={() =>
                    navigate('/login', {
                      state: { email: email.trim(), verified: true },
                    })
                  }
                >
                  Go to Login
                </Button>
              </div>
            </div>
          ) : (
            /* Verification Form */
            <div className="space-y-6">
              {error && (
                <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {infoMsg && (
                <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 flex items-start text-sky-700 text-xs">
                  <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {/* Email Address Header / Field */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">We sent a 6-digit verification code to:</span>
                  <button
                    type="button"
                    onClick={() => setIsEditingEmail(!isEditingEmail)}
                    className="text-sky-600 hover:text-sky-800 font-semibold hover:underline"
                  >
                    {isEditingEmail ? 'Done' : 'Change'}
                  </button>
                </div>
                {isEditingEmail ? (
                  <div className="mt-2">
                    <Input
                      type="email"
                      required
                      placeholder="user@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                ) : (
                  <p className="font-mono font-bold text-slate-800 text-sm mt-1 truncate">
                    {email || 'No email specified'}
                  </p>
                )}
              </div>

              {/* 6 Segmented OTP Input Fields */}
              <form onSubmit={handleVerify} className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2 text-center uppercase tracking-wider">
                    6-Digit Security Code
                  </label>
                  <div className="flex justify-between gap-2 sm:gap-2.5" onPaste={handlePaste}>
                    {digits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (inputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        disabled={loading}
                        aria-label={`Digit ${idx + 1}`}
                        className={`w-11 sm:w-12 h-14 text-center text-2xl font-bold font-mono rounded-lg border transition-all ${
                          digit
                            ? 'border-sky-600 bg-sky-50/40 text-slate-900 shadow-xs'
                            : 'border-slate-300 bg-white text-slate-900'
                        } focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={loading}
                    disabled={digits.join('').length !== 6}
                    className="w-full justify-center py-2.5 text-sm"
                  >
                    Verify OTP
                  </Button>
                </div>
              </form>

              {/* Resend OTP with Cooldown Timer */}
              <div className="text-center pt-2">
                {cooldown > 0 ? (
                  <span className="text-xs text-slate-500 font-medium flex items-center justify-center">
                    <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                    Resend OTP in {cooldown} seconds
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending}
                    className="text-xs text-sky-600 hover:text-sky-800 font-semibold hover:underline inline-flex items-center"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${resending ? 'animate-spin' : ''}`} />
                    Resend OTP
                  </button>
                )}
              </div>

              {/* Navigation Back */}
              <div className="pt-4 border-t border-slate-200 text-center">
                <Link
                  to="/register"
                  className="text-xs text-slate-600 hover:text-slate-800 font-medium inline-flex items-center"
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                  Back to Registration
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Simple Clock Icon for the cooldown timer
const Clock = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

export default VerifyOtp;
