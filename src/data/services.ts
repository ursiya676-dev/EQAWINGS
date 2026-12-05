import { LocalInquiry, ServiceItem } from '../types';

export const INQUIRIES_STORAGE_KEY = 'eqawings_inquiries_v1';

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
      'Structured trading education, multi-sector market research, and personal finance guidance built for confident decision-making.',
    description:
      'We help beginners and active learners understand how financial markets work—covering price action, fundamental research, capital protection, and long-term wealth literacy without hype.',
    offerings: [
      'Stock, index, and multi-sector market fundamentals',
      'Technical chart analysis & structured trading frameworks',
      'Risk management, position sizing & trading psychology',
      'Personal finance, budgeting & long-term wealth planning',
      'Guided market research sessions & Q&A mentorship',
    ],
    idealFor: ['New Traders', 'Working Professionals', 'Finance Learners', 'Long-Term Investors'],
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
  footerNote: 'A multi-vertical enterprise uniting Trading & Financial Knowledge, Social Media Agency, Education, and Books under one roof.',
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
