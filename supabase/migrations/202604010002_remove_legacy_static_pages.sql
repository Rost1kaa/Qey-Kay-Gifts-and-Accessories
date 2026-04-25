DELETE FROM public.static_pages
WHERE slug IN ('terms', 'privacy');

ALTER TABLE public.static_pages
  DROP CONSTRAINT IF EXISTS static_pages_slug_check;

ALTER TABLE public.static_pages
  ADD CONSTRAINT static_pages_slug_check
  CHECK (slug IN ('about', 'rules', 'privacy-info'));
