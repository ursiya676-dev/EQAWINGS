import React, { useCallback, useEffect, useState } from 'react';
import { Columns3, Loader2, Plus, Search, Table2, Target, UserCheck, X } from 'lucide-react';
import { LeadStatus } from '../../types';
import { EmptyState } from '../../components/admin/EmptyState';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DbLead {
  id: string;
  reference_code: string;
  name: string;
  email: string;
  phone: string;
  service_interest: string;
  source: string;
  status: LeadStatus;
  follow_up_date: string | null;
  notes: string | null;
  converted_customer_id: string | null;
  created_at: string;
}

const STAGES: { key: LeadStatus; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'proposal', label: 'Proposal' },
  { key: 'won', label: 'Won' },
  { key: 'lost', label: 'Lost' },
];

export const LeadsPage: React.FC = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState<DbLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('table');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceInterest, setServiceInterest] = useState('Trading & Financial Knowledge');
  const [source, setSource] = useState('Direct Referral');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');

  const canConvert = user?.role === 'super_admin' || user?.role === 'manager';

  const fetchLeads = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: fetchErr } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (fetchErr) setError(fetchErr.message);
    else {
      setLeads((data as DbLead[]) || []);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleStatusChange = async (lead: DbLead, nextStatus: LeadStatus) => {
    if (!supabase) return;
    const { error: upErr } = await supabase
      .from('leads')
      .update({ status: nextStatus })
      .eq('id', lead.id);
    if (upErr) setError(upErr.message);
    else {
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status: nextStatus } : l)));
      await supabase.from('activity_logs').insert({
        actor_id: user?.id,
        action: 'lead.status_updated',
        entity_type: 'lead',
        entity_id: lead.id,
        metadata: { name: lead.name, status: nextStatus },
      });
    }
  };

  const handleConvertToCustomer = async (lead: DbLead) => {
    if (!supabase || !canConvert || lead.converted_customer_id) return;
    const { data: customer, error: insErr } = await supabase
      .from('customers')
      .insert({
        full_name: lead.name,
        email: lead.email,
        phone: lead.phone,
        vertical: lead.service_interest,
        status: 'active',
        notes: lead.notes,
        created_by: user?.id,
      })
      .select('id')
      .single();

    if (insErr || !customer) {
      setError(insErr?.message || 'Unable to convert lead.');
      return;
    }

    await supabase
      .from('leads')
      .update({ status: 'won', converted_customer_id: customer.id })
      .eq('id', lead.id);

    await supabase.from('activity_logs').insert({
      actor_id: user?.id,
      action: 'lead.converted',
      entity_type: 'lead',
      entity_id: lead.id,
      metadata: { customer_id: customer.id, name: lead.name },
    });

    fetchLeads();
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !name.trim() || !email.trim() || !phone.trim()) return;
    const { error: insErr } = await supabase.from('leads').insert({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      service_interest: serviceInterest,
      source: source.trim() || 'Manual Entry',
      status: 'new',
      follow_up_date: followUpDate || null,
      notes: notes.trim() || null,
    });
    if (insErr) setError(insErr.message);
    else {
      setName('');
      setEmail('');
      setPhone('');
      setFollowUpDate('');
      setNotes('');
      setModalOpen(false);
      fetchLeads();
    }
  };

  const filtered = leads.filter((l) => {
    const matchesStage = stageFilter === 'all' || l.status === stageFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      l.name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.service_interest.toLowerCase().includes(q);
    return matchesStage && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads by name, Gmail, or service..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm min-h-[44px]"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'all' | LeadStatus)}
            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm min-h-[44px]"
          >
            <option value="all">All Pipeline Stages</option>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === 'table'
                  ? 'bg-navy-900 text-white dark:bg-gold-400 dark:text-navy-950'
                  : 'text-slate-500'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pipeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === 'pipeline'
                  ? 'bg-navy-900 text-white dark:bg-gold-400 dark:text-navy-950'
                  : 'text-slate-500'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Pipeline</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6" />}
          title="No leads captured yet"
          description="Inquiries submitted on your public Eqawings website flow directly into this CRM table automatically."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead Manually</span>
            </button>
          }
        />
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Lead</th>
                  <th className="px-5 py-3.5">Vertical</th>
                  <th className="px-5 py-3.5">Source</th>
                  <th className="px-5 py-3.5">Stage</th>
                  <th className="px-5 py-3.5 text-right">Conversion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{lead.name}</p>
                      <p className="text-xs text-slate-500">
                        {lead.email} &bull; {lead.phone}
                      </p>
                      {lead.notes && (
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{lead.notes}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs font-medium">{lead.service_interest}</td>
                    <td className="px-5 py-4 text-xs text-slate-500">{lead.source}</td>
                    <td className="px-5 py-4">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold capitalize"
                      >
                        {STAGES.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {lead.converted_customer_id ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                          <UserCheck className="w-3.5 h-3.5" />
                          Converted
                        </span>
                      ) : canConvert ? (
                        <button
                          type="button"
                          onClick={() => handleConvertToCustomer(lead)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Convert</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {STAGES.map((stage) => {
            const items = filtered.filter((l) => l.status === stage.key);
            return (
              <div
                key={stage.key}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {stage.label}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No leads</p>
                  ) : (
                    items.map((lead) => (
                      <div
                        key={lead.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700"
                      >
                        <p className="text-sm font-semibold">{lead.name}</p>
                        <p className="text-xs text-gold-600 dark:text-gold-400 mt-0.5">
                          {lead.service_interest}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">{lead.phone}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="animate-modal w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">Add New Lead</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Gmail *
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
                    Mobile *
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Service
                  </label>
                  <select
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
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
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Source &amp; Notes
                </label>
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Lead source (e.g., Instagram, Referral)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm mb-2"
                />
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Communication notes..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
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
                  className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
