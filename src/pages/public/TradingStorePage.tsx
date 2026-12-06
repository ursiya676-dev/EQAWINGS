import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { TRADING_COURSES } from '../../data/services';
import { supabase } from '../../lib/supabase';

export const TradingStorePage: React.FC = () => {
  const navigate = useNavigate();
  const [bannerText, setBannerText] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!supabase) return;
    supabase
      .from('website_content')
      .select('content')
      .eq('section_key', 'announcement_banner')
      .eq('is_published', true)
      .maybeSingle()
      .then(({ data }) => {
        const c = (data?.content || {}) as Record<string, unknown>;
        if (c.enabled && typeof c.text === 'string') setBannerText(c.text);
      });
  }, []);

  return (
    <div className="min-h-screen bg-navy-950 text-white">
      {/* Live Animated Red Banner */}
      {bannerText && (
        <div className="relative overflow-hidden bg-red-600 text-white py-2.5 border-b border-red-700/80">
          <style>{`
            @keyframes eqwMarqueeLTR {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(100vw); }
            }
            .eqw-marquee-ltr {
              display: inline-flex;
              align-items: center;
              gap: 0.5rem;
              white-space: nowrap;
              will-change: transform;
              animation: eqwMarqueeLTR 14s linear infinite;
            }
          `}</style>
          <div className="eqw-marquee-ltr text-xs sm:text-sm font-bold tracking-wide">
            <span className="inline-block w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>{bannerText}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="focus:outline-none">
            <BrandLogo subtitle="Trading Academy" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Storefront Hero */}
      <section className="py-12 sm:py-16 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/15 border border-gold-400/30 text-gold-300 text-xs font-bold uppercase tracking-wider mb-4">
              Trading &amp; Financial Knowledge
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Eqawings Trading Courses &amp; Mentorship
            </h1>
            <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
              Start with our Free Class or enroll in our 4 structured trading and wealth-building
              programs. Complete secure online checkout for automatic confirmation and instant
              course access.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                UPI, GPay, PhonePe, Paytm &amp; Cards via Razorpay
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-gold-400" />
                Automatic Verification &amp; Instant Access Unlock
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Courses Product Grid */}
      <section className="py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TRADING_COURSES.map((course) => {
              const isFree = course.id === 'free-class';
              const badgeStyle =
                course.badgeTone === 'red'
                  ? 'bg-red-600 text-white'
                  : course.badgeTone === 'emerald'
                  ? 'bg-emerald-500 text-navy-950'
                  : 'bg-gold-400 text-navy-950';

              return (
                <div
                  key={course.id}
                  className={`rounded-2xl p-6 flex flex-col border transition-all ${
                    course.featured
                      ? 'bg-navy-900 border-gold-400 shadow-xl shadow-gold-500/10'
                      : 'bg-white/5 border-white/10 hover:border-gold-400/50'
                  }`}
                >
                  {course.badge && (
                    <span
                      className={`inline-flex self-start items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-4 ${badgeStyle}`}
                    >
                      {course.badge}
                    </span>
                  )}

                  <h2 className="text-xl font-bold text-white tracking-tight">{course.name}</h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {course.subtitle}
                  </p>

                  <div className="mt-5 pb-5 border-b border-white/10 flex items-baseline gap-3 flex-wrap">
                    <span className="text-3xl font-extrabold text-gold-300">
                      {course.priceLabel}
                    </span>
                    {course.originalPriceLabel && (
                      <span className="text-base font-semibold text-slate-400 line-through decoration-red-500 decoration-2">
                        {course.originalPriceLabel}
                      </span>
                    )}
                  </div>

                  <ul className="mt-5 space-y-2.5 flex-1">
                    {course.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200"
                      >
                        <span className="mt-0.5 text-gold-400 shrink-0">
                          <Check className="w-4 h-4" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => navigate(`/checkout/${course.id}`)}
                    className={`mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold transition-colors min-h-[48px] ${
                      course.featured
                        ? 'bg-gold-400 hover:bg-gold-300 text-navy-950'
                        : isFree
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-navy-950'
                        : 'bg-white text-navy-950 hover:bg-gold-300'
                    }`}
                  >
                    {!isFree && <CreditCard className="w-4 h-4" />}
                    <span>{isFree ? 'Register Free' : `Buy Now — ${course.priceLabel}`}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
