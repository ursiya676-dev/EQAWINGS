import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { TRADING_COURSES } from '../../data/services';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayCheckout(): Promise<boolean> {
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

export const CheckoutPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const course = TRADING_COURSES.find((c) => c.id === courseId);
  const isFree = course?.id === 'free-class';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [courseId]);

  if (!course) {
    return (
      <div className="min-h-screen bg-navy-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-2xl font-bold">Course Not Found</h1>
        <Link
          to="/trading"
          className="px-5 py-2.5 rounded-xl bg-gold-400 text-navy-950 font-semibold text-sm"
        >
          Back to Trading Courses
        </Link>
      </div>
    );
  }

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid Gmail or email address.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    setStatusMsg(isFree ? 'Activating your free seat...' : 'Creating secure payment order...');

    try {
      const resp = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: course.id,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await resp.json();

      if (!resp.ok) {
        setError(data.error || 'Could not initiate checkout. Please try again.');
        setBusy(false);
        setStatusMsg(null);
        return;
      }

      // Free Class -> Instant redirect to Access Portal
      if (data.free && data.accessToken) {
        navigate(`/access/${data.accessToken}`, { replace: true });
        return;
      }

      // Paid Course -> Open Razorpay Official Checkout
      const loaded = await loadRazorpayCheckout();
      if (!loaded || !window.Razorpay) {
        setError('Unable to load Razorpay gateway. Check your internet connection.');
        setBusy(false);
        setStatusMsg(null);
        return;
      }

      setStatusMsg('Waiting for payment completion...');
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: 'INR',
        name: 'Eqawings',
        description: `${course.name} — Course Enrollment`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        theme: { color: '#0B132B' },
        modal: {
          ondismiss: () => {
            setBusy(false);
            setStatusMsg(null);
          },
        },
        handler: async (paymentResp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setStatusMsg('Verifying payment & unlocking your course access...');
          const verifyResp = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(paymentResp),
          });
          const verifyData = await verifyResp.json();
          if (verifyResp.ok && verifyData.verified && verifyData.accessToken) {
            navigate(`/access/${verifyData.accessToken}`, { replace: true });
          } else {
            setError(
              verifyData.error ||
                'Payment received, but auto-verification failed. Please contact Eqawings support with your payment ID.'
            );
            setBusy(false);
            setStatusMsg(null);
          }
        },
      });
      rzp.open();
    } catch {
      setError('Network error while connecting to payment server.');
      setBusy(false);
      setStatusMsg(null);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-white">
      <header className="border-b border-white/10 bg-navy-950/95">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo subtitle="Secure Checkout" />
          </Link>
          <Link
            to="/trading"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Courses</span>
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Product Summary */}
          <div className="lg:col-span-6 rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8 space-y-5">
            {course.badge && (
              <span
                className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  course.badgeTone === 'red'
                    ? 'bg-red-600 text-white'
                    : course.badgeTone === 'emerald'
                    ? 'bg-emerald-500 text-navy-950'
                    : 'bg-gold-400 text-navy-950'
                }`}
              >
                {course.badge}
              </span>
            )}

            <div>
              <p className="text-xs uppercase tracking-wider text-gold-300 font-semibold">
                Eqawings Trading Program
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">{course.name}</h1>
              <p className="mt-2 text-sm text-slate-300">{course.subtitle}</p>
            </div>

            <div className="py-4 border-y border-white/10 flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-extrabold text-gold-300">
                {course.priceLabel}
              </span>
              {course.originalPriceLabel && (
                <span className="text-lg font-semibold text-slate-400 line-through decoration-red-500 decoration-2">
                  {course.originalPriceLabel}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                What You Unlock Instantly
              </h2>
              <ul className="space-y-2.5">
                {course.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <Check className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Automatic verification &amp; instant course access unlocked immediately after payment.
              </span>
            </div>
          </div>

          {/* Right: Checkout Form */}
          <div className="lg:col-span-6 rounded-2xl bg-white text-navy-900 p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-bold">Complete Enrollment</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your details to proceed to {isFree ? 'instant access' : 'secure Razorpay payment'}
                </p>
              </div>
              <CreditCard className="w-6 h-6 text-gold-600 shrink-0" />
            </div>

            <form onSubmit={handlePayNow} className="mt-5 space-y-4" noValidate>
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {statusMsg && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{statusMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                  Gmail Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-bold text-sm transition-colors min-h-[48px]"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
                ) : (
                  <Lock className="w-4 h-4 text-gold-400" />
                )}
                <span>
                  {busy
                    ? 'Processing...'
                    : isFree
                    ? 'Unlock Free Class Now'
                    : `Pay ${course.priceLabel} Securely`}
                </span>
              </button>

              <p className="text-[11px] text-slate-500 text-center">
                Supports UPI (GPay, PhonePe, Paytm), Credit/Debit Cards &amp; NetBanking via Razorpay.
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
