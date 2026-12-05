import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { TRADING_COURSES, TradingCourse } from '../../data/services';
import { supabase } from '../../lib/supabase';

interface PaymentConfig {
  razorpayKeyId: string;
  upiId: string;
  upiMerchantName: string;
  courseLinks: Record<string, string>;
}

const COURSE_AMOUNTS: Record<string, number> = {
  'free-class': 0,
  eqafinity: 12999,
  'eqafinity-pro': 18999,
  'scalping-masterpro': 5999,
  investero: 5999,
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const TradingStorePage: React.FC = () => {
  const [bannerText, setBannerText] = useState('');
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    razorpayKeyId: (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined)?.trim() || '',
    upiId: '',
    upiMerchantName: 'Eqawings',
    courseLinks: {},
  });

  const [selectedCourse, setSelectedCourse] = useState<TradingCourse | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string }>({});
  const [processing, setProcessing] = useState(false);
  const [upiStep, setUpiStep] = useState<{ orderCode: string; upiUrl: string; amount: number } | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ orderCode: string; course: string; status: string } | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!supabase) return;
    supabase
      .from('website_content')
      .select('section_key, content')
      .in('section_key', ['announcement_banner', 'payment_settings'])
      .eq('is_published', true)
      .then(({ data }) => {
        (data || []).forEach((row) => {
          const c = (row.content || {}) as Record<string, unknown>;
          if (row.section_key === 'announcement_banner' && c.enabled && typeof c.text === 'string') {
            setBannerText(c.text);
          }
          if (row.section_key === 'payment_settings') {
            setPaymentConfig((prev) => ({
              razorpayKeyId:
                (typeof c.razorpayKeyId === 'string' && c.razorpayKeyId.trim()) ||
                prev.razorpayKeyId,
              upiId: typeof c.upiId === 'string' ? c.upiId.trim() : '',
              upiMerchantName:
                (typeof c.upiMerchantName === 'string' && c.upiMerchantName.trim()) || 'Eqawings',
              courseLinks:
                (c.courseLinks && typeof c.courseLinks === 'object'
                  ? (c.courseLinks as Record<string, string>)
                  : {}) || {},
            }));
          }
        });
      });
  }, []);

  const openCheckout = (course: TradingCourse) => {
    setSelectedCourse(course);
    setErrors({});
    setUpiStep(null);
    setSuccessInfo(null);
  };

  const closeCheckout = () => {
    setSelectedCourse(null);
    setUpiStep(null);
    setSuccessInfo(null);
  };

  const validate = () => {
    const next: { name?: string; email?: string; phone?: string } = {};
    if (!name.trim() || name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid Gmail or email address.';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      next.phone = 'Please enter a valid 10-digit mobile number.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !validate()) return;

    const amount = COURSE_AMOUNTS[selectedCourse.id] ?? 0;
    const isFree = amount === 0;
    const orderCode = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    const directLink = (paymentConfig.courseLinks[selectedCourse.id] || '').trim();
    const provider = isFree
      ? 'free'
      : directLink
      ? 'payment_link'
      : paymentConfig.razorpayKeyId
      ? 'razorpay'
      : paymentConfig.upiId
      ? 'upi'
      : 'manual';

    setProcessing(true);

    // 1. Always record lead + order in Supabase so Admin Dashboard sees every buyer
    if (supabase) {
      await Promise.all([
        supabase.from('leads').insert({
          reference_code: orderCode,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          service_interest: `Trading — ${selectedCourse.name} (${selectedCourse.priceLabel})`,
          source: isFree ? 'Trading Free Class' : 'Trading Checkout',
          status: 'new',
          notes: `Order ${orderCode} (${provider})`,
        }),
        supabase.from('course_orders').insert({
          order_code: orderCode,
          course_id: selectedCourse.id,
          course_name: selectedCourse.name,
          amount_inr: amount,
          customer_name: name.trim(),
          customer_email: email.trim(),
          customer_phone: phone.trim(),
          payment_provider: provider,
          payment_status: isFree ? 'paid' : 'pending',
        }),
      ]);
    }

    // 2. Free Class -> Instant confirmation
    if (isFree) {
      setProcessing(false);
      setSuccessInfo({
        orderCode,
        course: selectedCourse.name,
        status: 'Free Seat Confirmed! Our team will send your joining link on Gmail & WhatsApp.',
      });
      return;
    }

    // 3. Priority 1: Direct Payment Gateway Link (Razorpay Payment Page / Cashfree / Cosmofeed)
    if (directLink && /^https?:\/\//i.test(directLink)) {
      window.location.href = directLink;
      return;
    }

    // 4. Priority 2: Official Razorpay Checkout Popup (UPI, GPay, PhonePe, Paytm, Cards, NetBanking)
    if (paymentConfig.razorpayKeyId) {
      const loaded = await loadRazorpayScript();
      setProcessing(false);
      if (loaded && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: paymentConfig.razorpayKeyId,
          amount: amount * 100,
          currency: 'INR',
          name: 'Eqawings',
          description: `${selectedCourse.name} — Trading Course`,
          prefill: {
            name: name.trim(),
            email: email.trim(),
            contact: phone.trim(),
          },
          notes: {
            order_code: orderCode,
            course_id: selectedCourse.id,
          },
          theme: { color: '#0B132B' },
          handler: (response: { razorpay_payment_id?: string }) => {
            setSuccessInfo({
              orderCode: response.razorpay_payment_id || orderCode,
              course: selectedCourse.name,
              status: 'Payment Successful! Welcome to Eqawings. Our mentorship team will reach out shortly.',
            });
          },
        });
        rzp.open();
        return;
      }
    }

    // 5. Priority 3: Direct UPI Deep Link (GPay / PhonePe / Paytm)
    if (paymentConfig.upiId) {
      const upiUrl = `upi://pay?pa=${encodeURIComponent(paymentConfig.upiId)}&pn=${encodeURIComponent(
        paymentConfig.upiMerchantName
      )}&am=${amount}&cu=INR&tn=${encodeURIComponent(`${selectedCourse.name} ${orderCode}`)}`;
      setProcessing(false);
      setUpiStep({ orderCode, upiUrl, amount });
      return;
    }

    // 6. Fallback if owner hasn't pasted Razorpay/UPI keys in Admin yet
    setProcessing(false);
    setSuccessInfo({
      orderCode,
      course: selectedCourse.name,
      status:
        'Your enrollment request is saved! Online payment link will be sent directly to your Gmail & mobile number shortly.',
    });
  };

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
              Start with our Free Class or choose from our 4 structured trading and wealth-building
              programs. Select any course below to enroll and proceed directly to secure payment.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Secure UPI / Cards / NetBanking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-gold-400" />
                Instant Enrollment Confirmation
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
                    onClick={() => openCheckout(course)}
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

      {/* Checkout & Payment Redirect Modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCheckout();
          }}
        >
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="animate-modal w-full max-w-md rounded-2xl bg-white text-navy-900 shadow-2xl overflow-hidden border border-slate-200">
              <div className="bg-navy-950 text-white px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-gold-300 font-semibold">
                    {selectedCourse.id === 'free-class' ? 'Free Registration' : 'Secure Checkout'}
                  </p>
                  <h3 className="text-lg font-bold">{selectedCourse.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={closeCheckout}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {successInfo ? (
                  <div className="text-center py-4 space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h4 className="text-xl font-bold text-navy-900">{successInfo.course}</h4>
                    <p className="text-sm text-slate-600">{successInfo.status}</p>
                    <p className="text-xs font-mono text-slate-400">
                      Reference: {successInfo.orderCode}
                    </p>
                    <button
                      type="button"
                      onClick={closeCheckout}
                      className="w-full px-4 py-3 rounded-xl bg-navy-900 text-white text-sm font-semibold"
                    >
                      Done
                    </button>
                  </div>
                ) : upiStep ? (
                  <div className="space-y-4 text-center">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Smartphone className="w-6 h-6" />
                    </div>
                    <h4 className="text-lg font-bold">Pay ₹{upiStep.amount.toLocaleString('en-IN')} via UPI</h4>
                    <p className="text-xs text-slate-600">
                      Order <strong>{upiStep.orderCode}</strong> created. Tap below to open GPay,
                      PhonePe, or Paytm directly, or pay to UPI ID{' '}
                      <strong className="font-mono text-navy-900">{paymentConfig.upiId}</strong>.
                    </p>
                    <a
                      href={upiStep.upiUrl}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                    >
                      <span>Open UPI App &amp; Pay Now</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setSuccessInfo({
                          orderCode: upiStep.orderCode,
                          course: selectedCourse.name,
                          status:
                            'Order recorded! Once your UPI payment is received, our team will activate your course access immediately.',
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-100 text-navy-900 text-xs font-semibold"
                    >
                      I&apos;ve Completed the Payment
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCheckoutSubmit} className="space-y-4" noValidate>
                    <div className="p-4 rounded-xl bg-ivory border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-slate-500 font-medium">Selected Program</p>
                        <p className="text-sm font-bold text-navy-900">{selectedCourse.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-extrabold text-navy-900">
                          {selectedCourse.priceLabel}
                        </p>
                        {selectedCourse.originalPriceLabel && (
                          <p className="text-xs text-slate-400 line-through decoration-red-500">
                            {selectedCourse.originalPriceLabel}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                      {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                        Gmail Address *
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="yourname@gmail.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                      {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                        Mobile Number (WhatsApp) *
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                      {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
                    </div>

                    <button
                      type="submit"
                      disabled={processing}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm transition-colors"
                    >
                      <Lock className="w-4 h-4 text-gold-400" />
                      <span>
                        {processing
                          ? 'Redirecting...'
                          : selectedCourse.id === 'free-class'
                          ? 'Confirm Free Seat'
                          : `Proceed to Pay ${selectedCourse.priceLabel}`}
                      </span>
                    </button>

                    <p className="text-[11px] text-slate-500 text-center">
                      100% secure checkout &bull; UPI, GPay, PhonePe, Paytm &amp; Cards supported
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
