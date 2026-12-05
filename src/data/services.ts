import { LocalInquiry, ServiceItem } from '../types';

export const INQUIRIES_STORAGE_KEY = 'eqawings_inquiries_v1';

export interface TradingCourse {
  id: string;
  name: string;
  priceLabel: string;
  originalPriceLabel?: string;
  badge?: string;
  badgeTone?: 'emerald' | 'gold' | 'red';
  featured?: boolean;
  subtitle: string;
  highlights: string[];
  ctaLabel: string;
}

export const TRADING_COURSES: TradingCourse[] = [
  {
    id: 'free-class',
    name: 'FREE CLASS',
    priceLabel: 'FREE',
    badge: 'FREE STARTER',
    badgeTone: 'emerald',
    subtitle: 'Start your trading journey with clarity before investing a single rupee.',
    highlights: [
      'Trading Basics',
      'Truth No One Tells You About Trading',
      'Can We Become a Profitable Trader?',
    ],
    ctaLabel: 'Join Free Class',
  },
  {
    id: 'eqafinity',
    name: 'EQAFINITY',
    priceLabel: '₹12,999/-',
    originalPriceLabel: '₹20,000/-',
    subtitle: 'Complete in-depth trading foundation from technicals to fundamentals.',
    highlights: [
      'Mentorship + 2,000+ Questions Practice + Live Doubt Solving',
      'In-depth Discussion About Trading (Technical Analysis to Fundamental Analysis)',
      'Discussion on Every Type of Market',
      'All Theories of Trading Covered',
    ],
    ctaLabel: 'Enroll in Eqafinity',
  },
  {
    id: 'eqafinity-pro',
    name: 'EQAFINITY PRO',
    priceLabel: '₹18,999/-',
    originalPriceLabel: '₹32,000/-',
    badge: 'OFFER',
    badgeTone: 'gold',
    featured: true,
    subtitle: 'Flagship live-market mentorship for serious traders building their own edge.',
    highlights: [
      'Complete Mentorship + Live Trade Sessions',
      '5,000+ Questions Practice',
      'How to Build Your Own Theory & Strategy',
    ],
    ctaLabel: 'Claim Offer & Enroll',
  },
  {
    id: 'scalping-masterpro',
    name: 'SCALPING MASTERPRO',
    priceLabel: '₹5,999/-',
    originalPriceLabel: '₹11,599/-',
    subtitle: 'Master fast intraday market mechanics with personalized 1-on-1 guidance.',
    highlights: [
      'Learn the Mechanism of the Market',
      'Finding Your Own Way to Do Scalping',
      '1-to-1 Live Session with Live Doubt Solving',
    ],
    ctaLabel: 'Enroll in Scalping MasterPro',
  },
  {
    id: 'investero',
    name: 'INVESTERO',
    priceLabel: '₹5,999/-',
    originalPriceLabel: '₹22,999/-',
    badge: 'SPECIAL OFF — ONLY FOR 2 DAYS',
    badgeTone: 'red',
    subtitle: 'Dedicated program focused on disciplined long-term wealth creation.',
    highlights: [
      'Complete Focus on Wealth Building',
      'Long-Term Investing & Portfolio Growth Frameworks',
      'Practical Capital Protection & Compounding Principles',
    ],
    ctaLabel: 'Grab 2-Day Special Offer',
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'trading',
    category: 'finance',
    categoryLabel: 'Finance & Markets',
    shortTitle: 'Trading & Finance',
    title: 'Trading & Financial Knowledge',
    tagline: 'Disciplined market insight, research, and financial literacy.',
    icon: 'trending-up',
    image: '/images/trading.jpg',
    summary:
      'Structured trading courses (Free Class, Eqafinity, Eqafinity Pro, Scalping MasterPro, Investero), mentorship, and financial literacy.',
    description:
      'We help beginners and active learners understand how financial markets work—covering price action, technical & fundamental analysis, scalping mechanics, live trade sessions, and long-term wealth building.',
    offerings: [
      'FREE CLASS: Trading basics & reality of profitable trading',
      'EQAFINITY (₹12,999/-): Mentorship, 2,000+ questions & full TA/FA',
      'EQAFINITY PRO (₹18,999/-): Live trades, 5,000+ questions & custom strategy',
      'SCALPING MASTERPRO (₹5,999/-): Market mechanism & 1-to-1 live sessions',
      'INVESTERO (₹5,999/-): Special 2-day offer focused on wealth building',
    ],
    idealFor: ['New Traders', 'Active Scalpers', 'Finance Learners', 'Wealth Builders'],
  },
  {
    id: 'social-media',
    category: 'digital',
    categoryLabel: 'Digital Growth',
    shortTitle: 'Social Media Agency',
    title: 'Social Media Agency',
    tagline: 'Turn attention into authority, community, and conversions.',
    icon: 'megaphone',
    image: '/images/social-media.jpg',
    summary:
      'End-to-end social media strategy, content creation, brand positioning, and performance campaigns for growing businesses and creators.',
    description:
      'Our creative and strategy team builds recognizable digital brands across Instagram, YouTube, LinkedIn, and emerging platforms—combining strong storytelling with data-backed campaign execution.',
    offerings: [
      'Complete social media strategy & brand positioning',
      'Reels, short-form video scripting & editorial design',
      'Full account management & consistent content calendars',
      'Paid social advertising & lead generation campaigns',
      'Monthly growth analytics & conversion optimization',
    ],
    idealFor: ['Startups', 'Local & D2C Brands', 'Founders & Creators', 'Growing Enterprises'],
  },
  {
    id: 'education',
    category: 'learning',
    categoryLabel: 'Learning & Mentorship',
    shortTitle: 'Education',
    title: 'Education',
    tagline: 'Practical learning programs built for real-world capability.',
    icon: 'graduation-cap',
    image: '/images/education.jpg',
    summary:
      'Structured courses, skill workshops, and guided mentorship designed to bridge the gap between academic study and career success.',
    description:
      'Eqawings Education focuses on clarity, consistency, and mentorship. We design modern learning pathways that help students and young professionals master high-demand skills with confidence.',
    offerings: [
      'Structured foundation & career-readiness courses',
      'Interactive live workshops & skill bootcamps',
      '1-on-1 academic & career mentorship sessions',
      'Practical assignments, study roadmaps & progress reviews',
      'Institutional training & student development programs',
    ],
    idealFor: ['Students', 'College Graduates', 'Skill Upgraders', 'Institutions'],
  },
  {
    id: 'books',
    category: 'publishing',
    categoryLabel: 'Books & Publishing',
    shortTitle: 'Books',
    title: 'Books',
    tagline: 'Curated knowledge you can hold, highlight, and revisit.',
    icon: 'book-open',
    image: '/images/books.jpg',
    summary:
      'Curated finance, business, self-growth, and educational books—plus original Eqawings study guides and bulk reading collections.',
    description:
      'Great books build great thinkers. Through Eqawings Books, we publish practical handbooks and curate high-value reading collections for individuals, classrooms, and corporate libraries.',
    offerings: [
      'Curated finance, trading & entrepreneurship collections',
      'Original Eqawings study guides & workbooks',
      'Mindset, leadership & personal development titles',
      'Custom reading bundles for students & professionals',
      'Bulk & institutional book supply orders',
    ],
    idealFor: ['Avid Readers', 'Students', 'Libraries & Colleges', 'Corporate Gifting'],
  },
];

export const DEFAULT_SITE_CONTENT = {
  companyName: 'Eqawings',
  tagline: 'Multi-Vertical Group',
  heroBadge: 'Multi-Industry Venture & Knowledge Hub',
  heroHeadline: 'One Vision. Four Wings of Growth.',
  heroDescription:
    'Eqawings is a multi-vertical company built to empower individuals and businesses across Trading & Financial Knowledge, Social Media Agency, Education, and Books.',
  contactEmail: 'connect@eqawings.com',
  responseWindow: 'Within 24 Hours (Mon – Sat)',
  announcementBanner: '',
  footerNote:
    'A multi-vertical enterprise uniting Trading & Financial Knowledge, Social Media Agency, Education, and Books under one roof.',
};

export function loadLocalInquiries(): LocalInquiry[] {
  try {
    const raw = localStorage.getItem(INQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalInquiries(items: LocalInquiry[]): void {
  try {
    localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors in restricted environments
  }
}
