-- ============================================================================
-- Eqawings Business Management Platform — Phase 3
-- Migration 003: Seed Existing Public Website Services & CMS Blocks Only
-- NOTE: Intentionally inserts ZERO fake customers, leads, or financial records.
-- ============================================================================

INSERT INTO public.services (
  slug, category, category_label, short_title, title, tagline,
  icon, image_url, summary, description, offerings, ideal_for, display_order, is_published
)
VALUES
  (
    'trading',
    'finance',
    'Finance & Markets',
    'Trading & Finance',
    'Trading & Financial Knowledge',
    'Disciplined market insight, research, and financial literacy.',
    'trending-up',
    '/images/trading.jpg',
    'Structured trading education, multi-sector market research, and personal finance guidance built for confident decision-making.',
    'We help beginners and active learners understand how financial markets work—covering price action, fundamental research, capital protection, and long-term wealth literacy without hype.',
    '["Stock, index, and multi-sector market fundamentals","Technical chart analysis & structured trading frameworks","Risk management, position sizing & trading psychology","Personal finance, budgeting & long-term wealth planning","Guided market research sessions & Q&A mentorship"]'::jsonb,
    '["New Traders","Working Professionals","Finance Learners","Long-Term Investors"]'::jsonb,
    1,
    TRUE
  ),
  (
    'social-media',
    'digital',
    'Digital Growth',
    'Social Media Agency',
    'Social Media Agency',
    'Turn attention into authority, community, and conversions.',
    'megaphone',
    '/images/social-media.jpg',
    'End-to-end social media strategy, content creation, brand positioning, and performance campaigns for growing businesses and creators.',
    'Our creative and strategy team builds recognizable digital brands across Instagram, YouTube, LinkedIn, and emerging platforms—combining strong storytelling with data-backed campaign execution.',
    '["Complete social media strategy & brand positioning","Reels, short-form video scripting & editorial design","Full account management & consistent content calendars","Paid social advertising & lead generation campaigns","Monthly growth analytics & conversion optimization"]'::jsonb,
    '["Startups","Local & D2C Brands","Founders & Creators","Growing Enterprises"]'::jsonb,
    2,
    TRUE
  ),
  (
    'education',
    'learning',
    'Learning & Mentorship',
    'Education',
    'Education',
    'Practical learning programs built for real-world capability.',
    'graduation-cap',
    '/images/education.jpg',
    'Structured courses, skill workshops, and guided mentorship designed to bridge the gap between academic study and career success.',
    'Eqawings Education focuses on clarity, consistency, and mentorship. We design modern learning pathways that help students and young professionals master high-demand skills with confidence.',
    '["Structured foundation & career-readiness courses","Interactive live workshops & skill bootcamps","1-on-1 academic & career mentorship sessions","Practical assignments, study roadmaps & progress reviews","Institutional training & student development programs"]'::jsonb,
    '["Students","College Graduates","Skill Upgraders","Institutions"]'::jsonb,
    3,
    TRUE
  ),
  (
    'books',
    'publishing',
    'Books & Publishing',
    'Books',
    'Books',
    'Curated knowledge you can hold, highlight, and revisit.',
    'book-open',
    '/images/books.jpg',
    'Curated finance, business, self-growth, and educational books—plus original Eqawings study guides and bulk reading collections.',
    'Great books build great thinkers. Through Eqawings Books, we publish practical handbooks and curate high-value reading collections for individuals, classrooms, and corporate libraries.',
    '["Curated finance, trading & entrepreneurship collections","Original Eqawings study guides & workbooks","Mindset, leadership & personal development titles","Custom reading bundles for students & professionals","Bulk & institutional book supply orders"]'::jsonb,
    '["Avid Readers","Students","Libraries & Colleges","Corporate Gifting"]'::jsonb,
    4,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.website_content (section_key, title, content, is_published)
VALUES
  (
    'homepage_hero',
    'Homepage Hero',
    '{
      "badge": "Multi-Industry Venture & Knowledge Hub",
      "headline": "One Vision. Four Wings of Growth.",
      "description": "Eqawings is a multi-vertical company built to empower individuals and businesses across Trading & Financial Knowledge, Social Media Agency, Education, and Books."
    }'::jsonb,
    TRUE
  ),
  (
    'contact_footer',
    'Contact & Footer',
    '{
      "contactEmail": "connect@eqawings.com",
      "responseWindow": "Within 24 Hours (Mon - Sat)",
      "footerNote": "A multi-vertical enterprise uniting Trading & Financial Knowledge, Social Media Agency, Education, and Books under one roof."
    }'::jsonb,
    TRUE
  ),
  (
    'announcement_banner',
    'Top Announcement Banner',
    '{"enabled": false, "text": "", "ctaLabel": "", "ctaHref": ""}'::jsonb,
    TRUE
  )
ON CONFLICT (section_key) DO NOTHING;
