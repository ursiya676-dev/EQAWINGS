import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Check,
  FileText,
  GraduationCap,
  Layers,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { WhatsAppWidget } from '../../components/public/WhatsAppWidget';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';

type ExamKey = 'cuet' | 'neet' | 'jee' | 'boards';
type ResourceKey = 'notes' | 'short-notes' | 'physics-formulas';

const EXAM_TRACKS: Record<
  ExamKey,
  {
    name: string;
    tagline: string;
    highlights: string[];
    subPrograms?: { title: string; subtitle: string; points: string[] }[];
  }
> = {
  cuet: {
    name: 'CUET',
    tagline: 'Structured preparation for central & top Indian universities.',
    highlights: [
      'Complete Language, Domain Subjects & General Test coverage',
      'NTA-pattern CBT mock tests with detailed performance review',
      '1-on-1 university & preference-sheet counseling',
    ],
    subPrograms: [
      {
        title: 'CUET UG',
        subtitle: 'For Class 12 students targeting DU, BHU, JNU & Central Universities',
        points: [
          'NCERT-aligned Domain Subjects (Science, Commerce & Humanities)',
          'English / Hindi Language & General Test mastery',
          'Full-length NTA pattern CBT mocks & PYQ analysis',
        ],
      },
      {
        title: 'CUET PG',
        subtitle: 'For graduates targeting top Master’s programs across India',
        points: [
          'Subject-specific postgraduate syllabus & deep concept lectures',
          'High-yield question banks & timed test series',
          'Dedicated doubt clearing & exam strategy mentorship',
        ],
      },
    ],
  },
  neet: {
    name: 'NEET',
    tagline: 'NCERT-first medical entrance preparation built for high accuracy & speed.',
    highlights: [
      'Biology line-by-line NCERT mastery with diagram & assertion drills',
      'High-scoring Organic, Inorganic & Physical Chemistry frameworks',
      'Physics numerical solving shortcuts & full 720-mark mock tests',
      'Weekly error-analysis & rank-improvement mentorship',
    ],
  },
  jee: {
    name: 'JEE',
    tagline: 'Concept-deep problem solving for JEE Main & JEE Advanced.',
    highlights: [
      'Physics, Chemistry & Mathematics from fundamentals to advanced level',
      'Multi-concept PYQ archives & daily practice problems (DPPs)',
      'Speed-accuracy drills for NTA computer-based tests',
      'Dedicated doubt solving & revision roadmaps',
    ],
  },
  boards: {
    name: 'Boards',
    tagline: 'Score 95%+ in Class 10 & Class 12 CBSE / State Board examinations.',
    highlights: [
      'Complete NCERT chapter explanations & step-by-step derivations',
      'Board-style answer writing & presentation workshops',
      'Previous 10 years solved board papers & sample tests',
      'Pre-board revision marathons & regular parent/student feedback',
    ],
  },
};

const RESOURCES: Record<
  ResourceKey,
  {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    items: { name: string; tag: string; desc: string }[];
  }
> = {
  notes: {
    title: 'Notes',
    subtitle: 'Detailed chapter-wise study notes crafted for conceptual clarity.',
    icon: <BookOpen className="w-5 h-5" />,
    items: [
      {
        name: 'CUET UG & PG Complete Notes',
        tag: 'CUET',
        desc: 'Structured domain, language, and general test handbooks.',
      },
      {
        name: 'NEET NCERT Line-by-Line Notes',
        tag: 'NEET',
        desc: 'Complete Biology, Physics, and Chemistry annotated notes.',
      },
      {
        name: 'JEE Main & Advanced Concept Notes',
        tag: 'JEE',
        desc: 'Theory, solved illustrations, and standard problem patterns.',
      },
      {
        name: 'Class 10 & 12 Board Master Notes',
        tag: 'Boards',
        desc: 'Exam-oriented definitions, derivations, and NCERT solutions.',
      },
    ],
  },
  'short-notes': {
    title: 'Short Notes',
    subtitle: 'Crisp 1-page revision sheets & mind maps for rapid pre-exam recall.',
    icon: <Sparkles className="w-5 h-5" />,
    items: [
      {
        name: 'High-Yield Biology & Chemistry One-Pagers',
        tag: 'NEET / CUET',
        desc: 'Named reactions, exceptions, tables, and quick memory triggers.',
      },
      {
        name: 'Mathematics & Reasoning Quick Sheets',
        tag: 'JEE / CUET',
        desc: 'Key identities, shortcuts, and standard results at a glance.',
      },
      {
        name: 'Board Exam Last-Minute Revision Pack',
        tag: 'Boards',
        desc: 'Most-repeated questions and chapter summaries for rapid revision.',
      },
    ],
  },
  'physics-formulas': {
    title: 'Formula Sheet — Physics',
    subtitle: 'All essential Physics formulas, constants, and graphs in one place.',
    icon: <Atom className="w-5 h-5" />,
    items: [
      {
        name: 'Mechanics, Rotational Motion & Gravitation',
        tag: 'Class 11',
        desc: 'Kinematics, NLM, Work-Energy, COM, Torque & SHM formulas.',
      },
      {
        name: 'Thermodynamics, Waves & Fluids',
        tag: 'Class 11',
        desc: 'KTG, laws of thermodynamics, elasticity & wave optics equations.',
      },
      {
        name: 'Electrostatics, Current & Magnetism',
        tag: 'Class 12',
        desc: 'Gauss law, circuits, EMI, AC circuits & magnetic fields.',
      },
      {
        name: 'Optics, Modern Physics & Semiconductors',
        tag: 'Class 12',
        desc: 'Ray/Wave optics, Photoelectric effect, Nuclei & logic gates.',
      },
    ],
  },
};

