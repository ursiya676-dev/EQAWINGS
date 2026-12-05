import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, PhoneCall, Send, X } from 'lucide-react';
import { SERVICES, TRADING_COURSES } from '../../data/services';
import { LocalInquiry, ServiceItem } from '../../types';

interface ServiceModalProps {
  activeServiceId: string | null;
  onSelectService: (id: string) => void;
  onClose: () => void;
  onSubmitInquiry: (record: {
    service: string;
    name: string;
    gmail: string;
    mobile: string;
    note: string;
  }) => LocalInquiry;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({
  activeServiceId,
  onSelectService,
  onClose,
  onSubmitInquiry,
}) => {
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [name, setName] = useState('');
  const [gmail, setGmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ name?: string; gmail?: string; mobile?: string }>({});
  const [submitted, setSubmitted] = useState<LocalInquiry | null>(null);

  const service: ServiceItem | undefined = SERVICES.find((s) => s.id === activeServiceId);
  const isTrading = activeServiceId === 'trading';

  useEffect(() => {
    setErrors({});
    setSubmitted(null);
    setSelectedCourse('');
  }, [activeServiceId]);

  useEffect(() => {
    if (!activeServiceId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.classList.add('overflow-hidden');
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('overflow-hidden');
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeServiceId, onClose]);

  if (!activeServiceId || !service) return null;

  const validate = () => {
    const nextErrors: { name?: string; gmail?: string; mobile?: string } = {};
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!gmail.trim() || !emailRegex.test(gmail.trim())) {
      nextErrors.gmail = 'Please enter a valid Gmail or email address.';
    }
    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      nextErrors.mobile = 'Please enter a valid mobile number (10 to 15 digits).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const serviceLabel =
      isTrading && selectedCourse ? `Trading — ${selectedCourse}` : service.title;
    const saved = onSubmitInquiry({
      service: serviceLabel,
      name,
      gmail,
      mobile,
      note,
    });
    setSubmitted(saved);
    setName('');
    setGmail('');
    setMobile('');
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalServiceTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="min-h-full flex items-center justify-center p-3 sm:p-6">
        <div className="animate-modal relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
          <div className="bg-navy-950 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 border-b border-white/10">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {SERVICES.map((s) => {
                const isActive = s.id === activeServiceId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectService(s.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-gold-400 text-navy-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/10 font-medium'
                    }`}
                  >
                    {s.shortTitle}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close service details"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 bg-ivory p-5 sm:p-7 border-b lg:border-b-0 lg:border-r border-slate-200">
              <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-navy-900 mb-5">
                <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy-950/85 text-gold-300 text-xs font-semibold backdrop-blur-sm">
                  {service.categoryLabel}
                </span>
              </div>

              <h3 id="modalServiceTitle" className="font-display text-2xl font-bold text-navy-900">
                {service.title}
              </h3>
              <p className="mt-1.5 text-sm font-medium text-gold-600">{service.tagline}</p>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{service.description}</p>

              <div className="mt-5">
                <h4 className="text-xs font-bold uppercase tracking-[0.15em] text-navy-900 mb-2.5">
                  What We Provide
                </h4>
                <ul className="space-y-2 text-sm text-slate-700">
                  {service.offerings.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 text-gold-600 shrink-0">
                        <Check className="w-4 h-4" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Ideal For
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {service.idealFor.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-center">
              {!submitted ? (
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gold-400/15 text-gold-600 text-xs font-semibold mb-3">
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Connect With Our Team</span>
                  </div>
                  <h4 className="text-xl font-bold text-navy-900">
                    Interested in <span className="text-gold-600">{service.title}</span>?
                  </h4>
                  <p className="mt-1 text-sm text-slate-500">
                    Fill in your details below and our Eqawings team will reach out to help you get started.
                  </p>

                  <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                    {isTrading && (
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          Select Trading Course
                        </label>
                        <select
                          value={selectedCourse}
                          onChange={(e) => setSelectedCourse(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                        >
                          <option value="">General Trading Inquiry</option>
                          {TRADING_COURSES.map((c) => (
                            <option key={c.id} value={`${c.name} (${c.priceLabel})`}>
                              {c.name} — {c.priceLabel}
                              {c.originalPriceLabel ? ` (MRP ${c.originalPriceLabel})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Your Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 ${
                          errors.name ? 'border-rose-500' : 'border-slate-300'
                        }`}
                      />
                      {errors.name && <p className="mt-1 text-xs text-rose-600 font-medium">{errors.name}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Gmail Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={gmail}
                        onChange={(e) => setGmail(e.target.value)}
                        placeholder="yourname@gmail.com"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 ${
                          errors.gmail ? 'border-rose-500' : 'border-slate-300'
                        }`}
                      />
                      {errors.gmail && <p className="mt-1 text-xs text-rose-600 font-medium">{errors.gmail}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Mobile Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 ${
                          errors.mobile ? 'border-rose-500' : 'border-slate-300'
                        }`}
                      />
                      {errors.mobile && <p className="mt-1 text-xs text-rose-600 font-medium">{errors.mobile}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Message <span className="text-slate-400 font-normal normal-case">(Optional)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Any specific question or goal..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm transition-colors shadow-sm"
                    >
                      <span>Submit &amp; Connect</span>
                      <Send className="w-4 h-4 text-gold-400" />
                    </button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-6">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h4 className="text-xl font-bold text-navy-900">You&apos;re Connected!</h4>
                  <p className="mt-2 text-sm text-slate-600">
                    We&apos;ve received your details for <strong className="text-navy-900">{submitted.service}</strong>.
                  </p>

                  <div className="mt-5 p-4 rounded-xl bg-ivory border border-slate-200 text-left text-xs space-y-2">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Reference ID</span>
                      <span className="font-mono font-semibold text-navy-900">{submitted.id}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Name</span>
                      <span className="font-semibold text-navy-900">{submitted.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Gmail</span>
                      <span className="font-semibold text-navy-900">{submitted.gmail}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Mobile</span>
                      <span className="font-semibold text-navy-900">{submitted.mobile}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
                    <button
                      type="button"
                      onClick={() => setSubmitted(null)}
                      className="px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
                    >
                      Submit Another
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 text-navy-900 text-sm font-semibold hover:bg-slate-200 transition-colors"
                    >
                      Back to Services
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
