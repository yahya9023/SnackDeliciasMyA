-- Snack Delicias MyA: initial category seed
-- Idempotent: existing rows with these deterministic ids or slugs are left unchanged.
-- No products, orders, users, credentials, or passwords are inserted.

insert into public.categories (
  id,
  name_es,
  name_ar,
  description_es,
  description_ar,
  slug,
  sort_order
)
values
  ('10000000-0000-4000-8000-000000000001', 'Hamburguesas', 'برغر', '', '', 'hamburguesas', 0),
  ('10000000-0000-4000-8000-000000000002', 'Bocadillos', 'سندويتشات', '', '', 'bocadillos', 1),
  ('10000000-0000-4000-8000-000000000003', 'Pizzas', 'بيتزا', '', '', 'pizzas', 2),
  ('10000000-0000-4000-8000-000000000004', 'Snacks', 'وجبات خفيفة', '', '', 'snacks', 3),
  ('10000000-0000-4000-8000-000000000005', 'Postres', 'حلويات', '', '', 'postres', 4),
  ('10000000-0000-4000-8000-000000000006', 'Bebidas', 'مشروبات', '', '', 'bebidas', 5)
on conflict do nothing;
