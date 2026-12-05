import React, { useEffect } from 'react';
import { Inbox, X } from 'lucide-react';
import { LocalInquiry } from '../../types';

interface InquiriesModalProps {
  open: boolean;
  inquiries: LocalInquiry[];
  onClose: () => void;
  onClearAll: () => void;
}

export const InquiriesModal: React.FC<InquiriesModalProps> = ({
  open,
  inquiries,
  onClose,
  onClearAll,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.classList.add('overflow-hidden');
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('overflow-hidden');
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiriesModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="min-h-full flex items-center justify-center p-4">
        <div className="animate-modal w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-navy-950 px-6 py-4 flex items-center justify-between">
            <div>
              <h3 id="inquiriesModalTitle" className="text-base font-bold text-white">
                Submitted Inquiries
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Leads captured from service &amp; connect forms in this browser session
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inquiries"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3 bg-ivory">
            {inquiries.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center mb-3">
                  <Inbox className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-navy-900">No inquiries yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Click any service card and fill in your Name, Gmail, and Mobile Number to test connecting.
                </p>
              </div>
            ) : (
              inquiries.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gold-400/15 text-gold-600 text-xs font-semibold">
                      {item.service}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {item.id} &bull; {item.createdAt}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-navy-900">{item.name}</p>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      <strong>Gmail:</strong> {item.gmail}
                    </span>
                    <span>
                      <strong>Mobile:</strong> {item.mobile}
                    </span>
                  </div>
                  {item.note && (
                    <p className="mt-2 text-xs text-slate-500 bg-ivory px-3 py-2 rounded-lg border border-slate-100">
                      {item.note}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 transition-colors"
            >
              Clear All Inquiries
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
