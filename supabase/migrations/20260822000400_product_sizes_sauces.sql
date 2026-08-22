-- Optional product customization: sizes M/L/XL and reusable sauces.
-- Existing products and order items remain valid without configuration rows.

create table if not exists public.product_sizes (
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null check (size in ('M', 'L', 'XL')),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (product_id, size)
);

create table if not exists public.sauces (
  id uuid primary key default gen_random_uuid(),
  name_es text not null,
  name_ar text not null,
  available boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.product_sauces (
  product_id uuid not null references public.products(id) on delete cascade,
  sauce_id uuid not null references public.sauces(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (product_id, sauce_id)
);

alter table public.order_items
  add column if not exists size text check (size is null or size in ('M', 'L', 'XL')),
  add column if not exists sauce_id uuid references public.sauces(id) on delete set null,
  add column if not exists sauce_name_es text,
  add column if not exists sauce_name_ar text;

create index if not exists product_sizes_product_id_idx on public.product_sizes(product_id);
create index if not exists product_sauces_product_id_idx on public.product_sauces(product_id);
create index if not exists product_sauces_sauce_id_idx on public.product_sauces(sauce_id);
create index if not exists sauces_available_idx on public.sauces(available);

 drop trigger if exists sauces_set_updated_at on public.sauces;
create trigger sauces_set_updated_at
before update on public.sauces
for each row execute function public.set_updated_at();

alter table public.product_sizes enable row level security;
alter table public.sauces enable row level security;
alter table public.product_sauces enable row level security;

drop policy if exists product_sizes_public_read on public.product_sizes;
create policy product_sizes_public_read
on public.product_sizes for select
to anon, authenticated
using (exists (select 1 from public.products where products.id = product_sizes.product_id and products.available = true));

drop policy if exists sauces_public_read on public.sauces;
create policy sauces_public_read
on public.sauces for select
to anon, authenticated
using (available = true);

drop policy if exists product_sauces_public_read on public.product_sauces;
create policy product_sauces_public_read
on public.product_sauces for select
to anon, authenticated
using (
  exists (select 1 from public.products where products.id = product_sauces.product_id and products.available = true)
  and exists (select 1 from public.sauces where sauces.id = product_sauces.sauce_id and sauces.available = true)
);

drop policy if exists product_sizes_admin_all on public.product_sizes;
create policy product_sizes_admin_all
on public.product_sizes for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists sauces_admin_all on public.sauces;
create policy sauces_admin_all
on public.sauces for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

drop policy if exists product_sauces_admin_all on public.product_sauces;
create policy product_sauces_admin_all
on public.product_sauces for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

comment on column public.order_items.size is 'Selected product size snapshot; nullable for products without sizes.';
comment on column public.order_items.sauce_name_es is 'Spanish sauce snapshot at order creation.';
comment on column public.order_items.sauce_name_ar is 'Arabic sauce snapshot at order creation.';
