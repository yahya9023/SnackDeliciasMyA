-- Snack Delicias MyA: initial Supabase database foundation
-- No seed data or credentials are included in this migration.

create extension if not exists pgcrypto;

do $$
begin
  create type public.order_status as enum (
    'pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_status as enum (
    'pending', 'paid', 'failed', 'refunded'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.admin_role as enum ('owner', 'manager', 'staff');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name_es text not null,
  name_ar text not null,
  description_es text not null default '',
  description_ar text not null default '',
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name_es text not null,
  name_ar text not null,
  description_es text not null default '',
  description_ar text not null default '',
  price_cents integer check (price_cents is null or price_cents >= 0),
  image_url text,
  available boolean not null default true,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  status public.order_status not null default 'pending',
  total_cents integer not null check (total_cents >= 0),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name_es text not null,
  product_name_ar text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity > 0),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  status public.payment_status not null default 'pending',
  amount_cents integer not null check (amount_cents >= 0),
  provider text not null,
  provider_payment_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  role public.admin_role not null default 'staff',
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists products_category_id_idx on public.products(category_id);
create index if not exists products_available_featured_idx on public.products(available, featured);
create index if not exists categories_sort_order_idx on public.categories(sort_order);
create index if not exists orders_status_created_at_idx on public.orders(status, created_at desc);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);
create index if not exists payments_order_id_idx on public.payments(order_id);
create index if not exists payments_status_idx on public.payments(status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

drop trigger if exists admin_users_set_updated_at on public.admin_users;
create trigger admin_users_set_updated_at
before update on public.admin_users
for each row execute function public.set_updated_at();

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where id = auth.uid()
      and active = true
  );
$$;

revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to anon, authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.admin_users enable row level security;

-- The public website may read only the menu that is currently visible.
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists products_public_read on public.products;
create policy products_public_read
on public.products for select
to anon, authenticated
using (available = true);

-- All management and order/payment access is restricted to active admin users.
-- Customer order creation will be added through a validated server-side flow later.
drop policy if exists categories_admin_all on public.categories;
create policy categories_admin_all
on public.categories for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists products_admin_all on public.products;
create policy products_admin_all
on public.products for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists orders_admin_all on public.orders;
create policy orders_admin_all
on public.orders for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists order_items_admin_all on public.order_items;
create policy order_items_admin_all
on public.order_items for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists payments_admin_all on public.payments;
create policy payments_admin_all
on public.payments for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read
on public.admin_users for select
to authenticated
using (id = auth.uid());

drop policy if exists admin_users_admin_all on public.admin_users;
create policy admin_users_admin_all
on public.admin_users for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());
