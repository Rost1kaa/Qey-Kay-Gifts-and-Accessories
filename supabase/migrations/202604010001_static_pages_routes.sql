ALTER TABLE public.static_pages
  ADD COLUMN IF NOT EXISTS path text;

ALTER TABLE public.static_pages
  DROP CONSTRAINT IF EXISTS static_pages_slug_check;

ALTER TABLE public.static_pages
  ADD CONSTRAINT static_pages_slug_check
  CHECK (slug IN ('about', 'terms', 'privacy', 'rules', 'privacy-info'));

UPDATE public.static_pages
SET path = CASE slug
  WHEN 'about' THEN '/about'
  WHEN 'terms' THEN '/terms'
  WHEN 'privacy' THEN '/privacy-policy'
  WHEN 'rules' THEN '/rules'
  WHEN 'privacy-info' THEN '/privacy'
  ELSE path
END
WHERE path IS NULL OR btrim(path) = '';

ALTER TABLE public.static_pages
  ALTER COLUMN path SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_static_pages_path_unique ON public.static_pages(path);

INSERT INTO public.static_pages (slug, title, path, content)
VALUES
  (
    'rules',
    'წესები და პირობები',
    '/rules',
    'კეთილი იყოს თქვენი მობრძანება Qey-ზე.

ჩვენი ვებგვერდის გამოყენებით თქვენ ეთანხმებით წინამდებარე წესებსა და პირობებს.

შეკვეთის განთავსებისას მომხმარებელი პასუხისმგებელია მითითებული ინფორმაციის სისწორეზე.

კომპანია იტოვებს უფლებას, საჭიროების შემთხვევაში განაახლოს პირობები.

დამატებითი ინფორმაციისთვის დაგვიკავშირდით მითითებულ საკონტაქტო არხებზე.'
  ),
  (
    'privacy-info',
    'ინფორმაციის კონფიდენციალურობა',
    '/privacy',
    'Qey პატივს სცემს მომხმარებლის პერსონალურ მონაცემებს.

ჩვენ ვიყენებთ მოწოდებულ ინფორმაციას მხოლოდ შეკვეთის დამუშავებისა და მომხმარებელთან კომუნიკაციისთვის.

თქვენი ინფორმაცია არ გადაეცემა მესამე მხარეს, გარდა კანონით გათვალისწინებული შემთხვევებისა.

საჭიროების შემთხვევაში კონფიდენციალურობის პოლიტიკა შეიძლება განახლდეს.'
  )
ON CONFLICT (slug) DO NOTHING;
