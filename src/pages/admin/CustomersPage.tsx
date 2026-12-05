import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { CustomerStatus } from '../../types';
import { EmptyState } from '../../components/admin/EmptyState';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DbCustomer {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  company: string | null;
  vertical: string;
  status: CustomerStatus;
  notes: string | null;
  created_at: string;
}

export const CustomersPage: React.FC = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<DbCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CustomerStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DbCustomer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DbCustomer | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [vertical, setVertical] = useState('Trading & Financial Knowledge');
  const [status, setStatus] = useState<CustomerStatus>('active');
  const [notes, setNotes] = useState('');

  const canManage = user?.role === 'super_admin' || user?.role === 'manager';

  const fetchCustomers = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: fetchErr } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchErr) setError(fetchErr.message);
    else {
      setCustomers((data as DbCustomer[]) || []);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setCompany('');
    setVertical('Trading & Financial Knowledge');
    setStatus('active');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: DbCustomer) => {
    setEditing(c);
    setFullName(c.full_name);
    setEmail(c.email);
    setPhone(c.phone);
    setCompany(c.company || '');
    setVertical(c.vertical);
    setStatus(c.status);
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !fullName.trim() || !email.trim() || !phone.trim()) return;
    setSaving(true);
    setError(null);

    const payload = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      company: company.trim() || null,
      vertical,
      status,
      notes: notes.trim() || null,
    };

    if (editing) {
      const { error: upErr } = await supabase
        .from('customers')
        .update(payload)
        .eq('id', editing.id);
      if (upErr) setError(upErr.message);
      else {
        await supabase.from('activity_logs').insert({
          actor_id: user?.id,
          action: 'customer.updated',
          entity_type: 'customer',
          entity_id: editing.id,
          metadata: { name: payload.full_name },
        });
        setModalOpen(false);
        fetchCustomers();
      }
    } else {
      const { data: inserted, error: insErr } = await supabase
        .from('customers')
        .insert({ ...payload, created_by: user?.id })
        .select('id')
        .single();
      if (insErr) setError(insErr.message);
      else {
        await supabase.from('activity_logs').insert({
          actor_id: user?.id,
          action: 'customer.created',
          entity_type: 'customer',
          entity_id: inserted?.id,
          metadata: { name: payload.full_name },
        });
        setModalOpen(false);
        fetchCustomers();
      }
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('customers').delete().eq('id', deleteTarget.id);
    if (delErr) setError(delErr.message);
    else {
      await supabase.from('activity_logs').insert({
        actor_id: user?.id,
        action: 'customer.deleted',
        entity_type: 'customer',
        entity_id: deleteTarget.id,
        metadata: { name: deleteTarget.full_name },
      });
      fetchCustomers();
    }
    setDeleteTarget(null);
  };

  const filtered = customers.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.full_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.vertical.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, email, phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 min-h-[44px]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CustomerStatus)}
            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm min-h-[44px]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="vip">VIP</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No customers found"
          description="Add your first customer manually or convert an incoming lead from Leads & CRM."
          action={
            canManage ? (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Customer</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">Vertical</th>
                  <th className="px-5 py-3.5">Status</th>
                  {canManage && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{c.full_name}</p>
                      <p className="text-xs text-slate-500">{c.company || 'Individual'}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                      <p>{c.email}</p>
                      <p className="text-slate-400">{c.phone}</p>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium">{c.vertical}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          c.status === 'vip'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : c.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-5 py-4 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          aria-label={`Edit ${c.full_name}`}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.full_name}`}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="animate-modal w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editing ? 'Edit Customer' : 'Add Customer'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Vertical
                  </label>
                  <select
                    value={vertical}
                    onChange={(e) => setVertical(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option>Trading &amp; Financial Knowledge</option>
                    <option>Social Media Agency</option>
                    <option>Education</option>
                    <option>Books</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="vip">VIP</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  {saving ? 'Saving...' : editing ? 'Update Customer' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer?"
        description={`Remove ${deleteTarget?.full_name || 'this customer'} permanently from Supabase?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
