-- Snack Delicias MyA: complete initial category seed
-- Idempotent: deterministic ids update the intended rows instead of creating duplicates.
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
  (
    '10000000-0000-4000-8000-000000000001',
    'Hamburguesas',
    'برغر',
    'Hamburguesas preparadas al momento con ingredientes llenos de sabor.',
    'برغر محضر طازجاً بمكونات غنية بالنكهة.',
    'hamburguesas',
    1
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Bocadillos',
    'سندويتشات',
    'Bocadillos generosos para disfrutar en cualquier momento.',
    'سندويتشات سخية للاستمتاع بها في أي وقت.',
    'bocadillos',
    2
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'Pizzas',
    'بيتزا',
    'Pizzas recién preparadas para compartir o disfrutar a tu manera.',
    'بيتزا محضرة طازجة للمشاركة أو للاستمتاع بها بطريقتك.',
    'pizzas',
    3
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'Snacks',
    'وجبات خفيفة',
    'Favoritos de snack para saciar cada antojo.',
    'وجبات خفيفة مفضلة لإرضاء كل رغبة.',
    'snacks',
    4
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    'Postres',
    'حلويات',
    'Dulces y postres para terminar con un toque especial.',
    'حلويات لإنهاء وجبتك بلمسة مميزة.',
    'postres',
    5
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'Bebidas',
    'مشروبات',
    'Bebidas y zumos para acompañar cada momento.',
    'مشروبات وعصائر ترافق كل لحظة.',
    'bebidas',
    6
  )
on conflict (id) do update set
  name_es = excluded.name_es,
  name_ar = excluded.name_ar,
  description_es = excluded.description_es,
  description_ar = excluded.description_ar,
  slug = excluded.slug,
  sort_order = excluded.sort_order;
