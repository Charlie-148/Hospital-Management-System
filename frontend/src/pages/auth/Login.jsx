import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/auth.api';
import { Activity, Lock, Mail, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/ui/Input';

export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(
    location.state?.registered
      ? 'Registration successful! Please check your email for the verification code.'
      : location.state?.verified
      ? 'Email verified successfully! Please sign in with your password.'
      : ''
  );
  const [loading, setLoading] = useState(false);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated && user?.role) {
      redirectByRole(user.role);
    }
  }, [isAuthenticated, user]);

  const redirectByRole = (role) => {
    const from = location.state?.from?.pathname;
    if (from && from !== '/login' && from !== '/unauthorized' && from !== '/register' && from !== '/verify-otp') {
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
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md">
            <Activity className="w-7 h-7" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          MediFlow Hospital System
        </h2>
        <p className="mt-1 text-center text-sm text-slate-600">
          Sign in to access your dashboard & health portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-200 rounded-xl sm:px-10">
          {success && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start text-emerald-700 text-xs">
              <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <div className="flex items-start">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>

              {isUnverifiedError && (
                <div className="mt-3 pt-3 border-t border-rose-200/80 flex items-center justify-between gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="text-xs py-1"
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
              <Input
                label="Password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full justify-center py-2.5"
              >
                Sign In
              </Button>
            </div>
          </form>

          {/* Register Call to Action */}
          <div className="mt-6 pt-6 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-600">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-sky-600 hover:text-sky-800 hover:underline">
                Register as a Patient
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
