-- Product badges + handmade category cleanup

-- 1) Remove forbidden handmade subcategories safely.
DO $$
DECLARE
  v_parent_id uuid;
  v_child_ids uuid[];
BEGIN
  SELECT id
  INTO v_parent_id
  FROM public.categories
  WHERE slug = 'xelnaketi-suvenirebi-da-naxatebi'
    AND parent_id IS NULL
  LIMIT 1;

  IF v_parent_id IS NULL THEN
    RETURN;
  END IF;

  SELECT COALESCE(array_agg(id), '{}'::uuid[])
  INTO v_child_ids
  FROM public.categories
  WHERE parent_id = v_parent_id;

  IF COALESCE(array_length(v_child_ids, 1), 0) = 0 THEN
    RETURN;
  END IF;

  UPDATE public.products
  SET category_id = v_parent_id,
      subcategory_id = NULL
  WHERE category_id = ANY (v_child_ids)
     OR subcategory_id = ANY (v_child_ids);

  DELETE FROM public.categories
  WHERE id = ANY (v_child_ids);
END
$$;

-- 2) Add badge columns.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_new boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_sale boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sale_percent integer;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'products_sale_percent_check'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_sale_percent_check
      CHECK (
        (is_sale = false AND sale_percent IS NULL)
        OR (is_sale = true AND sale_percent BETWEEN 1 AND 90)
      );
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_products_is_new ON public.products(is_new);
CREATE INDEX IF NOT EXISTS idx_products_is_sale ON public.products(is_sale);
