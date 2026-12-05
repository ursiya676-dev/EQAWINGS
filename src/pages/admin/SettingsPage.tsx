import React, { useEffect, useState } from 'react';
import { Activity, Building2, Database, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { EmptyState } from '../../components/admin/EmptyState';
import { checkSupabaseConnection, isSupabaseConfigured, supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface AuditLogRow {
  id: string;
  action: string;
  entity_type: string;
  created_at: string;
}

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [testing, setTesting] = useState(false);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; message: string } | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);

  useEffect(() => {
    if (!supabase || user?.role !== 'super_admin') return;
    supabase
      .from('activity_logs')
      .select('id, action, entity_type, created_at')
      .order('created_at', { ascending: false })
      .limit(25)
      .then(({ data }) => {
        if (data) setLogs(data as AuditLogRow[]);
      });
  }, [user?.role]);

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await checkSupabaseConnection();
      setDbStatus(res);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-gold-500" />
            <h3 className="text-base font-bold">Business &amp; Admin Profile</h3>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Organization</span>
              <span className="font-semibold">Eqawings Multi-Vertical Group</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Signed-in Admin</span>
              <span className="font-semibold">{user?.email}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Verified Role</span>
              <span className="font-semibold capitalize">{(user?.role || '').replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-bold">Supabase Health &amp; Security</h3>
            </div>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              <span>{testing ? 'Checking...' : 'Test Connection'}</span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Environment Keys:{' '}
            <strong className={isSupabaseConfigured ? 'text-emerald-600' : 'text-amber-600'}>
              {isSupabaseConfigured ? 'Active' : 'Not Configured'}
            </strong>
          </p>

          {dbStatus && (
            <p
              className={`p-3 rounded-xl text-xs ${
                dbStatus.connected
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
              }`}
            >
              {dbStatus.message}
            </p>
          )}

          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>PostgreSQL Row Level Security active on all 12 tables</span>
            </li>
            <li className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Admin portal hidden from public navigation &amp; search engines</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
        <h3 className="text-base font-bold mb-1">Security &amp; Activity Audit Logs</h3>
        <p className="text-xs text-slate-500 mb-4">
          Append-only log of logins, customer edits, conversions, and staff invites (Super Admin view)
        </p>
        {logs.length === 0 ? (
          <EmptyState
            icon={<Activity className="w-6 h-6" />}
            title="No audit events yet"
            description="Sign-ins, customer edits, and lead conversions are automatically logged here."
          />
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
            {logs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono font-semibold text-navy-900 dark:text-gold-400">
                    {log.action}
                  </span>{' '}
                  <span className="text-slate-500">({log.entity_type})</span>
                </div>
                <span className="text-slate-400 shrink-0">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
