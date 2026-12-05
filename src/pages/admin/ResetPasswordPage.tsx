import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, Loader2, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';

export const ResetPasswordPage: React.FC = () => {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updatePassword(password);
      if (res.error) setError(res.error);
      else setDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl w-full mx-auto">
        <Link to="/">
          <BrandLogo subtitle="Business Console" />
        </Link>
      </div>

      <div className="w-full max-w-md mx-auto my-8">
        <div className="rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-6 sm:p-8">
          {done ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="font-display text-xl font-bold text-navy-900">Password Updated</h1>
              <p className="text-sm text-slate-600">
                Your administrator password has been updated securely.
              </p>
              <button
                type="button"
                onClick={() => navigate('/admin/dashboard', { replace: true })}
                className="w-full px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold"
              >
                Continue to Dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-navy-900">Set New Password</h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Choose a strong password (minimum 8 characters) for your Eqawings admin account.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm min-h-[46px]"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
                ) : (
                  <KeyRound className="w-4 h-4 text-gold-400" />
                )}
                <span>{submitting ? 'Updating...' : 'Save New Password'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">Eqawings Security Recovery</p>
    </div>
  );
};
