import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { AppRole } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface RoleGuardProps {
  allowedRoles: AppRole[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center max-w-lg mx-auto my-10">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Insufficient Role Permissions
        </h3>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Your current role (<strong className="capitalize">{user?.role.replace('_', ' ')}</strong>)
          does not have permission to access this module. Contact a Super Admin if you need access.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
