import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { GraduationCap, Lock, User, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { loginSchema } from '../validations/schemas';
import { getErrorMessage } from '../services/api';

export function LoginPage() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  if (!loading && user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/trainer'} replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const authenticated = await login(values);
      toast.success(`Welcome back, ${authenticated.displayName}.`, 'Login Successful');
      navigate(authenticated.role === 'ADMIN' ? '/admin' : '/trainer', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Invalid username or password.'));
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white shadow-lg ring-1 ring-white/20">
            <GraduationCap className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">PRAGATI</h1>
          <p className="mt-1.5 text-sm font-medium text-navy-200">
            Placement Training Attendance Management System
          </p>
        </div>

        <div className="rounded-2xl bg-white p-7 shadow-2xl sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-navy-900">Sign in to your account</h2>
            <p className="mt-1 text-xs text-slate-500">
              Authorized college faculty and placement trainers only.
            </p>
          </div>

          {serverError && (
            <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="username" className="label-text">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username"
                  className="input-field pl-9"
                  {...register('username')}
                />
              </div>
              {errors.username && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="label-text">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="input-field pl-9 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary mt-2 w-full py-2.5 text-sm"
            >
              {isSubmitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div className="mt-6 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-navy-700" />
            <span>Role access is assigned automatically upon login. No public signup.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
