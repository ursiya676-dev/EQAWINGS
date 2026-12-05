import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  GraduationCap,
  Layers,
  Mail,
  Megaphone,
  Menu,
  Send,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { ServiceModal } from '../../components/public/ServiceModal';
import {
  DEFAULT_SITE_CONTENT,
  SERVICES as DEFAULT_SERVICES,
  TRADING_COURSES,
} from '../../data/services';
import { LocalInquiry, ServiceCategory, ServiceItem } from '../../types';
import { supabase } from '../../lib/supabase';

interface PublicSiteProps {
  initialSection?: 'about' | 'services' | 'connect';
}

const ServiceIcon: React.FC<{ icon: ServiceItem['icon']; className?: string }> = ({
  icon,
  className = 'w-4 h-4',
}) => {
  switch (icon) {
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
  }
};

export const PublicSite: React.FC<PublicSiteProps> = ({ initialSection }) => {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
  const [filter, setFilter] = useState<'all' | ServiceCategory>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeServiceId, setActiveServiceId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Direct Connect Form state
  const [genService, setGenService] = useState('Trading & Financial Knowledge');
  const [genName, setGenName] = useState('');
  const [genGmail, setGenGmail] = useState('');
  const [genMobile, setGenMobile] = useState('');
  const [genNote, setGenNote] = useState('');
  const [genErrors, setGenErrors] = useState<{ name?: string; gmail?: string; mobile?: string }>({});
  const [genSubmitted, setGenSubmitted] = useState<LocalInquiry | null>(null);

  // Hidden owner keyboard shortcut (Ctrl+Shift+A / Cmd+Shift+A)
  useEffect(() => {
    const handleAdminShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigate('/admin/login');
      }
    };
    window.addEventListener('keydown', handleAdminShortcut);
    return () => window.removeEventListener('keydown', handleAdminShortcut);
  }, [navigate]);

  // Fetch live published CMS services & website_content from Supabase
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    (async () => {
      const [{ data: svcRows }, { data: cmsRows }] = await Promise.all([
        supabase
          .from('services')
          .select('*')
          .eq('is_published', true)
          .order('display_order', { ascending: true }),
        supabase.from('website_content').select('section_key, content').eq('is_published', true),
      ]);

      if (!active) return;

      if (svcRows && svcRows.length > 0) {
        const mapped: ServiceItem[] = svcRows.map((row) => ({
          id: row.slug,
          category: (['finance', 'digital', 'learning', 'publishing'].includes(row.category)
            ? row.category
            : 'finance') as ServiceCategory,
          categoryLabel: row.category_label,
          shortTitle: row.short_title,
          title: row.title,
          tagline: row.tagline || '',
          icon: (['trending-up', 'megaphone', 'graduation-cap', 'book-open'].includes(row.icon)
            ? row.icon
            : 'trending-up') as ServiceItem['icon'],
          image: row.image_url || '/images/trading.jpg',
          summary: row.summary || '',
          description: row.description || '',
          offerings: Array.isArray(row.offerings) ? row.offerings : [],
          idealFor: Array.isArray(row.ideal_for) ? row.ideal_for : [],
        }));
        setServices(mapped);
      }

      if (cmsRows && cmsRows.length > 0) {
        setSiteContent((prev) => {
          const next = { ...prev };
          cmsRows.forEach((row) => {
            const c = (row.content || {}) as Record<string, unknown>;
            if (row.section_key === 'homepage_hero') {
              if (typeof c.badge === 'string' && c.badge) next.heroBadge = c.badge;
              if (typeof c.headline === 'string' && c.headline) next.heroHeadline = c.headline;
              if (typeof c.description === 'string' && c.description)
                next.heroDescription = c.description;
            } else if (row.section_key === 'contact_footer') {
              if (typeof c.contactEmail === 'string' && c.contactEmail)
                next.contactEmail = c.contactEmail;
              if (typeof c.responseWindow === 'string' && c.responseWindow)
                next.responseWindow = c.responseWindow;
              if (typeof c.footerNote === 'string' && c.footerNote) next.footerNote = c.footerNote;
            } else if (row.section_key === 'announcement_banner') {
              next.announcementBanner =
                c.enabled && typeof c.text === 'string' ? c.text : '';
            }
          });
          return next;
        });
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!initialSection) return;
    const el = document.getElementById(initialSection);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [initialSection]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  // Send lead privately to Supabase `public.leads` (visible ONLY in Admin Dashboard)
  const addInquiry = (record: {
    service: string;
    name: string;
    gmail: string;
    mobile: string;
    note: string;
  }) => {
    const refCode = 'EQW-' + Math.floor(100000 + Math.random() * 900000);
    const entry: LocalInquiry = {
      id: refCode,
      service: record.service,
      name: record.name.trim(),
      gmail: record.gmail.trim(),
      mobile: record.mobile.trim(),
      note: record.note.trim(),
      createdAt: new Date().toLocaleString(),
      status: 'new',
      source: 'Website Form',
    };

    if (supabase) {
      supabase
        .from('leads')
        .insert({
          reference_code: refCode,
          name: entry.name,
          email: entry.gmail,
          phone: entry.mobile,
          service_interest: entry.service,
          source: 'Website Form',
          status: 'new',
          notes: entry.note || null,
        })
        .then(({ error }) => {
          if (error) {
            console.error('Supabase lead insert error:', error.message);
            showToast('Could not save inquiry right now. Please try again.');
          } else {
            showToast(`Inquiry received (${refCode})`);
          }
        });
    } else {
      showToast(`Inquiry received (${refCode})`);
    }

    return entry;
  };

  const handleGeneralSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; gmail?: string; mobile?: string } = {};
    if (!genName.trim() || genName.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!genGmail.trim() || !emailRegex.test(genGmail.trim())) {
      nextErrors.gmail = 'Please enter a valid Gmail or email address.';
    }
    const digits = genMobile.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      nextErrors.mobile = 'Please enter a valid mobile number (10 to 15 digits).';
    }
    setGenErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = addInquiry({
      service: genService,
      name: genName,
      gmail: genGmail,
      mobile: genMobile,
      note: genNote,
    });
    setGenSubmitted(saved);
    setGenName('');
    setGenGmail('');
    setGenMobile('');
    setGenNote('');
  };

  const handleSelectCourse = (courseLabel: string) => {
    setGenService(courseLabel);
    setGenSubmitted(null);
    const el = document.getElementById('connect');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredServices =
    filter === 'all' ? services : services.filter((s) => s.category === filter);

  return (
    <div className="min-h-screen bg-ivory text-navy-900">
      {/* Optional Live CMS Animated Announcement Banner (Red, Left-to-Right) */}
      {siteContent.announcementBanner && (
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
            .eqw-marquee-ltr:hover {
              animation-play-state: paused;
            }
          `}</style>
          <div className="eqw-marquee-ltr text-xs sm:text-sm font-bold tracking-wide">
            <span className="inline-block w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>{siteContent.announcementBanner}</span>
          </div>
        </div>
      )}

      {/* Header (Public Inquiries button removed — all leads go privately to Admin Dashboard) */}
      <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href="#top" className="focus:outline-none">
              <BrandLogo />
            </a>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
              <a href="#about" className="hover:text-white transition-colors">
                About
              </a>
              <a href="#services" className="hover:text-white transition-colors">
                Our Services
              </a>
              <a href="#pricing" className="hover:text-white transition-colors">
                Trading Pricing
              </a>
              <a href="#connect" className="hover:text-white transition-colors">
                Connect
              </a>
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <a
                href="#connect"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-gold-400 text-navy-950 hover:bg-gold-300 transition-colors shadow-sm"
              >
                <span>Connect With Us</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>

            <div className="flex md:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="p-2 rounded-lg text-slate-200 hover:bg-white/10 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden pb-4 pt-2 border-t border-white/10 space-y-1">
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                About Eqawings
              </a>
              <a
                href="#services"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Our Services
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Trading Pricing
              </a>
              <a
                href="#connect"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-gold-300 hover:bg-white/10"
              >
                Connect With Us
              </a>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0">
          <img
            src="/images/hero.jpg"
            alt="Eqawings architectural glass wing building at sunrise"
            className="w-full h-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/85 to-navy-950/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-navy-950/40" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-gold-400/30 text-gold-300 text-xs font-semibold tracking-wide uppercase mb-6">
              <span className="w-2 h-2 rounded-full bg-gold-400" />
              {siteContent.heroBadge}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
              {siteContent.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {siteContent.heroDescription}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300 transition-colors shadow-lg shadow-gold-500/20"
              >
                <span>Explore Our Services</span>
                <ArrowDown className="w-4 h-4" />
              </a>
              <a
                href="#connect"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm border border-white/20 transition-colors"
              >
                <span>Connect With Us</span>
                <Send className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-white/15">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-300 font-semibold mb-3.5">
              Click any wing to open details &amp; connect instantly
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveServiceId(s.id)}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-gold-400/60 text-left transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-gold-400/20 text-gold-300 flex items-center justify-center shrink-0">
                      <ServiceIcon icon={s.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-semibold text-white truncate">{s.shortTitle}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-gold-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-16 sm:py-24 bg-ivory">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 mb-3">
                About Eqawings
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 leading-tight">
                Built for people and brands ready to rise across multiple domains.
              </h2>
              <p className="mt-5 text-slate-600 leading-relaxed">
                <strong>Eqawings</strong> brings four high-impact verticals together under one roof.
                Instead of treating finance, digital marketing, learning, and reading as separate
                worlds, we connect them into a cohesive ecosystem designed for real-world progress.
              </p>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Whether you want to build disciplined trading and financial literacy, scale your
                business through social media, sharpen your skills with structured education, or
                explore curated books, our dedicated teams guide you every step of the way.
              </p>
              <div className="mt-7 flex items-center gap-6 pt-6 border-t border-slate-200">
                <div>
                  <span className="block text-2xl font-bold text-navy-900">{services.length}</span>
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Core Verticals
                  </span>
                </div>
                <div className="w-px h-9 bg-slate-200" />
                <div>
                  <span className="block text-2xl font-bold text-navy-900">1-on-1</span>
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Direct Connect
                  </span>
                </div>
                <div className="w-px h-9 bg-slate-200" />
                <div>
                  <span className="block text-2xl font-bold text-navy-900">360&deg;</span>
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Growth Ecosystem
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: <Layers className="w-5 h-5" />,
                  title: 'Multi-Company Strength',
                  desc: 'Four specialized divisions operating with shared standards of clarity, integrity, and measurable outcomes.',
                },
                {
                  icon: <Compass className="w-5 h-5" />,
                  title: 'Practical, Actionable Knowledge',
                  desc: 'From market frameworks to social campaigns and study plans, everything we teach and deliver is built for immediate use.',
                },
                {
                  icon: <Users className="w-5 h-5" />,
                  title: 'Tailored Support',
                  desc: 'Every inquiry connects directly with the right Eqawings division so you get guidance matched to your exact goals.',
                },
                {
                  icon: <Sparkles className="w-5 h-5" />,
                  title: 'Built for Long-Term Value',
                  desc: 'We focus on lasting financial habits, sustainable brand authority, deep education, and timeless reading collections.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm"
                >
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-navy-900 text-gold-400 mb-4">
                    {card.icon}
                  </span>
                  <h3 className="text-base font-bold text-navy-900">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* OUR SERVICES / WHAT WE PROVIDE */}
      <section id="services" className="py-16 sm:py-24 bg-white border-y border-slate-200/80">
        <div id="provide" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 mb-2.5">
                Our Services &bull; What We Provide
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900">
                Explore Eqawings Divisions
              </h2>
              <p className="mt-3 text-slate-600">
                Select any service below to view full details of what we provide and connect
                directly with our team by sharing your name, Gmail, and mobile number.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter services">
              {(
                [
                  ['all', `All (${services.length})`],
                  ['finance', 'Finance'],
                  ['digital', 'Digital'],
                  ['learning', 'Education'],
                  ['publishing', 'Books'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    filter === key
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveServiceId(service.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveServiceId(service.id);
                  }
                }}
                aria-label={`Open ${service.title} details and connect form`}
                className="service-card group cursor-pointer bg-ivory rounded-2xl border border-slate-200 overflow-hidden flex flex-col focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                <div className="relative aspect-[16/10] bg-navy-900 overflow-hidden">
                  <img
                    src={service.image}
                    alt={service.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/65 via-transparent to-transparent" />
                  <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-950/85 text-gold-300 text-xs font-semibold backdrop-blur-sm">
                    <ServiceIcon icon={service.icon} className="w-3.5 h-3.5" />
                    {service.categoryLabel}
                  </span>
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-navy-900 group-hover:text-gold-600 transition-colors">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{service.summary}</p>
                  <ul className="mt-4 space-y-1.5 flex-1">
                    {service.offerings.slice(0, 3).map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold-500 mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Click to Open &amp; Connect
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 group-hover:bg-gold-400 text-white group-hover:text-navy-950 text-xs font-semibold transition-colors">
                      <span>Open Service</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-navy-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-gold-300">
                Simple 3-Step Onboarding
              </span>
              <h3 className="mt-1.5 text-xl sm:text-2xl font-bold">How to Connect With Eqawings</h3>
              <p className="mt-2 text-sm text-slate-300">
                Click any service card above to open its dedicated page, review what&apos;s included,
                and submit your <strong className="text-white">Name, Gmail, and Mobile Number</strong>.
                Our specialist team reaches out promptly.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              {[
                ['01', 'Pick Service'],
                ['02', 'Fill Details'],
                ['03', 'We Connect'],
              ].map(([num, label]) => (
                <div
                  key={num}
                  className="px-3.5 py-3 rounded-xl bg-white/10 border border-white/10 text-center"
                >
                  <span className="block text-gold-300 font-bold text-sm">{num}</span>
                  <span className="block text-xs text-slate-200 mt-0.5 font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trading Courses & Pricing Section */}
      <section id="pricing" className="py-16 sm:py-24 bg-navy-950 text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-300 mb-2.5">
              Trading &amp; Financial Knowledge &bull; Courses &amp; Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Choose Your Trading Program
            </h2>
            <p className="mt-3 text-slate-300 text-sm sm:text-base">
              Start with our Free Class or enroll in one of our 4 structured trading &amp; wealth-building programs. Click any plan to connect directly with our team.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TRADING_COURSES.map((course) => {
              const badgeStyle =
                course.badgeTone === 'red'
                  ? 'bg-red-600 text-white'
                  : course.badgeTone === 'emerald'
                  ? 'bg-emerald-500 text-navy-950'
                  : 'bg-gold-400 text-navy-950';

              return (
                <div
                  key={course.id}
                  className={`relative rounded-2xl p-6 flex flex-col border transition-all ${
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

                  <h3 className="text-xl font-bold text-white tracking-tight">{course.name}</h3>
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
                      <li key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                        <span className="mt-0.5 text-gold-400 shrink-0">
                          <Check className="w-4 h-4" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() =>
                      handleSelectCourse(`Trading — ${course.name} (${course.priceLabel})`)
                    }
                    className={`mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      course.featured
                        ? 'bg-gold-400 hover:bg-gold-300 text-navy-950'
                        : 'bg-white/10 hover:bg-gold-400 text-white hover:text-navy-950 border border-white/15'
                    }`}
                  >
                    <span>{course.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Direct Connect Section */}
      <section id="connect" className="py-16 sm:py-24 bg-ivory">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 mb-3">
                Connect With Us
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 leading-tight">
                Ready to start with Eqawings?
              </h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Whether you&apos;re interested in one division or looking to partner across multiple
                wings, leave your contact details and we&apos;ll get in touch with you directly.
              </p>

              <div className="mt-8 space-y-4">
                <div className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-slate-200/80">
                  <span className="w-9 h-9 rounded-lg bg-gold-400/15 text-gold-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Email Desk
                    </p>
                    <p className="text-sm font-semibold text-navy-900 mt-0.5">
                      {siteContent.contactEmail}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-slate-200/80">
                  <span className="w-9 h-9 rounded-lg bg-gold-400/15 text-gold-600 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Response Window
                    </p>
                    <p className="text-sm font-semibold text-navy-900 mt-0.5">
                      {siteContent.responseWindow}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
                {!genSubmitted ? (
                  <div>
                    <h3 className="text-xl font-bold text-navy-900">Send an Inquiry</h3>
                    <p className="text-sm text-slate-500 mt-1">
                      Fill in your Name, Gmail, and Mobile Number to connect with our team.
                    </p>

                    <form onSubmit={handleGeneralSubmit} className="mt-6 space-y-4" noValidate>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          Select Service
                        </label>
                        <select
                          value={genService}
                          onChange={(e) => setGenService(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                        >
                          <optgroup label="Trading Courses & Pricing">
                            {TRADING_COURSES.map((c) => (
                              <option key={c.id} value={`Trading — ${c.name} (${c.priceLabel})`}>
                                Trading — {c.name} ({c.priceLabel})
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="All Eqawings Services">
                            {services.map((s) => (
                              <option key={s.id} value={s.title}>
                                {s.title}
                              </option>
                            ))}
                          </optgroup>
                          <option value="Multiple Services / General Inquiry">
                            Multiple Services / General Inquiry
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={genName}
                          onChange={(e) => setGenName(e.target.value)}
                          placeholder="Enter your full name"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 ${
                            genErrors.name ? 'border-rose-500' : 'border-slate-300'
                          }`}
                        />
                        {genErrors.name && (
                          <p className="mt-1 text-xs text-rose-600 font-medium">{genErrors.name}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                            Gmail Address <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="email"
                            value={genGmail}
                            onChange={(e) => setGenGmail(e.target.value)}
                            placeholder="yourname@gmail.com"
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 ${
                              genErrors.gmail ? 'border-rose-500' : 'border-slate-300'
                            }`}
                          />
                          {genErrors.gmail && (
                            <p className="mt-1 text-xs text-rose-600 font-medium">{genErrors.gmail}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                            Mobile Number <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="tel"
                            value={genMobile}
                            onChange={(e) => setGenMobile(e.target.value)}
                            placeholder="+91 98765 43210"
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 ${
                              genErrors.mobile ? 'border-rose-500' : 'border-slate-300'
                            }`}
                          />
                          {genErrors.mobile && (
                            <p className="mt-1 text-xs text-rose-600 font-medium">{genErrors.mobile}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          How can we help?{' '}
                          <span className="text-slate-400 font-normal normal-case">(Optional)</span>
                        </label>
                        <textarea
                          rows={3}
                          value={genNote}
                          onChange={(e) => setGenNote(e.target.value)}
                          placeholder="Tell us briefly what you're looking for..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm transition-colors shadow-sm"
                      >
                        <span>Connect With Eqawings</span>
                        <ArrowRight className="w-4 h-4 text-gold-400" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-navy-900">Request Received!</h3>
                    <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                      Thank you, <strong className="text-navy-900">{genSubmitted.name}</strong>. Our{' '}
                      <strong className="text-navy-900">{genSubmitted.service}</strong> team will
                      contact you shortly on{' '}
                      <strong className="text-navy-900">{genSubmitted.gmail}</strong> or{' '}
                      <strong className="text-navy-900">{genSubmitted.mobile}</strong>.
                    </p>
                    <p className="mt-3 text-xs font-mono text-slate-400">
                      Reference ID: {genSubmitted.id}
                    </p>
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setGenSubmitted(null)}
                        className="px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
                      >
                        Send Another Inquiry
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-950 text-slate-300 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5">
              <BrandLogo />
              <p className="mt-3 text-sm text-slate-400 max-w-sm leading-relaxed">
                {siteContent.footerNote}
              </p>
            </div>

            <div className="md:col-span-4">
              <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-300 mb-3">
                Our Services
              </h4>
              <ul className="space-y-2 text-sm">
                {services.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setActiveServiceId(s.id)}
                      className="hover:text-white transition-colors"
                    >
                      {s.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-300 mb-3">
                Navigation
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#top" className="hover:text-white transition-colors">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#about" className="hover:text-white transition-colors">
                    About Eqawings
                  </a>
                </li>
                <li>
                  <a href="#services" className="hover:text-white transition-colors">
                    What We Provide
                  </a>
                </li>
                <li>
                  <a href="#connect" className="hover:text-white transition-colors">
                    Connect With Us
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>&copy; 2026 Eqawings. All rights reserved.</p>
            <p>Trading &bull; Social Media &bull; Education &bull; Books</p>
          </div>
        </div>
      </footer>

      <ServiceModal
        activeServiceId={activeServiceId}
        onSelectService={setActiveServiceId}
        onClose={() => setActiveServiceId(null)}
        onSubmitInquiry={addInquiry}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 pointer-events-none">
          <div className="animate-modal pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl bg-navy-900 text-white text-sm font-medium shadow-xl border border-gold-400/30">
            <span className="w-2 h-2 rounded-full bg-gold-400 shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
};
