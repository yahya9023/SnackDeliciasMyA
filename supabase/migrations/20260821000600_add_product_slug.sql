-- Snack Delicias MyA: stable product slug for storefront identity.
-- Nullable for compatibility with existing product rows.

alter table public.products
  add column if not exists slug text;

create unique index if not exists products_slug_key
  on public.products(slug);
