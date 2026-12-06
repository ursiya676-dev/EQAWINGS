import React, { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';

interface WhatsAppWidgetProps {
  whatsappNumber?: string;
}

const TOPICS = [
  'Trading Courses (Eqafinity / Pro / Scalping / Investero)',
  'Education — CUET (UG / PG)',
  'Education — NEET / JEE / Boards',
  'Social Media Agency',
  'Books & Study Guides',
];

export const WhatsAppWidget: React.FC<WhatsAppWidgetProps> = ({ whatsappNumber }) => {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');

  const cleanedNumber = (whatsappNumber || '917870198232').replace(/\D/g, '');

  const handleOpenWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hi Eqawings Team! I want to connect regarding: ${topic}.${
      message.trim() ? `\n\nMessage: ${message.trim()}` : ''
    }`;
    const url = `https://wa.me/${cleanedNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="animate-modal w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 text-navy-900 dark:text-white shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="bg-emerald-600 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <p className="text-sm font-bold">Connect on WhatsApp</p>
                <p className="text-[11px] text-emerald-100">Typically replies within minutes</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp popup"
              className="p-1 rounded-lg hover:bg-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleOpenWhatsApp} className="p-4 space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Select Topic
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Quick Message (Optional)
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your question..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs sm:text-sm resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Start WhatsApp Chat</span>
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat on WhatsApp"
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm shadow-xl shadow-emerald-600/30 transition-transform hover:scale-105"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp Us</span>
      </button>
    </div>
  );
};
