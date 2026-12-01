import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/auth.api';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/ui/Input';

export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(
    location.state?.registered
      ? 'Registration successful! Please sign in with your email and password.'
      : location.state?.verified
      ? 'Email verified successfully! Please sign in with your password.'
      : ''
  );
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (isAuthenticated && user?.role) {
      redirectByRole(user.role);
    }
  }, [isAuthenticated, user]);

  const redirectByRole = (role) => {
    const from = location.state?.from?.pathname;
    if (
      from &&
      from !== '/login' &&
      from !== '/unauthorized' &&
      from !== '/register' &&
      from !== '/verify-otp'
    ) {
      navigate(from, { replace: true });
      return;
    }

    switch (role?.toUpperCase()) {
      case 'ADMIN':
        navigate('/admin/dashboard', { replace: true });
        break;
      case 'DOCTOR':
        navigate('/doctor/dashboard', { replace: true });
        break;
      case 'PATIENT':
        navigate('/patient/dashboard', { replace: true });
        break;
      case 'RECEPTIONIST':
        navigate('/receptionist/dashboard', { replace: true });
        break;
      case 'NURSE':
      case 'PHARMACIST':
      case 'LAB_TECHNICIAN':
      case 'STAFF':
        navigate('/staff/dashboard', { replace: true });
        break;
      default:
        navigate('/admin/dashboard', { replace: true });
        break;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);

    try {
      const loggedInUser = await login(email.trim(), password);
      redirectByRole(loggedInUser.role);
    } catch (err) {
      setError(
        err.userMessage ||
          err.response?.data?.message ||
          'Invalid email or password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const isUnverifiedError =
    error.toLowerCase().includes('verify your email') ||
    error.toLowerCase().includes('not been verified') ||
    error.toLowerCase().includes('unverified');

  return (
    <div className="min-h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-12">
      {/* Left Visual & Clinical Info Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-12 xl:p-16 bg-slate-900 text-white overflow-hidden">
          <img
            src="/images/hero-medical-centre.jpg"
            alt="MediFlow Medical Centre"
            className="absolute inset-0 w-full h-full object-cover object-top opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/75 to-sky-950/60" />

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-400 text-white flex items-center justify-center shadow-lg">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg tracking-tight">
                MediFlow <span className="text-sky-300">Medical</span>
              </span>
            </Link>
          </div>

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-sky-200 border border-white/15">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Unified Healthcare Portal</span>
            </div>
            <h2 className="text-2xl font-extrabold leading-snug">
              Connected Care for Patients, Specialists & Care Teams.
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Access your appointments, electronic medical records, digital prescriptions, billing
              statements, and 24/7 AI clinical triage in one secure workspace.
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs text-emerald-300 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Protected with JWT & Role-Isolated Access</span>
            </div>
          </div>
        </div>

        {/* Right Sign In Form */}
        <div className="lg:col-span-6 p-6 sm:p-12 xl:p-20 flex flex-col justify-center bg-[#F8FAFC]">
          <div className="w-full max-w-lg mx-auto bg-white rounded-[28px] border border-slate-200/80 shadow-xl shadow-slate-900/5 p-6 sm:p-10">
          <div className="flex items-center justify-between mb-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Medical Centre Home
            </Link>
            <Link
              to="/careers"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 hover:underline"
            >
              Hospital Careers →
            </Link>
          </div>

          <div className="mb-7">
            <div className="lg:hidden flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-base text-slate-900">MediFlow Medical</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in to access your Admin, Doctor, Patient, or Receptionist portal.
            </p>
          </div>

          {success && (
            <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start text-emerald-700 text-xs">
              <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <div className="flex items-start">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>

              {isUnverifiedError && (
                <div className="mt-3 pt-3 border-t border-rose-200/80 flex items-center justify-between gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="text-xs py-1 rounded-full"
                    onClick={() =>
                      navigate('/verify-otp', { state: { email: email.trim() } })
                    }
                  >
                    Verify Account
                  </Button>
                  <button
                    type="button"
                    className="text-xs text-rose-800 font-semibold hover:underline"
                    onClick={async () => {
                      try {
                        await authApi.resendOtp({ email: email.trim() });
                        navigate('/verify-otp', {
                          state: { email: email.trim(), registered: true },
                        });
                      } catch {
                        navigate('/verify-otp', {
                          state: { email: email.trim() },
                        });
                      }
                    }}
                  >
                    Resend OTP
                  </button>
                </div>
              )}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <Input
                label="Email Address"
                type="email"
                required
                autoComplete="email"
                placeholder="name@hospital.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Password <span className="text-rose-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-xl border text-sm pl-3.5 pr-10 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 border-slate-300 bg-white text-slate-900 focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full justify-center py-3 rounded-full font-bold shadow-lg shadow-sky-600/20"
              >
                Sign In to Portal
              </Button>
            </div>
          </form>

          <div className="mt-7 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              New patient?{' '}
              <Link
                to="/register"
                className="font-bold text-sky-600 hover:text-sky-800 hover:underline"
              >
                Create Patient Account
              </Link>
            </span>
            <span>
              Joining our staff?{' '}
              <Link
                to="/careers"
                className="font-bold text-teal-600 hover:text-teal-800 hover:underline"
              >
                Apply Here
              </Link>
            </span>
          </div>
          </div>
        </div>
    </div>
  );
};

export default Login;
