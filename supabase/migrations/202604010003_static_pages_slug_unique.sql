ALTER TABLE public.static_pages
  ADD COLUMN IF NOT EXISTS slug text;

CREATE UNIQUE INDEX IF NOT EXISTS static_pages_slug_key
ON public.static_pages(slug);
