-- ============================================================================
-- Eqawings Platform — Migration 007: LMS Classroom, Doubts & Zoom Auto-Sync
-- ============================================================================

-- 1. Course Sections (Modules inside each course)
CREATE TABLE IF NOT EXISTS public.course_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id TEXT NOT NULL,
  title TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Course Lessons (Recorded Videos, Auto-Synced Zoom Recordings & Notes)
CREATE TABLE IF NOT EXISTS public.course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id TEXT NOT NULL,
  section_id UUID NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  lesson_type TEXT NOT NULL DEFAULT 'video' CHECK (lesson_type IN ('video', 'zoom_recording', 'note')),
  video_url TEXT,
  notes_url TEXT,
  duration_label TEXT DEFAULT '45 min',
  zoom_meeting_id TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Student Doubts ("Ask Your Doubt" inside Classroom)
CREATE TABLE IF NOT EXISTS public.course_doubts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id TEXT NOT NULL,
  order_code TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  lesson_title TEXT,
  question TEXT NOT NULL CHECK (char_length(trim(question)) >= 3),
  reply TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered')),
  replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_course_sections_course ON public.course_sections(course_id, display_order);
CREATE INDEX IF NOT EXISTS idx_course_lessons_course ON public.course_lessons(course_id, display_order);
CREATE INDEX IF NOT EXISTS idx_course_doubts_course ON public.course_doubts(course_id, created_at DESC);

-- Enable Strict RLS (ZERO direct public/anon access — students only read via verified Worker token)
ALTER TABLE public.course_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_doubts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "course_sections_staff_all" ON public.course_sections;
CREATE POLICY "course_sections_staff_all" ON public.course_sections
  FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "course_lessons_staff_all" ON public.course_lessons;
CREATE POLICY "course_lessons_staff_all" ON public.course_lessons
  FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "course_doubts_staff_all" ON public.course_doubts;
CREATE POLICY "course_doubts_staff_all" ON public.course_doubts
  FOR ALL TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_sections, public.course_lessons, public.course_doubts TO authenticated;

-- Seed default Classroom Sections for all 5 Trading Courses (only if empty)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.course_sections LIMIT 1) THEN
    INSERT INTO public.course_sections (course_id, title, display_order) VALUES
      ('free-class', 'Section 1: Trading Basics & Market Reality', 1),
      ('free-class', 'Recorded Live Classes (Zoom)', 2),

      ('eqafinity', 'Section 1: Technical Analysis Foundations', 1),
      ('eqafinity', 'Section 2: Fundamental Analysis & All Markets', 2),
      ('eqafinity', 'Section 3: Trading Theories & 2,000+ Practice Questions', 3),
      ('eqafinity', 'Recorded Live Classes (Zoom)', 4),

      ('eqafinity-pro', 'Section 1: Advanced Market Structure & Live Trade Breakdown', 1),
      ('eqafinity-pro', 'Section 2: Build Your Own Theory & Strategy', 2),
      ('eqafinity-pro', 'Section 3: 5,000+ Practice Questions Bank', 3),
      ('eqafinity-pro', 'Recorded Live Classes (Zoom)', 4),

      ('scalping-masterpro', 'Section 1: Mechanism of the Market', 1),
      ('scalping-masterpro', 'Section 2: Building Your Own Scalping System', 2),
      ('scalping-masterpro', 'Recorded 1-to-1 Live Sessions (Zoom)', 3),

      ('investero', 'Section 1: Wealth Building & Compounding Frameworks', 1),
      ('investero', 'Section 2: Long-Term Portfolio Strategy', 2),
      ('investero', 'Recorded Live Classes (Zoom)', 3);
  END IF;
END $$;
