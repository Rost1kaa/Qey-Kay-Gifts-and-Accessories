-- Remove forbidden subcategories under handmade category and normalize product references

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
  WHERE parent_id = v_parent_id
    AND slug IN ('suvenirebi', 'naxatebi');

  IF COALESCE(array_length(v_child_ids, 1), 0) = 0 THEN
    RETURN;
  END IF;

  -- Preserve product links by moving any child-category references to the parent category.
  -- Covers both legacy rows where category_id points to a child and rows using subcategory_id.
  UPDATE public.products
  SET category_id = v_parent_id,
      subcategory_id = NULL
  WHERE category_id = ANY (v_child_ids)
     OR subcategory_id = ANY (v_child_ids);

  DELETE FROM public.categories
  WHERE id = ANY (v_child_ids);
END
$$;
