-- Cleanup legacy Cloudinary media rows while keeping business entities intact.
-- Safe scope:
--   - public.product_media.url
--   - public.product_images.url
--   - optional public.products.image_url (only if such legacy column exists)
--
-- No deletes/updates are performed on users, orders, reviews, categories, or products rows.

DO $$
DECLARE
  has_product_media boolean := false;
  has_product_images boolean := false;
  has_products boolean := false;
  has_products_image_url boolean := false;

  product_media_legacy_count bigint := 0;
  product_images_legacy_count bigint := 0;
  products_legacy_count bigint := 0;

  product_media_cleaned bigint := 0;
  product_images_cleaned bigint := 0;
  products_cleaned bigint := 0;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'product_media'
  ) INTO has_product_media;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'product_images'
  ) INTO has_product_images;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'products'
  ) INTO has_products;

  IF has_products THEN
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'products'
        AND column_name = 'image_url'
    ) INTO has_products_image_url;
  END IF;

  -- Part 1 + Part 2 audit counts
  IF has_product_media THEN
    SELECT COUNT(*)
    INTO product_media_legacy_count
    FROM public.product_media
    WHERE url ILIKE '%cloudinary.com%'
       OR url ILIKE '%res.cloudinary.com%';
  END IF;

  IF has_product_images THEN
    SELECT COUNT(*)
    INTO product_images_legacy_count
    FROM public.product_images
    WHERE url ILIKE '%cloudinary.com%'
       OR url ILIKE '%res.cloudinary.com%';
  END IF;

  IF has_products_image_url THEN
    EXECUTE $sql$
      SELECT COUNT(*)
      FROM public.products
      WHERE image_url IS NOT NULL
        AND (
          image_url ILIKE '%cloudinary.com%'
          OR image_url ILIKE '%res.cloudinary.com%'
        )
    $sql$
    INTO products_legacy_count;
  END IF;

  -- Part 3 safe cleanup
  IF has_product_media THEN
    DELETE FROM public.product_media
    WHERE url ILIKE '%cloudinary.com%'
       OR url ILIKE '%res.cloudinary.com%';
    GET DIAGNOSTICS product_media_cleaned = ROW_COUNT;
  END IF;

  IF has_product_images THEN
    DELETE FROM public.product_images
    WHERE url ILIKE '%cloudinary.com%'
       OR url ILIKE '%res.cloudinary.com%';
    GET DIAGNOSTICS product_images_cleaned = ROW_COUNT;
  END IF;

  IF has_products_image_url THEN
    EXECUTE $sql$
      UPDATE public.products
      SET image_url = NULL
      WHERE image_url IS NOT NULL
        AND (
          image_url ILIKE '%cloudinary.com%'
          OR image_url ILIKE '%res.cloudinary.com%'
        )
    $sql$;
    GET DIAGNOSTICS products_cleaned = ROW_COUNT;
  END IF;

  -- Part 5 migration output
  RAISE NOTICE '[media-cleanup] legacy rows found => product_media: %, product_images: %, products.image_url: %',
    product_media_legacy_count, product_images_legacy_count, products_legacy_count;
  RAISE NOTICE '[media-cleanup] rows cleaned      => product_media: %, product_images: %, products.image_url: %',
    product_media_cleaned, product_images_cleaned, products_cleaned;
END
$$;
