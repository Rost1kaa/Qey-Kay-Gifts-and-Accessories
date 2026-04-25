-- Cleanup legacy media/product records after migration to Cloudflare R2 + CDN.
-- Safe scope only:
--   - public.product_media.url
--   - public.product_images.url
--   - legacy media URL columns in public.products (if they exist)
--
-- Business-critical entities (users, profiles, orders, order_items, reviews, payment data) are not modified.
-- Optional product deletion runs only for clearly legacy-affected products that are not referenced by order_items.

DO $$
DECLARE
  has_product_media boolean := false;
  has_product_images boolean := false;
  has_products boolean := false;
  has_order_items boolean := false;
  has_wishlist_items boolean := false;

  candidate_product_columns constant text[] := ARRAY[
    'image_url',
    'video_url',
    'media_url',
    'thumbnail_url',
    'cover_url',
    'preview_url'
  ];
  existing_product_columns text[] := ARRAY[]::text[];
  column_name text;

  product_media_legacy_count bigint := 0;
  product_images_legacy_count bigint := 0;
  product_media_cleaned bigint := 0;
  product_images_cleaned bigint := 0;

  column_legacy_count bigint := 0;
  column_cleaned_count bigint := 0;
  remaining_column_legacy_count bigint := 0;
  total_products_fields_legacy_remaining bigint := 0;
  column_report record;

  candidate_products_count bigint := 0;
  deletable_products_count bigint := 0;
  deleted_products_count bigint := 0;
  remaining_legacy_products_count bigint := 0;

  remaining_product_media_legacy_count bigint := 0;
  remaining_product_images_legacy_count bigint := 0;

  delete_scope_sql text := '';
