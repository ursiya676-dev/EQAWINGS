import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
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
              <a href="#provide" className="hover:text-white transition-colors">
                What We Provide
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
                href="#provide"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                What We Provide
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
                  title: 'Built for Long-T
