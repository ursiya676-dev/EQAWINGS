import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  subtitle = 'Multi-Vertical Group',
}) => {
  return (
    <div className="flex items-center gap-2.5">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950 shadow-md shadow-gold-500/20 shrink-0">
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 17c4-1 7-4 9-10 2 6 5 9 9 10" />
          <path d="M5 12c3-.5 5.5-2.5 7-7 1.5 4.5 4 6.5 7 7" />
          <path d="M9 20h6" />
        </svg>
      </span>
      {!compact && (
        <div className="leading-tight min-w-0">
          <span className="block text-lg font-bold tracking-tight text-white truncate">Eqawings</span>
          <span className="block text-[10px] uppercase tracking-[0.2em] text-gold-300 font-medium truncate">
            {subtitle}
          </span>
        </div>
      )}
    </div>
  );
};
