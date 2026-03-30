CREATE TABLE IF NOT EXISTS public.static_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug IN ('about', 'terms', 'privacy')),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.static_pages
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS content text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_static_pages_slug ON public.static_pages(slug);

ALTER TABLE public.static_pages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "static_pages_public_read" ON public.static_pages;
CREATE POLICY "static_pages_public_read" ON public.static_pages
FOR SELECT USING (true);

DROP POLICY IF EXISTS "static_pages_admin_manage" ON public.static_pages;
CREATE POLICY "static_pages_admin_manage" ON public.static_pages
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
