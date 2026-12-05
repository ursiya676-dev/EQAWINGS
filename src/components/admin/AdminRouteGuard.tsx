import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminRouteGuard: React.FC = () => {
  const { session, user, loading, accessError, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 text-white flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 animate-spin text-gold-400" />
        <p className="text-sm text-slate-300 font-medium">Verifying admin session &amp; permissions...</p>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-navy-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white text-slate-900 p-6 sm:p-8 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-navy-900">Access Restricted</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {accessError || 'Your account is not authorized to access the Eqawings Admin Console.'}
          </p>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors"
          >
            Sign Out &amp; Return to Login
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
};
