CREATE TABLE IF NOT EXISTS public.static_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug IN ('about', 'rules', 'privacy-info')),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.static_pages
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS content text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.static_pages
  DROP CONSTRAINT IF EXISTS static_pages_slug_check;

ALTER TABLE public.static_pages
  ADD CONSTRAINT static_pages_slug_check
  CHECK (slug IN ('about', 'rules', 'privacy-info'));

CREATE INDEX IF NOT EXISTS idx_static_pages_slug ON public.static_pages(slug);

INSERT INTO public.static_pages (slug, title, content)
VALUES
  (
    'rules',
    'წესები და პირობები',
    'კეთილი იყოს თქვენი მობრძანება Qey-ზე.

ჩვენი ვებგვერდის გამოყენებით თქვენ ეთანხმებით წინამდებარე წესებსა და პირობებს.

შეკვეთის განთავსებისას მომხმარებელი პასუხისმგებელია მითითებული ინფორმაციის სისწორეზე.

კომპანია იტოვებს უფლებას, საჭიროების შემთხვევაში განაახლოს პირობები.

დამატებითი ინფორმაციისთვის დაგვიკავშირდით მითითებულ საკონტაქტო არხებზე.'
  ),
  (
    'privacy-info',
    'ინფორმაციის კონფიდენციალურობა',
    'Qey პატივს სცემს მომხმარებლის პერსონალურ მონაცემებს.

ჩვენ ვიყენებთ მოწოდებულ ინფორმაციას მხოლოდ შეკვეთის დამუშავებისა და მომხმარებელთან კომუნიკაციისთვის.

თქვენი ინფორმაცია არ გადაეცემა მესამე მხარეს, გარდა კანონით გათვალისწინებული შემთხვევებისა.

საჭიროების შემთხვევაში კონფიდენციალურობის პოლიტიკა შეიძლება განახლდეს.'
  )
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.static_pages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "static_pages_public_read" ON public.static_pages;
CREATE POLICY "static_pages_public_read" ON public.static_pages
FOR SELECT USING (true);

DROP POLICY IF EXISTS "static_pages_admin_manage" ON public.static_pages;
CREATE POLICY "static_pages_admin_manage" ON public.static_pages
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
