import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  PlayCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';

interface CourseSection {
  id: string;
  title: string;
  display_order: number;
}

interface CourseLesson {
  id: string;
  section_id: string;
  title: string;
  description: string | null;
  lesson_type: 'video' | 'zoom_recording' | 'note';
  video_url: string | null;
  notes_url: string | null;
  duration_label: string | null;
}

interface CourseDoubt {
  id: string;
  lesson_title: string | null;
  question: string;
  reply: string | null;
  status: 'open' | 'answered';
  created_at: string;
}

interface ClassroomPayload {
  order: {
    orderCode: string;
    courseId: string;
    courseName: string;
    amountInr: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    paymentId: string;
    date: string;
  };
  access: {
    communityUrl?: string;
    liveClassUrl?: string;
    materialsUrl?: string;
    welcomeNote?: string;
  };
  sections: CourseSection[];
  lessons: CourseLesson[];
  doubts: CourseDoubt[];
}

export const CourseAccessPage: React.FC = () => {
  const { accessToken } = useParams<{ accessToken: string }>();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ClassroomPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'classes' | 'notes' | 'live' | 'doubts'>('classes');
  const [openSectionIds, setOpenSectionIds] = useState<Record<string, boolean>>({});
  const [activeLesson, setActiveLesson] = useState<CourseLesson | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  // Moving anti-piracy forensic watermark position
  const [wmPos, setWmPos] = useState({ top: 18, left: 12 });

  // Ask Your Doubt state
  const [doubtTopic, setDoubtTopic] = useState('General Doubt');
  const [doubtText, setDoubtText] = useState('');
  const [submittingDoubt, setSubmittingDoubt] = useState(false);
  const [doubtMsg, setDoubtMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) {
      setError('Invalid classroom access link.');
      setLoading(false);
      return;
    }

    fetch(`/api/verify-access?token=${encodeURIComponent(accessToken)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.valid) {
          setError(json.error || 'Unable to verify course access.');
        } else {
          const payload = json as ClassroomPayload;
          setData(payload);
          const openMap: Record<string, boolean> = {};
          payload.sections.forEach((s) => {
            openMap[s.id] = true;
          });
          setOpenSectionIds(openMap);
          const firstVideo = payload.lessons.find((l) => l.video_url);
          if (firstVideo) setActiveLesson(firstVideo);
        }
      })
      .catch(() => setError('Unable to connect to classroom server.'))
      .finally(() => setLoading(false));
  }, [accessToken]);

  // Anti-piracy: move forensic watermark every 7 seconds + deter Save/View-Source shortcuts
  useEffect(() => {
    const interval = window.setInterval(() => {
      setWmPos({
        top: 12 + Math.floor(Math.random() * 68),
        left: 8 + Math.floor(Math.random() * 58),
      });
    }, 7000);

    const blockKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['s', 'u', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', blockKeys);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', blockKeys);
    };
  }, []);

  const handleToggleComplete = (lessonId: string) => {
    setCompletedIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const handleDoubtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || doubtText.trim().length < 3) return;
    setSubmittingDoubt(true);
    setDoubtMsg(null);
    try {
      const res = await fetch('/api/submit-doubt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken,
          lessonTitle: doubtTopic,
          question: doubtText.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok && json.doubt) {
        setData((prev) =>
          prev ? { ...prev, doubts: [json.doubt as CourseDoubt, ...prev.doubts] } : prev
        );
        setDoubtText('');
        setDoubtMsg('Your doubt has been sent to your mentor!');
      } else {
        setDoubtMsg(json.error || 'Could not submit doubt.');
      }
    } finally {
      setSubmittingDoubt(false);
    }
  };

  const renderProtectedPlayer = (lesson: CourseLesson) => {
    const url = (lesson.video_url || '').trim();
    const isDirectVideo = /\.(mp4|webm|m3u8)(\?.*)?$/i.test(url);

    return (
      <div
        className="relative rounded-2xl overflow-hidden bg-black border border-white/15 aspect-video select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        {isDirectVideo ? (
          <video
            key={lesson.id}
            src={url}
            controls
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            className="w-full h-full object-contain"
          />
        ) : (
          <iframe
            key={lesson.id}
            src={url}
            title={lesson.title}
            allow="autoplay; fullscreen; encrypted-media"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        )}

        {/* Dynamic Moving Anti-Piracy Forensic Watermark */}
        {data && (
          <div
            style={{ top: `${wmPos.top}%`, left: `${wmPos.left}%` }}
            className="pointer-events-none select-none absolute z-20 transition-all duration-1000 px-2.5 py-1 rounded bg-black/35 text-white/45 text-[10px] sm:text-xs font-mono tracking-wide"
          >
            {data.order.customerName} &bull; {data.order.customerPhone} &bull;{' '}
            {data.order.orderCode}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 text-white flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 animate-spin text-gold-400" />
        <p className="text-sm text-slate-300">Loading your Eqawings Classroom...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-navy-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white text-navy-900 p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">Classroom Access Restricted</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link
            to="/trading"
            className="inline-flex px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold"
          >
            Browse Trading Courses
          </Link>
        </div>
      </div>
    );
  }

  const totalLessons = data.lessons.length;
  const progressPct =
    totalLessons > 0 ? Math.round((completedIds.length / totalLessons) * 100) : 0;
  const noteLessons = data.lessons.filter((l) => l.notes_url || l.lesson_type === 'note');

  return (
    <div
      className="min-h-screen bg-slate-950 text-white select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Course Classroom Header */}
      <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="shrink-0">
              <BrandLogo compact />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-white truncate">
                  {data.order.courseName}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
                  <ShieldCheck className="w-3 h-3" /> Verified Student
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {data.order.customerName} &bull; {data.order.orderCode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {data.access.liveClassUrl && (
              <a
                href={data.access.liveClassUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span>Join Zoom Live</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Course Welcome & Progress Strip */}
        <div className="rounded-2xl bg-navy-900 border border-white/10 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Eqawings Classroom &bull; Content Protected
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white">{data.order.courseName}</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              {data.access.welcomeNote}
            </p>
          </div>
          <div className="min-w-[200px] space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Course Progress</span>
              <span className="font-bold text-gold-300">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gold-400 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              {completedIds.length} of {totalLessons} lectures completed
            </p>
          </div>
        </div>

        {/* Classroom Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {(
            [
              ['classes', 'Classes & Sections', PlayCircle],
              ['notes', `Notes & PDFs (${noteLessons.length})`, FileText],
              ['live', 'Live Class (Zoom)', Video],
              ['doubts', `Ask Your Doubt (${data.doubts.length})`, HelpCircle],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors min-h-[42px] ${
                activeTab === key
                  ? 'bg-gold-400 text-navy-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: CLASSES & SECTIONS */}
        {activeTab === 'classes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Protected Video Player */}
            <div className="lg:col-span-8 space-y-4">
              {activeLesson && activeLesson.video_url ? (
                <>
                  {renderProtectedPlayer(activeLesson)}
                  <div className="rounded-2xl bg-navy-900 border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300">
                        <Lock className="w-3 h-3" />
                        {activeLesson.lesson_type === 'zoom_recording'
                          ? 'Auto-Synced Zoom Recording'
                          : 'Protected Course Lecture'}
                      </span>
                      <h2 className="text-lg font-bold text-white mt-1">{activeLesson.title}</h2>
                      {activeLesson.description && (
                        <p className="text-xs sm:text-sm text-slate-300 mt-1">
                          {activeLesson.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(activeLesson.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold ${
                          completedIds.includes(activeLesson.id)
                            ? 'bg-emerald-500 text-navy-950'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {completedIds.includes(activeLesson.id) ? 'Completed' : 'Mark Complete'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDoubtTopic(activeLesson.title);
                          setActiveTab('doubts');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-400/15 text-gold-300 hover:bg-gold-400/25 text-xs font-bold"
                      >
                        <HelpCircle className="w-4 h-4" />
                        <span>Ask Doubt</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl bg-navy-900 border border-white/10 p-10 text-center space-y-3">
                  <PlayCircle className="w-10 h-10 text-gold-400 mx-auto" />
                  <h2 className="text-lg font-bold">Recorded Lectures Appear Here</h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
                    Select any lecture from the course sections on the right, or join your live
                    Zoom class — completed Zoom recordings automatically sync here.
                  </p>
                </div>
              )}
            </div>

            {/* Course Sections & Lectures Sidebar */}
            <div className="lg:col-span-4 space-y-3">
              {data.sections.map((sec) => {
                const secLessons = data.lessons.filter((l) => l.section_id === sec.id);
                const isOpen = openSectionIds[sec.id] ?? true;
                return (
                  <div
                    key={sec.id}
                    className="rounded-2xl bg-navy-900 border border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenSectionIds((prev) => ({ ...prev, [sec.id]: !isOpen }))
                      }
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left bg-white/5 hover:bg-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white truncate">
                          {sec.title}
                        </p>
                        <p className="text-[11px] text-slate-400">{secLessons.length} items</p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-white/5">
                        {secLessons.length === 0 ? (
                          <p className="px-4 py-3 text-xs text-slate-400">
                            Upcoming classes &amp; Zoom recordings will appear here automatically.
                          </p>
                        ) : (
                          secLessons.map((lesson) => {
                            const isSelected = activeLesson?.id === lesson.id;
                            const isDone = completedIds.includes(lesson.id);
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => setActiveLesson(lesson)}
                                className={`w-full px-4 py-3 flex items-start gap-3 text-left transition-colors ${
                                  isSelected ? 'bg-gold-400/15' : 'hover:bg-white/5'
                                }`}
                              >
                                <span className="mt-0.5 shrink-0">
                                  {isDone ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                  ) : (
                                    <PlayCircle
                                      className={`w-4 h-4 ${
                                        isSelected ? 'text-gold-400' : 'text-slate-400'
                                      }`}
                                    />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs sm:text-sm font-semibold text-white">
                                    {lesson.title}
                                  </p>
                                  <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5">
                                    <Clock className="w-3 h-3" />
                                    {lesson.duration_label || 'Lecture'}
                                  </p>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: NOTES & STUDY MATERIAL */}
        {activeTab === 'notes' && (
          <div className="space-y-4">
            {data.access.materialsUrl && (
              <div className="rounded-2xl bg-navy-900 border border-gold-400/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-6 h-6 text-gold-400 shrink-0" />
                  <div>
                    <h3 className="text-base font-bold">Complete Practice Question Bank &amp; Notes</h3>
                    <p className="text-xs text-slate-300">
                      Official study materials &amp; practice sets for {data.order.courseName}
                    </p>
                  </div>
                </div>
                <a
                  href={data.access.materialsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-400 text-navy-950 text-xs font-bold shrink-0"
                >
                  <span>Open Study Materials</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}

            {noteLessons.length === 0 ? (
              <div className="rounded-2xl bg-navy-900 border border-white/10 p-8 text-center">
                <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold">Class Notes Appear Here</p>
                <p className="text-xs text-slate-400 mt-1">
                  Chapter-wise PDFs and lecture notes uploaded by your mentor will show up here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {noteLessons.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl bg-navy-900 border border-white/10 p-5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-white">{n.title}</h4>
                      {n.description && (
                        <p className="text-xs text-slate-400 mt-1">{n.description}</p>
                      )}
                    </div>
                    {n.notes_url && (
                      <a
                        href={n.notes_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-gold-400 hover:text-navy-950 text-xs font-bold shrink-0"
                      >
                        Open Note
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LIVE CLASS (ZOOM REDIRECT) */}
        {activeTab === 'live' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-navy-900 border border-white/10 p-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 text-red-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Live Interactive Zoom Classroom
              </div>
              <h2 className="text-xl font-bold">Join Live Class on Zoom</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Click below to redirect directly to your live Zoom session. Once the live class
                ends, the recorded lecture automatically syncs into your{' '}
                <strong>Classes &amp; Sections</strong> tab.
              </p>
              {data.access.liveClassUrl ? (
                <a
                  href={data.access.liveClassUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm"
                >
                  <Video className="w-4 h-4" />
                  <span>Open Zoom Live Class</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/20 p-3 rounded-xl">
                  Zoom live class link will be activated here before your scheduled batch time.
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-navy-900 border border-white/10 p-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/15 text-gold-300 text-xs font-bold">
                <Users className="w-3.5 h-3.5" />
                Student Community
              </div>
              <h2 className="text-xl font-bold">Mentorship &amp; Announcements Group</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Get daily class timings, live market alerts, and direct mentor updates in the
                private student group.
              </p>
              {data.access.communityUrl ? (
                <a
                  href={data.access.communityUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-bold text-sm"
                >
                  <span>Join Private Community</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <p className="text-xs text-slate-400">
                  Community invite link will be posted here by your mentor.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ASK YOUR DOUBT */}
        {activeTab === 'doubts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleDoubtSubmit}
              className="lg:col-span-5 rounded-2xl bg-navy-900 border border-white/10 p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-gold-400" />
                <h2 className="text-base font-bold">Ask Your Doubt</h2>
              </div>
              <p className="text-xs text-slate-300">
                Stuck on a trading concept, chart pattern, or practice question? Ask directly and
                get a mentor reply right here.
              </p>

              {doubtMsg && (
                <p className="p-3 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-semibold">
                  {doubtMsg}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                  Topic / Lecture
                </label>
                <input
                  type="text"
                  value={doubtTopic}
                  onChange={(e) => setDoubtTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm text-white select-text"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                  Your Question *
                </label>
                <textarea
                  rows={4}
                  required
                  value={doubtText}
                  onChange={(e) => setDoubtText(e.target.value)}
                  placeholder="Describe your doubt clearly..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm text-white select-text"
                />
              </div>

              <button
                type="submit"
                disabled={submittingDoubt}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-bold text-sm"
              >
                <Send className="w-4 h-4" />
                <span>{submittingDoubt ? 'Sending...' : 'Submit Doubt'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Your Doubts &amp; Mentor Replies
              </h3>
              {data.doubts.length === 0 ? (
                <div className="rounded-2xl bg-navy-900 border border-white/10 p-8 text-center text-xs text-slate-400">
                  No doubts asked yet. Submit your first question on the left!
                </div>
              ) : (
                data.doubts.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-navy-900 border border-white/10 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-gold-300">
                        {d.lesson_title || 'General Doubt'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          d.status === 'answered'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <p className="text-sm text-white">{d.question}</p>
                    {d.reply && (
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs sm:text-sm text-emerald-100">
                        <strong className="text-emerald-300 block text-xs mb-1">
                          Mentor Reply:
                        </strong>
                        {d.reply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
