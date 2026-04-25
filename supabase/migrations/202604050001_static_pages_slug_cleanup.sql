ALTER TABLE public.static_pages
  ADD COLUMN IF NOT EXISTS slug text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'static_pages'
      AND column_name = 'path'
  ) THEN
    EXECUTE $sql$
      UPDATE public.static_pages
      SET slug = CASE path
        WHEN '/about' THEN 'about'
        WHEN '/rules' THEN 'rules'
        WHEN '/privacy' THEN 'privacy-info'
        ELSE slug
      END
      WHERE (slug IS NULL OR btrim(slug) = '')
        AND path IS NOT NULL
    $sql$;
  END IF;
END
$$;

DELETE FROM public.static_pages
WHERE slug IS NULL
   OR slug NOT IN ('about', 'rules', 'privacy-info');

DROP INDEX IF EXISTS idx_static_pages_path_unique;

ALTER TABLE public.static_pages
  DROP COLUMN IF EXISTS path;

ALTER TABLE public.static_pages
  DROP CONSTRAINT IF EXISTS static_pages_slug_check;

ALTER TABLE public.static_pages
  ALTER COLUMN slug SET NOT NULL;

ALTER TABLE public.static_pages
  ADD CONSTRAINT static_pages_slug_check
  CHECK (slug IN ('about', 'rules', 'privacy-info'));

CREATE UNIQUE INDEX IF NOT EXISTS static_pages_slug_key
ON public.static_pages(slug);
