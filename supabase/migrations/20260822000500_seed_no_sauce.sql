-- Add the explicit no-sauce choice to the existing reusable sauce catalog.
-- Idempotent by exact Spanish display name; no product assignments are changed.

insert into public.sauces (name_es, name_ar, available)
select 'Sin salsas', 'بدون صلصة', true
where not exists (
  select 1
  from public.sauces
  where name_es = 'Sin salsas'
);