BEGIN
  CREATE OR REPLACE FUNCTION pg_temp.is_legacy_media_url(raw_url text)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  AS $fn$
    SELECT
      raw_url IS NOT NULL
      AND (
        raw_url ILIKE '%cloudinary.com%'
        OR raw_url ILIKE '%res.cloudinary.com%'
        OR raw_url ~* '^/?public/'
        OR raw_url ~* '^/?(uploads|images|videos|static)/'
        OR raw_url ~* '^/?_next/static/'
        OR (
          raw_url ~* '^https?://[^/]+/(public|uploads|images|videos|static|_next/static)/'
          AND raw_url !~* '^https?://cdn\\.qey\\.ge/'
        )
      );
  $fn$;

  CREATE TEMP TABLE tmp_legacy_products (
    id uuid PRIMARY KEY
  ) ON COMMIT DROP;

  CREATE TEMP TABLE tmp_product_column_report (
    column_name text PRIMARY KEY,
    legacy_count bigint NOT NULL DEFAULT 0,
    cleaned_count bigint NOT NULL DEFAULT 0
  ) ON COMMIT DROP;

  SELECT to_regclass('public.product_media') IS NOT NULL INTO has_product_media;
  SELECT to_regclass('public.product_images') IS NOT NULL INTO has_product_images;
  SELECT to_regclass('public.products') IS NOT NULL INTO has_products;
  SELECT to_regclass('public.order_items') IS NOT NULL INTO has_order_items;
  SELECT to_regclass('public.wishlist_items') IS NOT NULL INTO has_wishlist_items;

  IF has_products THEN
    FOREACH column_name IN ARRAY candidate_product_columns LOOP
      IF EXISTS (
        SELECT 1
        FROM information_schema.columns c
        WHERE c.table_schema = 'public'
          AND c.table_name = 'products'
          AND c.column_name = column_name
      ) THEN
        existing_product_columns := array_append(existing_product_columns, column_name);
      END IF;
    END LOOP;
  END IF;

  -- Audit + cleanup for media tables
  IF has_product_media THEN
    SELECT COUNT(*) INTO product_media_legacy_count
    FROM public.product_media
    WHERE pg_temp.is_legacy_media_url(url);

    INSERT INTO tmp_legacy_products (id)
    SELECT DISTINCT product_id
    FROM public.product_media
    WHERE product_id IS NOT NULL
      AND pg_temp.is_legacy_media_url(url)
    ON CONFLICT DO NOTHING;

    DELETE FROM public.product_media
    WHERE pg_temp.is_legacy_media_url(url);
    GET DIAGNOSTICS product_media_cleaned = ROW_COUNT;
  END IF;

  IF has_product_images THEN
    SELECT COUNT(*) INTO product_images_legacy_count
    FROM public.product_images
    WHERE pg_temp.is_legacy_media_url(url);

    INSERT INTO tmp_legacy_products (id)
    SELECT DISTINCT product_id
    FROM public.product_images
    WHERE product_id IS NOT NULL
      AND pg_temp.is_legacy_media_url(url)
    ON CONFLICT DO NOTHING;

    DELETE FROM public.product_images
    WHERE pg_temp.is_legacy_media_url(url);
    GET DIAGNOSTICS product_images_cleaned = ROW_COUNT;
  END IF;

  -- Audit + cleanup for legacy media fields on products table
  IF has_products THEN
    FOREACH column_name IN ARRAY existing_product_columns LOOP
      column_legacy_count := 0;
      column_cleaned_count := 0;

      EXECUTE format(
        'SELECT COUNT(*)
         FROM public.products
         WHERE %1$I IS NOT NULL
           AND pg_temp.is_legacy_media_url(%1$I)',
        column_name
      ) INTO column_legacy_count;

      IF column_legacy_count > 0 THEN
        EXECUTE format(
          'INSERT INTO tmp_legacy_products (id)
           SELECT DISTINCT id
           FROM public.products
           WHERE %1$I IS NOT NULL
             AND pg_temp.is_legacy_media_url(%1$I)
           ON CONFLICT DO NOTHING',
          column_name
        );

        EXECUTE format(
          'UPDATE public.products
           SET %1$I = NULL
           WHERE %1$I IS NOT NULL
             AND pg_temp.is_legacy_media_url(%1$I)',
          column_name
        );
        GET DIAGNOSTICS column_cleaned_count = ROW_COUNT;
      END IF;

      INSERT INTO tmp_product_column_report (column_name, legacy_count, cleaned_count)
      VALUES (column_name, column_legacy_count, column_cleaned_count)
      ON CONFLICT (column_name) DO UPDATE
      SET legacy_count = EXCLUDED.legacy_count,
          cleaned_count = EXCLUDED.cleaned_count;
    END LOOP;
  END IF;

  SELECT COUNT(*) INTO candidate_products_count FROM tmp_legacy_products;

  -- Optional old-product cleanup:
  -- Delete only products touched by legacy media cleanup, with no remaining media,
  -- and never referenced by order_items.
  IF has_products AND has_order_items THEN
    delete_scope_sql := ' FROM public.products p WHERE p.id IN (SELECT id FROM tmp_legacy_products)'
      || ' AND NOT EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.product_id = p.id)';

    IF has_wishlist_items THEN
      delete_scope_sql := delete_scope_sql
        || ' AND NOT EXISTS (SELECT 1 FROM public.wishlist_items wi WHERE wi.product_id = p.id)';
    END IF;

    IF has_product_media THEN
      delete_scope_sql := delete_scope_sql
        || ' AND NOT EXISTS (SELECT 1 FROM public.product_media pm WHERE pm.product_id = p.id)';
    END IF;

    IF has_product_images THEN
      delete_scope_sql := delete_scope_sql
        || ' AND NOT EXISTS (SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id)';
    END IF;

    FOREACH column_name IN ARRAY existing_product_columns LOOP
      delete_scope_sql := delete_scope_sql || format(' AND p.%I IS NULL', column_name);
    END LOOP;

    EXECUTE 'SELECT COUNT(*)' || delete_scope_sql INTO deletable_products_count;
    EXECUTE 'DELETE' || delete_scope_sql;
    GET DIAGNOSTICS deleted_products_count = ROW_COUNT;
  END IF;

  -- Post-cleanup remaining legacy counts
  IF has_product_media THEN
    SELECT COUNT(*) INTO remaining_product_media_legacy_count
    FROM public.product_media
    WHERE pg_temp.is_legacy_media_url(url);
  END IF;

  IF has_product_images THEN
    SELECT COUNT(*) INTO remaining_product_images_legacy_count
    FROM public.product_images
    WHERE pg_temp.is_legacy_media_url(url);
  END IF;

  IF has_products THEN
    FOREACH column_name IN ARRAY existing_product_columns LOOP
      remaining_column_legacy_count := 0;
      EXECUTE format(
        'SELECT COUNT(*)
         FROM public.products
         WHERE %1$I IS NOT NULL
           AND pg_temp.is_legacy_media_url(%1$I)',
        column_name
      ) INTO remaining_column_legacy_count;
      total_products_fields_legacy_remaining := total_products_fields_legacy_remaining + remaining_column_legacy_count;
    END LOOP;

    SELECT COUNT(*)
    INTO remaining_legacy_products_count
    FROM tmp_legacy_products lp
    JOIN public.products p ON p.id = lp.id;
  END IF;

  -- Final report
  RAISE NOTICE '[media-cleanup] tables detected => product_media: %, product_images: %, products: %',
    has_product_media, has_product_images, has_products;

  RAISE NOTICE '[media-cleanup] legacy rows found => product_media: %, product_images: %, products columns total: %',
    product_media_legacy_count, product_images_legacy_count,
    COALESCE((SELECT SUM(legacy_count) FROM tmp_product_column_report), 0);

  RAISE NOTICE '[media-cleanup] rows cleaned      => product_media: %, product_images: %, products columns total: %',
    product_media_cleaned, product_images_cleaned,
    COALESCE((SELECT SUM(cleaned_count) FROM tmp_product_column_report), 0);

  FOR column_report IN
    SELECT column_name, legacy_count, cleaned_count
    FROM tmp_product_column_report
    ORDER BY column_name
  LOOP
    RAISE NOTICE '[media-cleanup] products.% => legacy found: %, cleaned: %',
      column_report.column_name, column_report.legacy_count, column_report.cleaned_count;
  END LOOP;

  RAISE NOTICE '[media-cleanup] candidate old products: %, deletable (safe): %, deleted: %',
    candidate_products_count, deletable_products_count, deleted_products_count;

  RAISE NOTICE '[media-cleanup] remaining legacy rows => product_media: %, product_images: %, products fields total: %',
    remaining_product_media_legacy_count, remaining_product_images_legacy_count, total_products_fields_legacy_remaining;

  RAISE NOTICE '[media-cleanup] old products still remaining: %',
    remaining_legacy_products_count;

  IF has_products AND NOT has_order_items THEN
    RAISE NOTICE '[media-cleanup] product deletion skipped because public.order_items table was not found.';
  END IF;
END
$$;
