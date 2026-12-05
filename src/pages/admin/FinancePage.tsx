import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  FileText,
  Loader2,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { TransactionType } from '../../types';
import { StatCard } from '../../components/admin/StatCard';
import { EmptyState } from '../../components/admin/EmptyState';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DbTransaction {
  id: string;
  type: TransactionType;
  category: string;
  amount: number;
  description: string;
  transaction_date: string;
  payment_method: string | null;
}

interface DbInvoice {
  id: string;
  invoice_number: string;
  customer_id: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  due_date: string;
}

function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export const FinancePage: React.FC = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<DbTransaction[]>([]);
  const [invoices, setInvoices] = useState<DbInvoice[]>([]);
  const [customers, setCustomers] = useState<{ id: string; full_name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'transactions' | 'invoices' | 'pnl'>('transactions');
  const [txnModalOpen, setTxnModalOpen] = useState(false);
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DbTransaction | null>(null);

  const [type, setType] = useState<TransactionType>('income');
  const [category, setCategory] = useState('Trading & Financial Knowledge');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI / Bank Transfer');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [invCustomerId, setInvCustomerId] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invDueDate, setInvDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  const isSuperAdmin = user?.role === 'super_admin';

  const fetchFinance = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [txnRes, invRes, custRes] = await Promise.all([
      supabase.from('transactions').select('*').order('transaction_date', { ascending: false }),
      supabase.from('invoices').select('*').order('created_at', { ascending: false }),
      supabase.from('customers').select('id, full_name').order('full_name', { ascending: true }),
    ]);

    if (txnRes.error) setError(txnRes.error.message);
    else {
      setTransactions((txnRes.data as DbTransaction[]) || []);
      setInvoices((invRes.data as DbInvoice[]) || []);
      setCustomers((custRes.data as { id: string; full_name: string }[]) || []);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchFinance();
  }, [fetchFinance]);

  const totals = useMemo(() => {
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + Number(t.amount), 0);
    const expense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + Number(t.amount), 0);
    return { income, expense, net: income - expense };
  }, [transactions]);

  const chartData = useMemo(() => {
    if (transactions.length === 0) return [];
    const byMonth: Record<string, { month: string; income: number; expense: number }> = {};
    transactions.forEach((t) => {
      const m = t.transaction_date.slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { month: m, income: 0, expense: 0 };
      if (t.type === 'income') byMonth[m].income += Number(t.amount);
      else byMonth[m].expense += Number(t.amount);
    });
    return Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month));
  }, [transactions]);

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!supabase || Number.isNaN(numeric) || numeric <= 0 || !description.trim()) return;

    const { error: insErr } = await supabase.from('transactions').insert({
      type,
      category,
      amount: numeric,
      description: description.trim(),
      transaction_date: date,
      payment_method: paymentMethod,
      created_by: user?.id,
    });
    if (insErr) setError(insErr.message);
    else {
      setAmount('');
      setDescription('');
      setTxnModalOpen(false);
      fetchFinance();
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(invAmount);
    if (!supabase || !invCustomerId || Number.isNaN(numeric) || numeric <= 0) return;

    const invNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error: insErr } = await supabase.from('invoices').insert({
      invoice_number: invNumber,
      customer_id: invCustomerId,
      amount: numeric,
      status: 'sent',
      due_date: invDueDate,
      created_by: user?.id,
    });
    if (insErr) setError(insErr.message);
    else {
      setInvAmount('');
      setInvModalOpen(false);
      fetchFinance();
    }
  };

  const handleInvoiceStatus = async (inv: DbInvoice, nextStatus: DbInvoice['status']) => {
    if (!supabase) return;
    await supabase
      .from('invoices')
      .update({
        status: nextStatus,
        paid_at: nextStatus === 'paid' ? new Date().toISOString() : null,
      })
      .eq('id', inv.id);
    fetchFinance();
  };

  const handleDeleteTxn = async () => {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase
      .from('transactions')
      .delete()
      .eq('id', deleteTarget.id);
    if (delErr) setError(delErr.message);
    else fetchFinance();
    setDeleteTarget(null);
  };

  const exportCsv = () => {
    if (transactions.length === 0) return;
    const header = 'Date,Type,Category,Description,Payment Method,Amount (INR)\n';
    const rows = transactions
      .map(
        (t) =>
          `${t.transaction_date},${t.type},"${t.category}","${t.description.replace(/"/g, '""')}","${
            t.payment_method || ''
          }",${t.amount}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eqawings-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const customerNameById = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c.full_name])),
    [customers]
  );

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Recorded Income"
          value={formatINR(totals.income)}
          helper="Strictly real recorded income"
          icon={<TrendingUp className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label="Recorded Expenses"
          value={formatINR(totals.expense)}
          helper="Strictly real recorded expenses"
          icon={<TrendingDown className="w-5 h-5" />}
          accent="rose"
        />
        <StatCard
          label="Net Profit / Loss"
          value={formatINR(totals.net)}
          helper="Income minus expenses"
          icon={<Wallet className="w-5 h-5" />}
          accent="gold"
        />
        <StatCard
          label="Invoices"
          value={String(invoices.length)}
          helper={`${invoices.filter((i) => i.status === 'paid').length} paid`}
          icon={<FileText className="w-5 h-5" />}
          accent="blue"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
          {(
            [
              ['transactions', 'Transactions'],
              ['invoices', 'Invoices'],
              ['pnl', 'Profit & Loss'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold min-h-[38px] ${
                tab === key
                  ? 'bg-navy-900 text-white dark:bg-gold-400 dark:text-navy-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setInvModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold min-h-[44px]"
          >
            <FileText className="w-4 h-4" />
            <span>New Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => setTxnModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Record Transaction</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        </div>
      ) : tab === 'transactions' ? (
        transactions.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-6 h-6" />}
            title="No financial records yet"
            description="Eqawings never generates fake revenue or expenses. Record your first actual transaction to start tracking."
            action={
              <button
                type="button"
                onClick={() => setTxnModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Record First Entry</span>
              </button>
            }
          />
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5 text-right">Amount</th>
                    {isSuperAdmin && <th className="px-5 py-3.5 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-4 text-xs text-slate-500">{t.transaction_date}</td>
                      <td className="px-5 py-4 font-medium">{t.description}</td>
                      <td className="px-5 py-4 text-xs text-slate-500">{t.category}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            t.type === 'income'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {t.type}
                        </span>
                      </td>
                      <td
                        className={`px-5 py-4 text-right font-semibold ${
                          t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {t.type === 'income' ? '+' : '-'}
                        {formatINR(Number(t.amount))}
                      </td>
                      {isSuperAdmin && (
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(t)}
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
        )
      ) : tab === 'invoices' ? (
        invoices.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No invoices issued yet"
            description="Create an invoice linked to an Eqawings customer to track payment status."
          />
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3.5">Invoice #</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Due Date</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-5 py-4 font-mono text-xs font-semibold">
                        {inv.invoice_number}
                      </td>
                      <td className="px-5 py-4 font-medium">
                        {customerNameById[inv.customer_id] || 'Customer'}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">{inv.due_date}</td>
                      <td className="px-5 py-4">
                        <select
                          value={inv.status}
                          onChange={(e) =>
                            handleInvoiceStatus(inv, e.target.value as DbInvoice['status'])
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold capitalize"
                        >
                          <option value="draft">Draft</option>
                          <option value="sent">Sent</option>
                          <option value="paid">Paid</option>
                          <option value="overdue">Overdue</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold">
                        {formatINR(Number(inv.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
          <h3 className="text-base font-bold mb-1">Profit &amp; Loss Summary</h3>
          <p className="text-xs text-slate-500 mb-5">
            Live chart compiled strictly from recorded database transactions
          </p>
          {chartData.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="w-6 h-6" />}
              title="No transactions recorded yet"
              description="Record real income or expense entries to render your monthly Profit & Loss chart."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="income" name="Income (₹)" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expense (₹)" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Record Transaction Modal */}
      {txnModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTxnModalOpen(false);
          }}
        >
          <div className="animate-modal w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">Record Real Transaction</h3>
              <button type="button" onClick={() => setTxnModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleAddTransaction} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as TransactionType)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option>Trading &amp; Financial Knowledge</option>
                    <option>Social Media Agency</option>
                    <option>Education</option>
                    <option>Books</option>
                    <option>Operations</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Payment Method
                </label>
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTxnModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {invModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInvModalOpen(false);
          }}
        >
          <div className="animate-modal w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">Issue Invoice</h3>
              <button type="button" onClick={() => setInvModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Customer *
                </label>
                <select
                  required
                  value={invCustomerId}
                  onChange={(e) => setInvCustomerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="">Select a customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInvModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  Create Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction?"
        description="Permanently delete this financial record? This action is audited."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTxn}
      />
    </div>
  );
};
