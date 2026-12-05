-- ============================================================================
-- Eqawings Business Management Platform — Phase 3
-- Migration 004: Supabase Storage Bucket & Policies for Website CMS Media
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'eqawings-media',
  'eqawings-media',
  TRUE,
  5242880, -- 5 MB max per image
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Public read access for website banners/service images
CREATE POLICY "eqawings_media_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'eqawings-media');

-- Upload / Update / Delete restricted to Manager & Super Admin only
CREATE POLICY "eqawings_media_admin_upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'eqawings-media' AND public.is_manager_or_admin());

CREATE POLICY "eqawings_media_admin_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'eqawings-media' AND public.is_manager_or_admin());

CREATE POLICY "eqawings_media_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'eqawings-media' AND public.is_manager_or_admin());
