-- Checkout shipping fields + fulfillment workflow

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'fulfillment_status'
  ) THEN
    CREATE TYPE public.fulfillment_status AS ENUM (
      'new',
      'packing',
      'shipped',
      'delivered',
      'canceled'
    );
  END IF;
END
$$;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_phone text,
  ADD COLUMN IF NOT EXISTS ship_country text NOT NULL DEFAULT 'საქართველო',
  ADD COLUMN IF NOT EXISTS ship_city text,
  ADD COLUMN IF NOT EXISTS ship_address1 text,
  ADD COLUMN IF NOT EXISTS ship_address2 text,
  ADD COLUMN IF NOT EXISTS ship_notes text,
  ADD COLUMN IF NOT EXISTS fulfillment public.fulfillment_status NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_note text;

CREATE INDEX IF NOT EXISTS idx_orders_fulfillment ON public.orders(fulfillment);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc ON public.orders(created_at DESC);

-- Existing paid orders keep meaningful paid_at.
UPDATE public.orders
SET paid_at = COALESCE(paid_at, created_at)
WHERE status = 'paid' AND paid_at IS NULL;

-- Orders RLS: owner can read/select + insert own rows; updates/deletes are admin-only.
DROP POLICY IF EXISTS "orders_owner_select" ON public.orders;
CREATE POLICY "orders_owner_select" ON public.orders
FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "orders_auth_insert" ON public.orders;
CREATE POLICY "orders_auth_insert" ON public.orders
FOR INSERT WITH CHECK (
  auth.role() = 'authenticated'
  AND user_id = auth.uid()
);

DROP POLICY IF EXISTS "orders_owner_update" ON public.orders;
DROP POLICY IF EXISTS "orders_admin_update" ON public.orders;
CREATE POLICY "orders_admin_update" ON public.orders
FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "orders_admin_manage" ON public.orders;
CREATE POLICY "orders_admin_manage" ON public.orders
FOR DELETE USING (public.is_admin());

-- Order items insert must point to caller-owned order or admin.
DROP POLICY IF EXISTS "order_items_auth_insert" ON public.order_items;
CREATE POLICY "order_items_auth_insert" ON public.order_items
FOR INSERT WITH CHECK (
  public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = order_items.order_id
      AND o.user_id = auth.uid()
  )
);

-- Review eligibility must rely on fulfillment=delivered.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'reviews'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS "reviews_owner_insert" ON public.reviews';
    EXECUTE $policy$
      CREATE POLICY "reviews_owner_insert" ON public.reviews
      FOR INSERT WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid() = user_id
        AND EXISTS (
          SELECT 1
          FROM public.orders o
          WHERE o.id = reviews.order_id
            AND o.user_id = auth.uid()
            AND o.fulfillment = 'delivered'
        )
        AND NOT EXISTS (
          SELECT 1
          FROM public.reviews r
          WHERE r.order_id = reviews.order_id
        )
      )
    $policy$;
  END IF;
END
$$;
