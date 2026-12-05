import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';

export const AdminLoginPage: React.FC = () => {
  const { user, loading, isConfigured, signIn, requestPasswordReset } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/admin/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!loading && user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid admin email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (resetMode) {
        const res = await requestPasswordReset(email);
        if (res.error) setError(res.error);
        else setMessage('If an authorized account exists for this email, a password reset link has been sent.');
        return;
      }

      if (password.length < 6) {
        setError('Please enter your password (at least 6 characters).');
        return;
      }

      const res = await signIn(email, password);
      if (res.error) {
        setError(res.error);
      } else {
        navigate(from, { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandLogo subtitle="Business Console" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Public Site</span>
        </Link>
      </div>

      <div className="w-full max-w-md mx-auto my-8">
        <div className="rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 sm:px-8 pt-7 pb-5 border-b border-slate-100">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-navy-900 text-gold-300 text-[11px] font-semibold mb-3">
              <Lock className="w-3 h-3" />
              <span>Authorized Personnel Only</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-navy-900">
              {resetMode ? 'Reset Admin Password' : 'Eqawings Admin Sign In'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              {resetMode
                ? 'Enter your invited work email to receive a secure Supabase recovery link.'
                : 'Sign in with your Supabase-verified Eqawings administrator account.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4" noValidate>
            {!isConfigured && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                <strong>Supabase Not Configured Yet:</strong> Follow{' '}
                <code>PHASE3_SUPABASE_SETUP.md</code> to add <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> in Netlify / <code>.env</code>.
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{message}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@eqawings.com"
                autoComplete="email"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 min-h-[44px]"
              />
            </div>

            {!resetMode && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setError(null);
                      setMessage(null);
                    }}
                    className="text-xs font-semibold text-gold-600 hover:text-gold-500"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-slate-300 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors min-h-[46px]"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
              ) : (
                <KeyRound className="w-4 h-4 text-gold-400" />
              )}
              <span>
                {submitting
                  ? 'Please wait...'
                  : resetMode
                  ? 'Send Recovery Link'
                  : 'Sign In to Console'}
              </span>
            </button>

            {resetMode ? (
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setError(null);
                  setMessage(null);
                }}
                className="w-full text-center text-xs font-semibold text-slate-600 hover:text-navy-900 py-1"
              >
                Return to Sign In
              </button>
            ) : (
              <p className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 text-center leading-relaxed">
                Public registration is disabled. New staff accounts are provisioned exclusively by
                a Super Admin.
              </p>
            )}
          </form>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">
        Eqawings Business Management Platform &bull; Protected by Supabase Auth &amp; PostgreSQL RLS
      </p>
    </div>
  );
};
