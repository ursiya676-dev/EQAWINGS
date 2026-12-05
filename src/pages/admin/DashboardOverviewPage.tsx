import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Activity,
  ArrowRight,
  BarChart3,
  CheckSquare,
  FolderKanban,
  Loader2,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { EmptyState } from '../../components/admin/EmptyState';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface OverviewMetrics {
  customers: number;
  leads: number;
  activeProjects: number;
  pendingTasks: number;
  revenue: number;
  expenses: number;
  monthlyChart: { month: string; income: number; expense: number }[];
  recentLeads: { id: string; name: string; service_interest: string; email: string; phone: string; reference_code: string }[];
}

function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const DashboardOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<OverviewMetrics>({
    customers: 0,
    leads: 0,
    activeProjects: 0,
    pendingTasks: 0,
    revenue: 0,
    expenses: 0,
    monthlyChart: [],
    recentLeads: [],
  });

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    const canViewFinance = user?.role === 'super_admin' || user?.role === 'manager';

    (async () => {
      const [custRes, leadsRes, projRes, taskRes, recentLeadsRes, txnRes] = await Promise.all([
        supabase.from('customers').select('id', { count: 'exact', head: true }),
        supabase.from('leads').select('id', { count: 'exact', head: true }),
        supabase
          .from('projects')
          .select('id', { count: 'exact', head: true })
          .in('status', ['planning', 'in_progress', 'review']),
        supabase
          .from('tasks')
          .select('id', { count: 'exact', head: true })
          .neq('status', 'done'),
        supabase
          .from('leads')
          .select('id, name, service_interest, email, phone, reference_code')
          .order('created_at', { ascending: false })
          .limit(5),
        canViewFinance
          ? supabase.from('transactions').select('type, amount, transaction_date')
          : Promise.resolve({ data: [] as { type: string; amount: number; transaction_date: string }[] }),
      ]);

      if (!active) return;

      let revenue = 0;
      let expenses = 0;
      const byMonth: Record<string, { month: string; income: number; expense: number }> = {};

      (txnRes.data || []).forEach((t) => {
        const amt = Number(t.amount) || 0;
        const m = String(t.transaction_date || '').slice(0, 7);
        if (m && !byMonth[m]) byMonth[m] = { month: m, income: 0, expense: 0 };
        if (t.type === 'income') {
          revenue += amt;
          if (m) byMonth[m].income += amt;
        } else if (t.type === 'expense') {
          expenses += amt;
          if (m) byMonth[m].expense += amt;
        }
      });

      setMetrics({
        customers: custRes.count || 0,
        leads: leadsRes.count || 0,
        activeProjects: projRes.count || 0,
        pendingTasks: taskRes.count || 0,
        revenue,
        expenses,
        monthlyChart: Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)),
        recentLeads: (recentLeadsRes.data || []) as OverviewMetrics['recentLeads'],
      });
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [user?.role]);

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-navy-900 text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/10">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold uppercase tracking-wider">
            Live Production Console &bull; Real Data Only
          </span>
          <h2 className="mt-2 text-lg sm:text-xl font-bold">
            Welcome back, {user?.fullName || 'Eqawings Admin'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl">
            Every KPI and chart below is computed live from your Eqawings PostgreSQL database.
          </p>
        </div>
        <Link
          to="/admin/leads"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 text-xs font-bold transition-colors shrink-0 min-h-[44px]"
        >
          <span>Open Leads &amp; CRM</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          label="Total Customers"
          value={String(metrics.customers)}
          helper="Active & converted Eqawings clients"
          icon={<Users className="w-5 h-5" />}
          accent="blue"
        />
        <StatCard
          label="Total Leads"
          value={String(metrics.leads)}
          helper="Captured from website forms & manual CRM"
          icon={<Target className="w-5 h-5" />}
          accent="gold"
        />
        <StatCard
          label="Active Projects"
          value={String(metrics.activeProjects)}
          helper="Planning, In Progress & Review"
          icon={<FolderKanban className="w-5 h-5" />}
          accent="slate"
        />
        <StatCard
          label="Total Revenue"
          value={formatINR(metrics.revenue)}
          helper="Strictly real recorded income"
          icon={<TrendingUp className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label="Total Expenses"
          value={formatINR(metrics.expenses)}
          helper="Strictly real recorded expenses"
          icon={<TrendingDown className="w-5 h-5" />}
          accent="rose"
        />
        <StatCard
          label="Pending Tasks"
          value={String(metrics.pendingTasks)}
          helper="Open tasks across all projects"
          icon={<CheckSquare className="w-5 h-5" />}
          accent="slate"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold">Business Performance Chart</h3>
              <p className="text-xs text-slate-500">Monthly Income vs. Expenses (INR)</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Real Data Only
            </span>
          </div>

          {metrics.monthlyChart.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="w-6 h-6" />}
              title="No financial transactions recorded yet"
              description="Record your first real income or expense transaction in the Finance module to populate this performance chart."
              action={
                <Link
                  to="/admin/finance"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  <span>Go to Finance</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.monthlyChart}>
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

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold">Latest Incoming Leads</h3>
              <p className="text-xs text-slate-500">Most recent website &amp; CRM leads</p>
            </div>
          </div>

          {metrics.recentLeads.length === 0 ? (
            <EmptyState
              icon={<Activity className="w-6 h-6" />}
              title="No leads yet"
              description="When visitors submit the Connect form on your Eqawings website, they appear here in real time."
            />
          ) : (
            <div className="space-y-3">
              {metrics.recentLeads.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{item.name}</span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {item.reference_code}
                    </span>
                  </div>
                  <p className="text-xs text-gold-600 dark:text-gold-400 font-medium mt-0.5">
                    {item.service_interest}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {item.email} &bull; {item.phone}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