export const EducationHubPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [activeExam, setActiveExam] = useState<ExamKey>('cuet');
  const [activeResource, setActiveResource] = useState<ResourceKey>('notes');
  const [whatsappNumber, setWhatsappNumber] = useState('917870198232');

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!supabase) return;
    supabase
      .from('website_content')
      .select('content')
      .eq('section_key', 'contact_footer')
      .eq('is_published', true)
      .maybeSingle()
      .then(({ data }) => {
        const c = (data?.content || {}) as Record<string, unknown>;
        if (typeof c.whatsappNumber === 'string' && c.whatsappNumber.trim()) {
          setWhatsappNumber(c.whatsappNumber.trim());
        }
      });
  }, []);

  const exam = EXAM_TRACKS[activeExam];
  const resource = RESOURCES[activeResource];

  const openWhatsAppFor = (label: string) => {
    const clean = whatsappNumber.replace(/\D/g, '');
    const msg = `Hi Eqawings Education Team! I want details / access for: ${label}`;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-ivory dark:bg-slate-950 text-navy-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-md border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link to="/" className="focus:outline-none">
              <BrandLogo subtitle="Education Hub" />
            </Link>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle light or dark mode"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-gold-400" />
                ) : (
                  <Moon className="w-4 h-4 text-gold-300" />
                )}
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-semibold text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Home</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="bg-navy-950 text-white py-12 sm:py-16 border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/15 border border-gold-400/30 text-gold-300 text-xs font-bold uppercase tracking-wider mb-4">
                <GraduationCap className="w-3.5 h-3.5" />
                Eqawings Education
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                CUET, NEET, JEE &amp; Boards Preparation
              </h1>
              <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
                Focused exam programs, structured mentorship, chapter-wise notes, short revision
                sheets, and Physics formula compendiums designed for top results.
              </p>
            </div>
          </div>
        </section>

        {/* Exam Selector (CUET | NEET | JEE | Boards) */}
        <section className="py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-wrap gap-2.5">
              {(
                [
                  ['cuet', 'CUET'],
                  ['neet', 'NEET'],
                  ['jee', 'JEE'],
                  ['boards', 'Boards'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveExam(key)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-colors min-h-[44px] ${
                    activeExam === key
                      ? 'bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-gold-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Active Exam Card */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold">{exam.name}</h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{exam.tagline}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsAppFor(`${exam.name} Program`)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs sm:text-sm font-bold shrink-0"
                >
                  <span>Enquire for {exam.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* CUET UG & CUET PG Sub-Cards */}
              {exam.subPrograms && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {exam.subPrograms.map((sub) => (
                    <div
                      key={sub.title}
                      className="rounded-2xl bg-ivory dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-gold-400/20 text-gold-600 dark:text-gold-300 text-xs font-bold mb-2">
                          {sub.title}
                        </span>
                        <h3 className="text-lg font-bold">{sub.title}</h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {sub.subtitle}
                        </p>
                        <ul className="mt-4 space-y-2">
                          {sub.points.map((pt) => (
                            <li
                              key={pt}
                              className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                            >
                              <Check className="w-4 h-4 text-gold-600 dark:text-gold-400 shrink-0 mt-0.5" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => openWhatsAppFor(sub.title)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-bold"
                      >
                        <span>Connect for {sub.title}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {exam.highlights.map((h) => (
                  <li
                    key={h}
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-700 dark:text-slate-200"
                  >
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Resources Hub (Notes | Short Notes | Formula Sheet — Physics) */}
        <section className="py-12 sm:py-16 bg-white dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400 mb-2">
                  Study Resources
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold">
                  Notes, Short Notes &amp; Physics Formula Sheets
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['notes', 'Notes', FileText],
                    ['short-notes', 'Short Notes', Layers],
                    ['physics-formulas', 'Formula Sheet (Physics)', Atom],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveResource(key)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                      activeResource === key
                        ? 'bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resource.items.map((item) => (
                <div
                  key={item.name}
                  className="rounded-2xl bg-ivory dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="inline-flex px-2.5 py-0.5 rounded-full bg-gold-400/15 text-gold-600 dark:text-gold-300 text-[11px] font-bold">
                      {item.tag}
                    </span>
                    <h3 className="text-base font-bold mt-2">{item.name}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {item.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openWhatsAppFor(`${resource.title} — ${item.name}`)}
                    className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-bold shrink-0"
                  >
                    Get Access
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <WhatsAppWidget whatsappNumber={whatsappNumber} />
      </div>
    </div>
  );
};
