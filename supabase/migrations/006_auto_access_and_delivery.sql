-- ============================================================================
-- Eqawings Platform — Migration 006: Automated Razorpay Verification & Course Access
-- ============================================================================

ALTER TABLE public.course_orders
  ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS access_token UUID UNIQUE DEFAULT gen_random_uuid();

CREATE INDEX IF NOT EXISTS idx_course_orders_access_token ON public.course_orders(access_token);

-- Private course delivery links (WhatsApp/Telegram, Live Class, Study Material)
-- Kept is_published = FALSE so anonymous visitors CANNOT read links directly from Supabase!
-- Only the Cloudflare Worker returns them after verifying payment_status = 'paid'.
INSERT INTO public.website_content (section_key, title, content, is_published)
VALUES (
  'course_access_links',
  'Private Course Access Links',
  '{
    "free-class": {
      "communityUrl": "",
      "liveClassUrl": "",
      "materialsUrl": "",
      "welcomeNote": "Welcome to Eqawings Free Class! Join the group below for your live session link and timing."
    },
    "eqafinity": {
      "communityUrl": "",
      "liveClassUrl": "",
      "materialsUrl": "",
      "welcomeNote": "Welcome to EQAFINITY! Use the links below to join mentorship, live doubt sessions, and 2,000+ practice questions."
    },
    "eqafinity-pro": {
      "communityUrl": "",
      "liveClassUrl": "",
      "materialsUrl": "",
      "welcomeNote": "Welcome to EQAFINITY PRO! Access your live trading room, mentorship group, and 5,000+ question bank below."
    },
    "scalping-masterpro": {
      "communityUrl": "",
      "liveClassUrl": "",
      "materialsUrl": "",
      "welcomeNote": "Welcome to SCALPING MASTERPRO! Use the links below to schedule your 1-to-1 live sessions and access scalping modules."
    },
    "investero": {
      "communityUrl": "",
      "liveClassUrl": "",
      "materialsUrl": "",
      "welcomeNote": "Welcome to INVESTERO! Access your wealth-building curriculum and investor community below."
    }
  }'::jsonb,
  FALSE
)
ON CONFLICT (section_key) DO NOTHING;
