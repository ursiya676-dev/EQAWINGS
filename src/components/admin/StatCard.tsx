import React from 'react';

interface StatCardProps {
  label: string;
  value: string;
  helper: string;
  icon: React.ReactNode;
  accent?: 'gold' | 'emerald' | 'blue' | 'rose' | 'slate';
}

const ACCENT_MAP: Record<NonNullable<StatCardProps['accent']>, string> = {
  gold: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  blue: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  slate: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  helper,
  icon,
  accent = 'slate',
}) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
            {label}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
        </div>
        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${ACCENT_MAP[accent]}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{helper}</p>
    </div>
  );
};
