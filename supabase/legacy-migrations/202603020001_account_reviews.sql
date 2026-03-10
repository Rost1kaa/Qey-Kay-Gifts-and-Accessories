-- Account and review system extension

-- Extend order status enum safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'order_status' AND e.enumlabel = 'shipped'
  ) THEN
    ALTER TYPE public.order_status ADD VALUE 'shipped';
  END IF;
END 
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'order_status' AND e.enumlabel = 'delivered'
  ) THEN
    ALTER TYPE public.order_status ADD VALUE 'delivered';
  END IF;
END
$$;

-- Extend profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS location_text text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Reviews table
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  admin_note text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(order_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_is_published ON public.reviews(is_published);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at_desc ON public.reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Public can only read published
DROP POLICY IF EXISTS "reviews_public_read_published" ON public.reviews;
CREATE POLICY "reviews_public_read_published" ON public.reviews
FOR SELECT USING (is_published = true);

-- Owner can read own reviews
DROP POLICY IF EXISTS "reviews_owner_select" ON public.reviews;
CREATE POLICY "reviews_owner_select" ON public.reviews
FOR SELECT USING (auth.uid() = user_id);

-- Owner can insert only if order belongs to user, delivered, and not reviewed
DROP POLICY IF EXISTS "reviews_owner_insert" ON public.reviews;
CREATE POLICY "reviews_owner_insert" ON public.reviews
FOR INSERT WITH CHECK (
  auth.role() = 'authenticated'
  AND auth.uid() = user_id
  AND EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = reviews.order_id
      AND o.user_id = auth.uid()
      -- use text cast so migration can run in one transaction in SQL Editor
      AND o.status::text = 'delivered'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.reviews r
    WHERE r.order_id = reviews.order_id
  )
);

-- Admin moderation rights
DROP POLICY IF EXISTS "reviews_admin_read_all" ON public.reviews;
CREATE POLICY "reviews_admin_read_all" ON public.reviews
FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "reviews_admin_update_all" ON public.reviews;
CREATE POLICY "reviews_admin_update_all" ON public.reviews
FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reviews_admin_delete_all" ON public.reviews;
CREATE POLICY "reviews_admin_delete_all" ON public.reviews
FOR DELETE USING (public.is_admin());
