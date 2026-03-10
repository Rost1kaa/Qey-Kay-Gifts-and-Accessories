-- Ensure admin can edit any review text/rating/moderation fields.

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews_admin_update" ON public.reviews;
CREATE POLICY "reviews_admin_update" ON public.reviews
FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Users should not edit submitted reviews.
DROP POLICY IF EXISTS "reviews_owner_update" ON public.reviews;
