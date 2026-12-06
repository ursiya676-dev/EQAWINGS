import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Loader2, Plus, Send, Video } from 'lucide-react';
import { TRADING_COURSES } from '../../data/services';
import { supabase } from '../../lib/supabase';

interface DbSection {
  id: string;
  course_id: string;
  title: string;
  display_order: number;
}

interface DbLesson {
  id: string;
  section_id: string;
  title: string;
  lesson_type: string;
  video_url: string | null;
  notes_url: string | null;
  duration_label: string | null;
}

interface DbDoubt {
  id: string;
  course_id: string;
  student_name: string;
  student_email: string;
  lesson_title: string | null;
  question: string;
  reply: string | null;
  status: 'open' | 'answered';
  created_at: string;
}

export const ClassroomAdminPage: React.FC = () => {
  const [courseId, setCourseId] = useState('eqafinity');
  const [tab, setTab] = useState<'lessons' | 'doubts' | 'zoom'>('lessons');
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState<DbSection[]>([]);
  const [lessons, setLessons] = useState<DbLesson[]>([]);
  const [doubts, setDoubts] = useState<DbDoubt[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Lesson form
  const [sectionId, setSectionId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonType, setLessonType] = useState<'video' | 'zoom_recording' | 'note'>('video');
  const [videoUrl, setVideoUrl] = useState('');
  const [notesUrl, setNotesUrl] = useState('');
  const [duration, setDuration] = useState('45 min');

  // Doubt replies
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [secRes, lesRes, doubtRes] = await Promise.all([
      supabase
        .from('course_sections')
        .select('*')
        .eq('course_id', courseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('course_lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('course_doubts')
        .select('*')
        .eq('course_id', courseId)
        .order('created_at', { ascending: false }),
    ]);

    const secList = (secRes.data as DbSection[]) || [];
    setSections(secList);
    if (secList.length > 0) setSectionId((prev) => prev || secList[0].id);
    setLessons((lesRes.data as DbLesson[]) || []);
    setDoubts((doubtRes.data as DbDoubt[]) || []);
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    setSectionId('');
    loadData();
  }, [loadData]);

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !sectionId || !lessonTitle.trim()) return;
    const { error } = await supabase.from('course_lessons').insert({
      course_id: courseId,
      section_id: sectionId,
      title: lessonTitle.trim(),
      lesson_type: lessonType,
      video_url: videoUrl.trim() || null,
      notes_url: notesUrl.trim() || null,
      duration_label: duration.trim() || '45 min',
      display_order: lessons.length + 1,
    });
    if (!error) {
      setLessonTitle('');
      setVideoUrl('');
      setNotesUrl('');
      setNotice('Lecture / Note added to student classroom!');
      window.setTimeout(() => setNotice(null), 3000);
      loadData();
    }
  };

  const handleReplyDoubt = async (doubtId: string) => {
    if (!supabase) return;
    const reply = (replyDrafts[doubtId] || '').trim();
    if (!reply) return;
    const { error } = await supabase
      .from('course_doubts')
      .update({ reply, status: 'answered', replied_at: new Date().toISOString() })
      .eq('id', doubtId);
    if (!error) {
      setNotice('Reply sent to student!');
      window.setTimeout(() => setNotice(null), 3000);
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold min-h-[44px]"
          >
            {TRADING_COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.priceLabel})
              </option>
            ))}
          </select>

          {(
            [
              ['lessons', 'Lectures & Notes', BookOpen],
              ['doubts', `Student Doubts (${doubts.filter((d) => d.status === 'open').length})`, HelpCircle],
              ['zoom', 'Zoom Auto-Sync Setup', Video],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[42px] ${
                tab === key
                  ? 'bg-navy-900 text-white dark:bg-gold-400 dark:text-navy-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {notice && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {notice}
          </span>
        )}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        </div>
      ) : tab === 'lessons' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddLesson}
            className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h3 className="text-base font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-gold-500" />
              Add Recorded Class or Note
            </h3>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Course Section
              </label>
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Lecture / Note Title *
              </label>
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="e.g., Lecture 1 — Price Action & Market Structure"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Type
                </label>
                <select
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value as 'video' | 'zoom_recording' | 'note')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="video">Protected Video</option>
                  <option value="zoom_recording">Zoom Recording</option>
                  <option value="note">PDF / Study Note</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Duration
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Protected Video Embed URL (Cloudflare Stream / Bunny Stream / Vimeo Private)
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://iframe.videodelivery.net/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                PDF / Notes Link (Optional)
              </label>
              <input
                type="url"
                value={notesUrl}
                onChange={(e) => setNotesUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-bold"
            >
              Publish to Classroom
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {sections.map((sec) => {
              const items = lessons.filter((l) => l.section_id === sec.id);
              return (
                <div
                  key={sec.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5"
                >
                  <h4 className="text-sm font-bold">{sec.title}</h4>
                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 mt-2">No lectures added in this section yet.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {items.map((l) => (
                        <li
                          key={l.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold">{l.title}</span>
                          <span className="text-slate-400 capitalize">{l.lesson_type.replace('_', ' ')}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'doubts' ? (
        <div className="space-y-4">
          {doubts.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No student doubts for this course yet.
            </div>
          ) : (
            doubts.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{d.student_name}</p>
                    <p className="text-xs text-slate-500">
                      {d.student_email} &bull; {d.lesson_title || 'General'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                      d.status === 'answered'
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-amber-500/15 text-amber-600'
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
                <p className="text-sm">{d.question}</p>
                {d.reply ? (
                  <p className="p-3 rounded-xl bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-200">
                    <strong>Replied:</strong> {d.reply}
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[d.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                      }
                      placeholder="Write mentor reply..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleReplyDoubt(d.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-bold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-w-3xl">
          <h3 className="text-base font-bold">Automatic Zoom Live Class &rarr; Recorded Sync</h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            When your Zoom live class finishes (with Zoom Cloud Recording enabled), Zoom will
            automatically notify your Eqawings Worker and publish the recording straight into the
            course&apos;s <strong>Recorded Live Classes (Zoom)</strong> section!
          </p>
          <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs space-y-2">
            <p className="font-bold">1. Zoom App Marketplace Webhook Endpoint URL:</p>
            <code className="block p-2 rounded bg-white dark:bg-slate-900 font-mono break-all">
              {window.location.origin}/api/zoom-webhook
            </code>
            <p className="font-bold pt-2">2. Event to subscribe in Zoom:</p>
            <code>recording.completed</code>
            <p className="font-bold pt-2">3. Secret Token in Cloudflare Settings &rarr; Variables:</p>
            <code>ZOOM_WEBHOOK_SECRET_TOKEN</code>
            <p className="pt-2 text-slate-500">
              Tip: Include the course name in your Zoom meeting title (e.g.{' '}
              <strong>&quot;EQAFINITY PRO — Live Market Session&quot;</strong>) so the webhook
              auto-routes the recording to the exact course!
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
