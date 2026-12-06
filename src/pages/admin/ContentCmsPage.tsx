import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, FileEdit, Globe, Layers, Loader2, Megaphone, Upload } from 'lucide-react';
import { DEFAULT_SITE_CONTENT, TRADING_COURSES } from '../../data/services';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DbService {
  id: string;
  slug: string;
  category_label: string;
  title: string;
  tagline: string;
  summary: string;
  image_url: string;
  is_published: boolean;
}

export const ContentCmsPage: React.FC = () => {
  const { user } = useAuth();
  const [section, setSection] = useState<'homepage' | 'services' | 'banners' | 'contact' | 'payments'>('homepage');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [heroBadge, setHeroBadge] = useState(DEFAULT_SITE_CONTENT.heroBadge);
  const [heroHeadline, setHeroHeadline] = useState(DEFAULT_SITE_CONTENT.heroHeadline);
  const [heroDescription, setHeroDescription] = useState(DEFAULT_SITE_CONTENT.heroDescription);

  const [contactEmail, setContactEmail] = useState(DEFAULT_SITE_CONTENT.contactEmail);
  const [responseWindow, setResponseWindow] = useState(DEFAULT_SITE_CONTENT.responseWindow);
  const [footerNote, setFooterNote] = useState(DEFAULT_SITE_CONTENT.footerNote);
  const [whatsappNumber, setWhatsappNumber] = useState('917870198232');

  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerText, setBannerText] = useState('');
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [upiId, setUpiId] = useState('');
  const [linkEqafinity, setLinkEqafinity] = useState('');
  const [linkEqafinityPro, setLinkEqafinityPro] = useState('');
  const [linkScalping, setLinkScalping] = useState('');
  const [linkInvestero, setLinkInvestero] = useState('');
  const [selectedAccessCourse, setSelectedAccessCourse] = useState('eqafinity');
  const [accessMap, setAccessMap] = useState<
    Record<string, { communityUrl: string; liveClassUrl: string; materialsUrl: string; welcomeNote: string }>
  >({});

  const [services, setServices] = useState<DbService[]>([]);

  const loadCms = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: cmsRows }, { data: svcRows }] = await Promise.all([
      supabase.from('website_content').select('*'),
      supabase.from('services').select('*').order('display_order', { ascending: true }),
    ]);

    (cmsRows || []).forEach((row) => {
      const c = (row.content || {}) as Record<string, unknown>;
      if (row.section_key === 'homepage_hero') {
        if (typeof c.badge === 'string') setHeroBadge(c.badge);
        if (typeof c.headline === 'string') setHeroHeadline(c.headline);
        if (typeof c.description === 'string') setHeroDescription(c.description);
      } else if (row.section_key === 'contact_footer') {
        if (typeof c.contactEmail === 'string') setContactEmail(c.contactEmail);
        if (typeof c.responseWindow === 'string') setResponseWindow(c.responseWindow);
        if (typeof c.footerNote === 'string') setFooterNote(c.footerNote);
        if (typeof c.whatsappNumber === 'string') setWhatsappNumber(c.whatsappNumber);
      } else if (row.section_key === 'announcement_banner') {
        setBannerEnabled(Boolean(c.enabled));
        if (typeof c.text === 'string') setBannerText(c.text);
      } else if (row.section_key === 'payment_settings') {
        if (typeof c.razorpayKeyId === 'string') setRazorpayKeyId(c.razorpayKeyId);
        if (typeof c.upiId === 'string') setUpiId(c.upiId);
        const links = (c.courseLinks || {}) as Record<string, string>;
        if (typeof links['eqafinity'] === 'string') setLinkEqafinity(links['eqafinity']);
        if (typeof links['eqafinity-pro'] === 'string') setLinkEqafinityPro(links['eqafinity-pro']);
        if (typeof links['scalping-masterpro'] === 'string') setLinkScalping(links['scalping-masterpro']);
        if (typeof links['investero'] === 'string') setLinkInvestero(links['investero']);
      } else if (row.section_key === 'course_access_links') {
        setAccessMap((c as Record<string, { communityUrl: string; liveClassUrl: string; materialsUrl: string; welcomeNote: string }>) || {});
      }
    });

    setServices((svcRows as DbService[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCms();
  }, [loadCms]);

  const showSaved = (msg: string) => {
    setSavedMsg(msg);
    window.setTimeout(() => setSavedMsg(null), 3500);
  };

  const upsertContentBlock = async (sectionKey: string, title: string, content: Record<string, unknown>, isPublished = true) => {
    if (!supabase) return;
    setSaving(true);
    setError(null);
    const { error: upErr } = await supabase.from('website_content').upsert(
      {
        section_key: sectionKey,
        title,
        content,
        is_published: isPublished,
        updated_by: user?.id,
      },
      { onConflict: 'section_key' }
    );
    if (upErr) setError(upErr.message);
    else showSaved('Published live to public website!');
    setSaving(false);
  };

  const handleImageUpload = async (service: DbService, file: File) => {
    if (!supabase) return;
    setError(null);
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `services/${service.slug}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('eqawings-media')
      .upload(path, file, { upsert: true });

    if (upErr) {
      setError(`Upload failed: ${upErr.message}`);
      return;
    }

    const { data } = supabase.storage.from('eqawings-media').getPublicUrl(path);
    await supabase.from('services').update({ image_url: data.publicUrl }).eq('id', service.id);
    showSaved(`Updated image for ${service.title}`);
    loadCms();
  };

  const handleUpdateService = async (service: DbService) => {
    if (!supabase) return;
    const { error: upErr } = await supabase
      .from('services')
      .update({
        title: service.title,
        tagline: service.tagline,
        summary: service.summary,
        is_published: service.is_published,
      })
      .eq('id', service.id);
    if (upErr) setError(upErr.message);
    else showSaved(`Saved ${service.title}`);
  };

  if (loading) {
    return (
      <div className="py-14 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['homepage', 'Homepage & Hero', Globe],
              ['services', `Services (${services.length})`, Layers],
              ['banners', 'Announcement Banner', Megaphone],
              ['contact', 'Contact & Footer', FileEdit],
              ['payments', 'Course Access Links', CreditCard],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[42px] ${
                section === key
                  ? 'bg-navy-900 text-white dark:bg-gold-400 dark:text-navy-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {savedMsg && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </span>
        )}
      </div>

      {section === 'homepage' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertContentBlock('homepage_hero', 'Homepage Hero', {
              badge: heroBadge,
              headline: heroHeadline,
              description: heroDescription,
            });
          }}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 max-w-3xl"
        >
          <h3 className="text-base font-bold">Homepage Hero Content (Live Sync)</h3>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Hero Badge
            </label>
            <input
              type="text"
              value={heroBadge}
              onChange={(e) => setHeroBadge(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={heroHeadline}
              onChange={(e) => setHeroHeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Hero Description
            </label>
            <textarea
              rows={3}
              value={heroDescription}
              onChange={(e) => setHeroDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
          >
            {saving ? 'Publishing...' : 'Publish to Live Website'}
          </button>
        </form>
      )}

      {section === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {services.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex gap-4">
                <img
                  src={s.image_url || '/images/trading.jpg'}
                  alt={s.title}
                  className="w-24 h-20 rounded-xl object-cover shrink-0 bg-navy-900"
                />
                <div className="flex-1 space-y-2 min-w-0">
                  <input
                    type="text"
                    value={s.title}
                    onChange={(e) =>
                      setServices((prev) =>
                        prev.map((item) =>
                          item.id === s.id ? { ...item, title: e.target.value } : item
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-600 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload New Image</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(s, file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <textarea
                rows={2}
                value={s.summary}
                onChange={(e) =>
                  setServices((prev) =>
                    prev.map((item) =>
                      item.id === s.id ? { ...item, summary: e.target.value } : item
                    )
                  )
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
              />
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={s.is_published}
                    onChange={(e) =>
                      setServices((prev) =>
                        prev.map((item) =>
                          item.id === s.id ? { ...item, is_published: e.target.checked } : item
                        )
                      )
                    }
                  />
                  <span>Published on Website</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleUpdateService(s)}
                  className="px-3.5 py-1.5 rounded-lg bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  Save Service
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'banners' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertContentBlock('announcement_banner', 'Top Announcement Banner', {
              enabled: bannerEnabled,
              text: bannerText,
            });
          }}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 max-w-3xl"
        >
          <h3 className="text-base font-bold">Top Website Announcement Banner</h3>
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={bannerEnabled}
              onChange={(e) => setBannerEnabled(e.target.checked)}
            />
            <span>Display announcement bar on public homepage</span>
          </label>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Banner Text
            </label>
            <input
              type="text"
              value={bannerText}
              onChange={(e) => setBannerText(e.target.value)}
              placeholder="e.g., New Trading Workshop Batch Open — Connect Now"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
          >
            {saving ? 'Saving...' : 'Update Banner'}
          </button>
        </form>
      )}

      {section === 'contact' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertContentBlock('contact_footer', 'Contact & Footer', {
              contactEmail,
              responseWindow,
              footerNote,
              whatsappNumber,
            });
          }}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 max-w-3xl"
        >
          <h3 className="text-base font-bold">Contact &amp; Footer Content</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Public Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Response Window
              </label>
              <input
                type="text"
                value={responseWindow}
                onChange={(e) => setResponseWindow(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              WhatsApp Number (with Country Code, e.g. 919876543210)
            </label>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="917870198232"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Footer Description
            </label>
            <textarea
              rows={2}
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
          >
            {saving ? 'Publishing...' : 'Publish Contact & Footer'}
          </button>
        </form>
      )}
      {section === 'payments' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertContentBlock('course_access_links', 'Private Course Access Links', accessMap, false);
          }}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 max-w-3xl"
        >
          <div>
            <h3 className="text-base font-bold">Automatic Post-Payment Course Access Links</h3>
            <p className="text-xs text-slate-500 mt-1">
              These links stay completely private and are unlocked automatically on <code>/access/&lt;token&gt;</code> ONLY after Razorpay payment signature verification succeeds.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Select Course
            </label>
            <select
              value={selectedAccessCourse}
              onChange={(e) => setSelectedAccessCourse(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold"
            >
              {TRADING_COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.priceLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              WhatsApp / Telegram Mentorship Group Link
            </label>
            <input
              type="url"
              value={accessMap[selectedAccessCourse]?.communityUrl || ''}
              onChange={(e) =>
                setAccessMap((prev) => ({
                  ...prev,
                  [selectedAccessCourse]: {
                    communityUrl: e.target.value,
                    liveClassUrl: prev[selectedAccessCourse]?.liveClassUrl || '',
                    materialsUrl: prev[selectedAccessCourse]?.materialsUrl || '',
                    welcomeNote: prev[selectedAccessCourse]?.welcomeNote || '',
                  },
                }))
              }
              placeholder="https://chat.whatsapp.com/... or https://t.me/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Live Class Room Link (Zoom / Google Meet)
            </label>
            <input
              type="url"
              value={accessMap[selectedAccessCourse]?.liveClassUrl || ''}
              onChange={(e) =>
                setAccessMap((prev) => ({
                  ...prev,
                  [selectedAccessCourse]: {
                    communityUrl: prev[selectedAccessCourse]?.communityUrl || '',
                    liveClassUrl: e.target.value,
                    materialsUrl: prev[selectedAccessCourse]?.materialsUrl || '',
                    welcomeNote: prev[selectedAccessCourse]?.welcomeNote || '',
                  },
                }))
              }
              placeholder="https://meet.google.com/... or https://zoom.us/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Study Material / Practice Questions Link (Google Drive / Portal)
            </label>
            <input
              type="url"
              value={accessMap[selectedAccessCourse]?.materialsUrl || ''}
              onChange={(e) =>
                setAccessMap((prev) => ({
                  ...prev,
                  [selectedAccessCourse]: {
                    communityUrl: prev[selectedAccessCourse]?.communityUrl || '',
                    liveClassUrl: prev[selectedAccessCourse]?.liveClassUrl || '',
                    materialsUrl: e.target.value,
                    welcomeNote: prev[selectedAccessCourse]?.welcomeNote || '',
                  },
                }))
              }
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Welcome Message
            </label>
            <textarea
              rows={2}
              value={accessMap[selectedAccessCourse]?.welcomeNote || ''}
              onChange={(e) =>
                setAccessMap((prev) => ({
                  ...prev,
                  [selectedAccessCourse]: {
                    communityUrl: prev[selectedAccessCourse]?.communityUrl || '',
                    liveClassUrl: prev[selectedAccessCourse]?.liveClassUrl || '',
                    materialsUrl: prev[selectedAccessCourse]?.materialsUrl || '',
                    welcomeNote: e.target.value,
                  },
                }))
              }
              placeholder="Welcome message shown on the student access portal..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
          >
            {saving ? 'Saving...' : 'Save Private Course Access Links'}
          </button>
        </form>
      )}
    </div>
  );
};
