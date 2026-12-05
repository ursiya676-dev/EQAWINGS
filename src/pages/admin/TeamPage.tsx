import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Shield, UserCog, UserPlus, X } from 'lucide-react';
import { AppRole } from '../../types';
import { EmptyState } from '../../components/admin/EmptyState';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DbEmployee {
  id: string;
  profile_id: string | null;
  employee_code: string;
  full_name: string;
  email: string;
  department: string;
  designation: string;
  status: 'active' | 'on_leave' | 'inactive';
}

export const TeamPage: React.FC = () => {
  const { session } = useAuth();
  const [employees, setEmployees] = useState<DbEmployee[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, AppRole>>({});
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [designation, setDesignation] = useState('Associate');
  const [role, setRole] = useState<AppRole>('employee');

  const fetchTeam = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: empRows }, { data: roleRows }] = await Promise.all([
      supabase.from('employees').select('*').order('created_at', { ascending: false }),
      supabase.from('user_roles').select('user_id, role'),
    ]);
    setEmployees((empRows as DbEmployee[]) || []);
    const map: Record<string, AppRole> = {};
    (roleRows || []).forEach((r) => {
      map[r.user_id] = r.role as AppRole;
    });
    setRolesByUser(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.access_token || !email.trim() || !fullName.trim()) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      const resp = await fetch('/api/invite-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          email: email.trim(),
          full_name: fullName.trim(),
          department,
          designation,
          role,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError(json.error || 'Invite failed. Check Cloudflare environment variables.');
      } else {
        setFeedback(`Invitation sent to ${email.trim()} (${role}).`);
        setFullName('');
        setEmail('');
        setInviteOpen(false);
        fetchTeam();
      }
    } catch (err) {
      setError('Server function unreachable. Ensure the app is deployed on Cloudflare Pages with SUPABASE_SERVICE_ROLE_KEY set.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (profileId: string, nextRole: AppRole) => {
    if (!supabase) return;
    const { error: upErr } = await supabase
      .from('user_roles')
      .upsert({ user_id: profileId, role: nextRole }, { onConflict: 'user_id' });
    if (upErr) setError(upErr.message);
    else fetchTeam();
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">Team &amp; Role-Based Access Control</h2>
          <p className="text-xs text-slate-500">
            Super Admin only &bull; Invites run securely via Cloudflare Pages Function
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold min-h-[44px]"
        >
          <UserPlus className="w-4 h-4" />
          <span>Invite Team Member</span>
        </button>
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        </div>
      ) : employees.length === 0 ? (
        <EmptyState
          icon={<UserCog className="w-6 h-6" />}
          title="No team members added yet"
          description="Invite Managers or Employees securely via email. They will receive a Supabase invite link to set their password."
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold">{emp.full_name}</p>
                      <p className="text-xs text-slate-500">{emp.email}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-medium">{emp.designation}</p>
                      <p className="text-slate-400">{emp.department}</p>
                    </td>
                    <td className="px-5 py-4">
                      {emp.profile_id ? (
                        <select
                          value={rolesByUser[emp.profile_id] || 'employee'}
                          onChange={(e) =>
                            handleRoleChange(emp.profile_id!, e.target.value as AppRole)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="manager">Manager</option>
                          <option value="employee">Employee</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Shield className="w-3.5 h-3.5" /> Pending Invite
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold capitalize">
                        {emp.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInviteOpen(false);
          }}
        >
          <div className="animate-modal w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">Invite Team Member</h3>
              <button type="button" onClick={() => setInviteOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Work Gmail / Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as AppRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  {submitting ? 'Sending Invite...' : 'Send Secure Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
