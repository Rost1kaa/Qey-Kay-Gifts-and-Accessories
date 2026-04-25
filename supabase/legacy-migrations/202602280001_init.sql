-- Enable UUID generation
create extension if not exists pgcrypto;

-- Roles and helper checks (idempotent for SQL editor reruns)
do $$
begin
  if not exists (select 1 from pg_type where typname = 'order_status' and typnamespace = 'public'::regnamespace) then
    create type public.order_status as enum ('pending_payment', 'paid', 'failed', 'canceled');
  end if;
end
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role' and typnamespace = 'public'::regnamespace) then
    create type public.user_role as enum ('customer', 'admin');
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name_ka text not null,
  slug text not null unique,
  parent_id uuid references public.categories(id) on delete cascade
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name_ka text not null,
  slug text not null unique,
  description_ka text not null,
  price_gel numeric(12,2) not null check (price_gel >= 0),
  category_id uuid not null references public.categories(id) on delete restrict,
  subcategory_id uuid references public.categories(id) on delete set null,
  featured boolean not null default false,
  stock integer not null check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  sort_order integer not null default 0
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  total_gel numeric(12,2) not null check (total_gel >= 0),
  status public.order_status not null default 'pending_payment',
  payment_provider text not null,
  payment_intent_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  qty integer not null check (qty > 0),
  unit_price_gel numeric(12,2) not null check (unit_price_gel >= 0)
);

create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  product_id uuid references public.products(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  anon_id text not null,
  ts timestamptz not null default now()
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null unique,
  payload_json jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.app_logs (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('info', 'warn', 'error')),
  message text not null,
  context_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_parent on public.categories(parent_id);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_subcategory on public.products(subcategory_id);
create index if not exists idx_products_featured on public.products(featured);
create index if not exists idx_product_images_product on public.product_images(product_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_payment_intent on public.orders(payment_intent_id);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_page_views_path_ts on public.page_views(path, ts desc);
create index if not exists idx_page_views_product_ts on public.page_views(product_id, ts desc);
create index if not exists idx_payment_events_provider_ts on public.payment_events(provider, created_at desc);
create index if not exists idx_app_logs_level_ts on public.app_logs(level, created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.page_views enable row level security;
alter table public.payment_events enable row level security;
alter table public.app_logs enable row level security;

-- profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update using (auth.uid() = id or public.is_admin()) with check (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
for insert with check (auth.uid() = id or public.is_admin());

-- categories + products public read
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories
for select using (true);

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
for select using (true);

drop policy if exists "product_images_public_read" on public.product_images;
create policy "product_images_public_read" on public.product_images
for select using (true);

drop policy if exists "categories_admin_manage" on public.categories;
create policy "categories_admin_manage" on public.categories
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_admin_manage" on public.products;
create policy "products_admin_manage" on public.products
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product_images_admin_manage" on public.product_images;
create policy "product_images_admin_manage" on public.product_images
for all using (public.is_admin()) with check (public.is_admin());

-- orders and order items
drop policy if exists "orders_owner_select" on public.orders;
create policy "orders_owner_select" on public.orders
for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "orders_auth_insert" on public.orders;
create policy "orders_auth_insert" on public.orders
for insert with check (auth.role() = 'authenticated');

drop policy if exists "orders_owner_update" on public.orders;
create policy "orders_owner_update" on public.orders
for update using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "orders_admin_manage" on public.orders;
create policy "orders_admin_manage" on public.orders
for delete using (public.is_admin());

drop policy if exists "order_items_owner_select" on public.order_items;
create policy "order_items_owner_select" on public.order_items
for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and (o.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "order_items_auth_insert" on public.order_items;
create policy "order_items_auth_insert" on public.order_items
for insert with check (auth.role() = 'authenticated' or public.is_admin());

drop policy if exists "order_items_admin_manage" on public.order_items;
create policy "order_items_admin_manage" on public.order_items
for all using (public.is_admin()) with check (public.is_admin());

-- page views can be inserted anonymously for analytics, read by admins
drop policy if exists "page_views_insert_any" on public.page_views;
create policy "page_views_insert_any" on public.page_views
for insert with check (true);

drop policy if exists "page_views_admin_read" on public.page_views;
create policy "page_views_admin_read" on public.page_views
for select using (public.is_admin());

-- payment events: service role/admin only
drop policy if exists "payment_events_admin_read" on public.payment_events;
create policy "payment_events_admin_read" on public.payment_events
for select using (public.is_admin());

drop policy if exists "payment_events_admin_manage" on public.payment_events;
create policy "payment_events_admin_manage" on public.payment_events
for all using (public.is_admin()) with check (public.is_admin());

-- app logs for admin observability
drop policy if exists "app_logs_admin_manage" on public.app_logs;
create policy "app_logs_admin_manage" on public.app_logs
for all using (public.is_admin()) with check (public.is_admin());
