-- Manual patch: backfill product_media from legacy product_images.
-- Optional for legacy databases only.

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
