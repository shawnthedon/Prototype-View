
BEGIN;
INSERT INTO storage.buckets (id, name, public)
VALUES ('showcase-media', 'showcase-media', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

DROP POLICY IF EXISTS "Public can view showcase media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload showcase media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update showcase media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete showcase media" ON storage.objects;

CREATE POLICY "Public can view showcase media"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'showcase-media');

CREATE POLICY "Admins can upload showcase media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'showcase-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
    )
  );

CREATE POLICY "Admins can update showcase media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'showcase-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
    )
  )
  WITH CHECK (
    bucket_id = 'showcase-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
    )
  );

CREATE POLICY "Admins can delete showcase media"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'showcase-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
    )
  );
COMMIT;

