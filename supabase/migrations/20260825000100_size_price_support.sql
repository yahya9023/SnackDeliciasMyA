-- Backward-compatible size pricing: keep legacy product.price_cents as the fallback,
-- while allowing each selected size row to carry an override price.

alter table public.product_sizes
  add column if not exists price_cents integer check (price_cents is null or price_cents >= 0);

comment on column public.product_sizes.price_cents is 'Optional per-size override for products that price by size. If null, the legacy products.price_cents value is used.';
