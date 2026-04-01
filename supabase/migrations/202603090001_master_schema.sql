-- Master schema migration (fresh install target)
-- This file represents the final intended schema state.
-- It is idempotent for safe re-runs.

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Types
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'order_status'
  ) THEN
    CREATE TYPE public.order_status AS ENUM (
      'pending_payment',
      'paid',
      'failed',
      'canceled',
      'shipped',
      'delivered'
    );
  END IF;
END
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'order_status'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'order_status'
      AND e.enumlabel = 'shipped'
  ) THEN
    ALTER TYPE public.order_status ADD VALUE 'shipped';
  END IF;
END
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'order_status'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'order_status'
      AND e.enumlabel = 'delivered'
  ) THEN
    ALTER TYPE public.order_status ADD VALUE 'delivered';
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'user_role'
  ) THEN
    CREATE TYPE public.user_role AS ENUM ('customer', 'admin');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'fulfillment_status'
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

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'product_media_type'
  ) THEN
    CREATE TYPE public.product_media_type AS ENUM ('image', 'video');
  END IF;
END
$$;

-- Tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  role public.user_role NOT NULL DEFAULT 'customer',
  full_name text,
  phone text,
  location_text text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ka text NOT NULL,
  slug text NOT NULL UNIQUE,
  parent_id uuid REFERENCES public.categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ka text NOT NULL,
  slug text NOT NULL UNIQUE,
  description_ka text NOT NULL,
  price_gel numeric(12,2) NOT NULL CHECK (price_gel >= 0),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  subcategory_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  featured boolean NOT NULL DEFAULT false,
  is_new boolean NOT NULL DEFAULT false,
  is_sale boolean NOT NULL DEFAULT false,
  sale_percent integer,
  stock integer NOT NULL CHECK (stock >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.product_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  type public.product_media_type NOT NULL DEFAULT 'image',
  position integer NOT NULL CHECK (position > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  total_gel numeric(12,2) NOT NULL CHECK (total_gel >= 0),
  status public.order_status NOT NULL DEFAULT 'pending_payment',
  payment_provider text NOT NULL,
  payment_intent_id text,
  customer_name text,
  customer_phone text,
  ship_country text NOT NULL DEFAULT U&'\10E1\10D0\10E5\10D0\10E0\10D7\10D5\10D4\10DA\10DD',
  ship_city text,
  ship_address1 text,
  ship_address2 text,
  ship_notes text,
  fulfillment public.fulfillment_status NOT NULL DEFAULT 'new',
  paid_at timestamptz,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  qty integer NOT NULL CHECK (qty > 0),
  unit_price_gel numeric(12,2) NOT NULL CHECK (unit_price_gel >= 0)
);

CREATE TABLE IF NOT EXISTS public.page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  anon_id text NOT NULL,
  ts timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL UNIQUE,
  payload_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.app_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level text NOT NULL CHECK (level IN ('info', 'warn', 'error')),
  message text NOT NULL,
  context_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  admin_note text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(order_id)
);

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.static_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug IN ('about', 'terms', 'privacy', 'rules', 'privacy-info')),
  title text NOT NULL,
  path text NOT NULL UNIQUE,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure evolved columns exist on older installs
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS location_text text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_new boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_sale boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sale_percent integer;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_phone text,
  ADD COLUMN IF NOT EXISTS ship_country text NOT NULL DEFAULT U&'\10E1\10D0\10E5\10D0\10E0\10D7\10D5\10D4\10DA\10DD',
  ADD COLUMN IF NOT EXISTS ship_city text,
  ADD COLUMN IF NOT EXISTS ship_address1 text,
  ADD COLUMN IF NOT EXISTS ship_address2 text,
  ADD COLUMN IF NOT EXISTS ship_notes text,
  ADD COLUMN IF NOT EXISTS fulfillment public.fulfillment_status NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_note text;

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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON public.products(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(featured);
CREATE INDEX IF NOT EXISTS idx_products_is_new ON public.products(is_new);
CREATE INDEX IF NOT EXISTS idx_products_is_sale ON public.products(is_sale);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_media_product_position ON public.product_media(product_id, position);
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_intent ON public.orders(payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_orders_fulfillment ON public.orders(fulfillment);
CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_page_views_path_ts ON public.page_views(path, ts DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_product_ts ON public.page_views(product_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_payment_events_provider_ts ON public.payment_events(provider, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_app_logs_level_ts ON public.app_logs(level, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_is_published ON public.reviews(is_published);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at_desc ON public.reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_items_user_id ON public.wishlist_items(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_items_product_id ON public.wishlist_items(product_id);
CREATE INDEX IF NOT EXISTS idx_static_pages_slug ON public.static_pages(slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_static_pages_path_unique ON public.static_pages(path);

INSERT INTO public.static_pages (slug, title, path, content)
VALUES
  (
    'rules',
    U&'\10EC\10D4\10E1\10D4\10D1\10D8 \10D3\10D0 \10DE\10D8\10E0\10DD\10D1\10D4\10D1\10D8',
    '/rules',
    U&'\10D9\10D4\10D7\10D8\10DA\10D8 \10D8\10E7\10DD\10E1 \10D7\10E5\10D5\10D4\10DC\10D8 \10DB\10DD\10D1\10E0\10EB\10D0\10DC\10D4\10D1\10D0 Qey-\10D6\10D4.\000A\000A\10E9\10D5\10D4\10DC\10D8 \10D5\10D4\10D1\10D2\10D5\10D4\10E0\10D3\10D8\10E1 \10D2\10D0\10DB\10DD\10E7\10D4\10DC\10D4\10D1\10D8\10D7 \10D7\10E5\10D5\10D4\10DC \10D4\10D7\10D0\10DC\10EE\10DB\10D4\10D1\10D8\10D7 \10EC\10D8\10DC\10D0\10DB\10D3\10D4\10D1\10D0\10E0\10D4 \10EC\10D4\10E1\10D4\10D1\10E1\10D0 \10D3\10D0 \10DE\10D8\10E0\10DD\10D1\10D4\10D1\10E1.\000A\000A\10E8\10D4\10D9\10D5\10D4\10D7\10D8\10E1 \10D2\10D0\10DC\10D7\10D0\10D5\10E1\10D4\10D1\10D8\10E1\10D0\10E1 \10DB\10DD\10DB\10EE\10DB\10D0\10E0\10D4\10D1\10D4\10DA\10D8 \10DE\10D0\10E1\10E3\10EE\10D8\10E1\10DB\10D2\10D4\10D1\10D4\10DA\10D8\10D0 \10DB\10D8\10D7\10D8\10D7\10D4\10D1\10E3\10DA\10D8 \10D8\10DC\10E4\10DD\10E0\10DB\10D0\10EA\10D8\10D8\10E1 \10E1\10D8\10EC\10DD\10E0\10D4\10D6\10D4.\000A\000A\10D9\10DD\10DB\10DE\10D0\10DC\10D8\10D0 \10D8\10E2\10DD\10D5\10D4\10D1\10E1 \10E3\10E4\10DA\10D4\10D1\10D0\10E1, \10E1\10D0\10ED\10D8\10E0\10DD\10D4\10D1\10D8\10E1 \10E8\10D4\10DB\10D7\10EE\10D5\10D4\10D5\10D0\10E8\10D8 \10D2\10D0\10DC\10D0\10D0\10EE\10DA\10DD\10E1 \10DE\10D8\10E0\10DD\10D1\10D4\10D1\10D8.\000A\000A\10D3\10D0\10DB\10D0\10E2\10D4\10D1\10D8\10D7\10D8 \10D8\10DC\10E4\10DD\10E0\10DB\10D0\10EA\10D8\10D8\10E1\10D7\10D5\10D8\10E1 \10D3\10D0\10D2\10D5\10D8\10D9\10D0\10D5\10E8\10D8\10E0\10D3\10D8\10D7 \10DB\10D8\10D7\10D8\10D7\10D4\10D1\10E3\10DA \10E1\10D0\10D9\10DD\10DC\10E2\10D0\10E5\10E2\10DD \10D0\10E0\10EE\10D4\10D1\10D6\10D4.'
  ),
  (
    'privacy-info',
    U&'\10D8\10DC\10E4\10DD\10E0\10DB\10D0\10EA\10D8\10D8\10E1 \10D9\10DD\10DC\10E4\10D8\10D3\10D4\10DC\10EA\10D8\10D0\10DA\10E3\10E0\10DD\10D1\10D0',
    '/privacy',
    U&'Qey \10DE\10D0\10E2\10D8\10D5\10E1 \10E1\10EA\10D4\10DB\10E1 \10DB\10DD\10DB\10EE\10DB\10D0\10E0\10D4\10D1\10DA\10D8\10E1 \10DE\10D4\10E0\10E1\10DD\10DC\10D0\10DA\10E3\10E0 \10DB\10DD\10DC\10D0\10EA\10D4\10DB\10D4\10D1\10E1.\000A\000A\10E9\10D5\10D4\10DC \10D5\10D8\10E7\10D4\10DC\10D4\10D1\10D7 \10DB\10DD\10EC\10DD\10D3\10D4\10D1\10E3\10DA \10D8\10DC\10E4\10DD\10E0\10DB\10D0\10EA\10D8\10D0\10E1 \10DB\10EE\10DD\10DA\10DD\10D3 \10E8\10D4\10D9\10D5\10D4\10D7\10D8\10E1 \10D3\10D0\10DB\10E3\10E8\10D0\10D5\10D4\10D1\10D8\10E1\10D0 \10D3\10D0 \10DB\10DD\10DB\10EE\10DB\10D0\10E0\10D4\10D1\10D4\10DA\10D7\10D0\10DC \10D9\10DD\10DB\10E3\10DC\10D8\10D9\10D0\10EA\10D8\10D8\10E1\10D7\10D5\10D8\10E1.\000A\000A\10D7\10E5\10D5\10D4\10DC\10D8 \10D8\10DC\10E4\10DD\10E0\10DB\10D0\10EA\10D8\10D0 \10D0\10E0 \10D2\10D0\10D3\10D0\10D4\10EA\10D4\10DB\10D0 \10DB\10D4\10E1\10D0\10DB\10D4 \10DB\10EE\10D0\10E0\10D4\10E1, \10D2\10D0\10E0\10D3\10D0 \10D9\10D0\10DC\10DD\10DC\10D8\10D7 \10D2\10D0\10D7\10D5\10D0\10DA\10D8\10E1\10EC\10D8\10DC\10D4\10D1\10E3\10DA\10D8 \10E8\10D4\10DB\10D7\10EE\10D5\10D4\10D5\10D4\10D1\10D8\10E1\10D0.\000A\000A\10E1\10D0\10ED\10D8\10E0\10DD\10D4\10D1\10D8\10E1 \10E8\10D4\10DB\10D7\10EE\10D5\10D4\10D5\10D0\10E8\10D8 \10D9\10DD\10DC\10E4\10D8\10D3\10D4\10DC\10EA\10D8\10D0\10DA\10E3\10E0\10DD\10D1\10D8\10E1 \10DE\10DD\10DA\10D8\10E2\10D8\10D9\10D0 \10E8\10D4\10D8\10EB\10DA\10D4\10D1\10D0 \10D2\10D0\10DC\10D0\10D0\10EE\10DA\10D3\10D4\10E1.'
  )
ON CONFLICT (slug) DO NOTHING;

-- Functions
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.static_pages ENABLE ROW LEVEL SECURITY;

-- Policies: profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE USING (auth.uid() = id OR public.is_admin()) WITH CHECK (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
FOR INSERT WITH CHECK (auth.uid() = id OR public.is_admin());

-- Policies: categories/products/media public read
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
FOR SELECT USING (true);

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
FOR SELECT USING (true);

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_public_read" ON public.product_images
FOR SELECT USING (true);

DROP POLICY IF EXISTS "product_media_public_read" ON public.product_media;
CREATE POLICY "product_media_public_read" ON public.product_media
FOR SELECT USING (true);

-- Policies: categories/products/media admin manage
DROP POLICY IF EXISTS "categories_admin_manage" ON public.categories;
CREATE POLICY "categories_admin_manage" ON public.categories
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_admin_manage" ON public.products;
CREATE POLICY "products_admin_manage" ON public.products
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_images_admin_manage" ON public.product_images;
CREATE POLICY "product_images_admin_manage" ON public.product_images
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_media_admin_manage" ON public.product_media;
CREATE POLICY "product_media_admin_manage" ON public.product_media
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "static_pages_public_read" ON public.static_pages;
CREATE POLICY "static_pages_public_read" ON public.static_pages
FOR SELECT USING (true);

DROP POLICY IF EXISTS "static_pages_admin_manage" ON public.static_pages;
CREATE POLICY "static_pages_admin_manage" ON public.static_pages
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Policies: orders/order_items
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

DROP POLICY IF EXISTS "order_items_owner_select" ON public.order_items;
CREATE POLICY "order_items_owner_select" ON public.order_items
FOR SELECT USING (
  EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = order_items.order_id
      AND (o.user_id = auth.uid() OR public.is_admin())
  )
);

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

DROP POLICY IF EXISTS "order_items_admin_manage" ON public.order_items;
CREATE POLICY "order_items_admin_manage" ON public.order_items
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Policies: analytics/events/logs
DROP POLICY IF EXISTS "page_views_insert_any" ON public.page_views;
CREATE POLICY "page_views_insert_any" ON public.page_views
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "page_views_admin_read" ON public.page_views;
CREATE POLICY "page_views_admin_read" ON public.page_views
FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "payment_events_admin_read" ON public.payment_events;
CREATE POLICY "payment_events_admin_read" ON public.payment_events
FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "payment_events_admin_manage" ON public.payment_events;
CREATE POLICY "payment_events_admin_manage" ON public.payment_events
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "app_logs_admin_manage" ON public.app_logs;
CREATE POLICY "app_logs_admin_manage" ON public.app_logs
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Policies: reviews
DROP POLICY IF EXISTS "reviews_public_read_published" ON public.reviews;
CREATE POLICY "reviews_public_read_published" ON public.reviews
FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS "reviews_owner_select" ON public.reviews;
CREATE POLICY "reviews_owner_select" ON public.reviews
FOR SELECT USING (auth.uid() = user_id);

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
      AND o.fulfillment = 'delivered'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.reviews r
    WHERE r.order_id = reviews.order_id
  )
);

DROP POLICY IF EXISTS "reviews_admin_read_all" ON public.reviews;
CREATE POLICY "reviews_admin_read_all" ON public.reviews
FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "reviews_admin_update_all" ON public.reviews;
DROP POLICY IF EXISTS "reviews_admin_update" ON public.reviews;
CREATE POLICY "reviews_admin_update" ON public.reviews
FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reviews_owner_update" ON public.reviews;

DROP POLICY IF EXISTS "reviews_admin_delete_all" ON public.reviews;
CREATE POLICY "reviews_admin_delete_all" ON public.reviews
FOR DELETE USING (public.is_admin());

-- Policies: wishlist
DROP POLICY IF EXISTS "wishlist_select_own" ON public.wishlist_items;
CREATE POLICY "wishlist_select_own" ON public.wishlist_items
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "wishlist_insert_own" ON public.wishlist_items;
CREATE POLICY "wishlist_insert_own" ON public.wishlist_items
FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wishlist_delete_own" ON public.wishlist_items;
CREATE POLICY "wishlist_delete_own" ON public.wishlist_items
FOR DELETE USING (auth.uid() = user_id);
