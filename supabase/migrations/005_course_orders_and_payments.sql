-- ============================================================================
-- Eqawings Platform — Migration 005: Trading Course Orders & Payment Settings
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.course_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE DEFAULT ('ORD-' || floor(100000 + random() * 900000)::text),
  course_id TEXT NOT NULL,
  course_name TEXT NOT NULL,
  amount_inr NUMERIC(12, 2) NOT NULL CHECK (amount_inr >= 0),
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  customer_email TEXT NOT NULL CHECK (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  customer_phone TEXT NOT NULL CHECK (char_length(regexp_replace(customer_phone, '\D', '', 'g')) BETWEEN 10 AND 15),
  payment_provider TEXT NOT NULL DEFAULT 'razorpay' CHECK (payment_provider IN ('razorpay', 'payment_link', 'upi', 'free', 'manual')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  payment_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_course_orders_created_at ON public.course_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_course_orders_status ON public.course_orders(payment_status);

DROP TRIGGER IF EXISTS trg_course_orders_updated_at ON public.course_orders;
CREATE TRIGGER trg_course_orders_updated_at
  BEFORE UPDATE ON public.course_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.course_orders ENABLE ROW LEVEL SECURITY;

-- Public checkout can insert a pending/free order only (never self-mark paid)
DROP POLICY IF EXISTS "course_orders_public_insert" ON public.course_orders;
CREATE POLICY "course_orders_public_insert" ON public.course_orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    (payment_status = 'pending' AND amount_inr > 0)
    OR (payment_status = 'paid' AND amount_inr = 0 AND payment_provider = 'free')
  );

DROP POLICY IF EXISTS "course_orders_staff_select" ON public.course_orders;
CREATE POLICY "course_orders_staff_select" ON public.course_orders
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "course_orders_manager_update" ON public.course_orders;
CREATE POLICY "course_orders_manager_update" ON public.course_orders
  FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

GRANT INSERT ON public.course_orders TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_orders TO authenticated;

-- Seed default Payment Gateway CMS block (editable live from Admin -> Website CMS -> Payment Gateway)
INSERT INTO public.website_content (section_key, title, content, is_published)
VALUES (
  'payment_settings',
  'Payment Gateway Settings',
  '{
    "razorpayKeyId": "",
    "upiId": "",
    "upiMerchantName": "Eqawings",
    "courseLinks": {
      "eqafinity": "",
      "eqafinity-pro": "",
      "scalping-masterpro": "",
      "investero": ""
    }
  }'::jsonb,
  TRUE
)
ON CONFLICT (section_key) DO NOTHING;
