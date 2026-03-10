-- Product media gallery (images + videos + ordering)

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'product_media_type' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.product_media_type AS ENUM ('image', 'video');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.product_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  type public.product_media_type NOT NULL DEFAULT 'image',
  position integer NOT NULL CHECK (position > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_media_product_position
  ON public.product_media(product_id, position);

ALTER TABLE public.product_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_media_public_read" ON public.product_media;
CREATE POLICY "product_media_public_read" ON public.product_media
FOR SELECT USING (true);

DROP POLICY IF EXISTS "product_media_admin_manage" ON public.product_media;
CREATE POLICY "product_media_admin_manage" ON public.product_media
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Backfill existing image rows once.
INSERT INTO public.product_media (product_id, url, type, position)
SELECT
  pi.product_id,
  pi.url,
  'image'::public.product_media_type,
  GREATEST(1, pi.sort_order + 1)
FROM public.product_images pi
LEFT JOIN public.product_media pm
  ON pm.product_id = pi.product_id
 AND pm.url = pi.url
 AND pm.type = 'image'
WHERE pm.id IS NULL;
