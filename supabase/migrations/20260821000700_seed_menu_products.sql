-- Snack Delicias MyA: initial public product catalog.
-- Insert-only and safe to rerun: existing slugs are preserved unchanged.

DO $$
BEGIN
  IF (
    SELECT count(*)
    FROM public.categories
    WHERE slug IN ('snacks', 'postres', 'hamburguesas', 'pizzas', 'bebidas')
  ) <> 5 THEN
    RAISE EXCEPTION 'Required product seed categories are missing';
  END IF;
END $$;

WITH menu_products (slug, category_slug, name_es, name_ar, description_es, description_ar, price_cents, available, featured, sort_order) AS (
  VALUES
    ('pastilla', 'snacks', 'Pastilla', 'بسطيلة', 'Capas delicadas y el contraste dulce-salado de Marruecos.', 'طبقات رقيقة وتباين حلو ومالح من المغرب.', 890, true, true, 0),
    ('msemen', 'snacks', 'Msemen', 'مسمن', 'Hojaldre marroquí para empezar el día con calma.', 'فطيرة مغربية لبدء اليوم بهدوء.', 750, true, true, 1),
    ('moroccan-tea', 'snacks', 'Té marroquí', 'شاي مغربي', 'Una pausa aromática para compartir.', 'استراحة عطرية للمشاركة.', 420, true, false, 2),
    ('briwat', 'postres', 'Briwat', 'بريوات', 'Crujiente por fuera, lleno de sabor por dentro.', 'مقرمشة من الخارج ومليئة بالنكهة من الداخل.', 620, true, true, 3),
    ('ghriyba', 'postres', 'Ghriyba', 'غريبة', 'Un bocado dulce, casero y delicadamente quebradizo.', 'لقمة حلوة منزلية هشة برقة.', 580, true, true, 4),
    ('baqlawa', 'postres', 'Baqlawa', 'بقلاوة', 'Capas finas con un toque dulce y crujiente.', 'طبقات رقيقة بلمسة حلوة ومقرمشة.', 660, true, false, 5),
    ('moroccan-halwa', 'postres', 'Halwa marroquí', 'حلوى مغربية', 'Dulce tradicional para disfrutar despacio.', 'حلوى تقليدية للاستمتاع بها بهدوء.', 610, true, false, 6),
    ('tacos', 'snacks', 'Tacos', 'تاكوس', 'Relleno generoso, salsa y mucho carácter.', 'حشوة سخية وصلصة وشخصية مميزة.', 950, true, true, 7),
    ('tacos-gratinados', 'snacks', 'Tacos gratinados', 'تاكوس غراتان', 'Una capa dorada irresistible sobre nuestro taco.', 'طبقة ذهبية لا تقاوم فوق تاكوسنا.', 1120, true, true, 8),
    ('tacos-pizza', 'snacks', 'Tacos pizza', 'تاكوس بيتزا', 'El encuentro perfecto entre dos antojos.', 'اللقاء المثالي بين رغبتين.', 1090, true, true, 9),
    ('tacos-gratinados-pizza', 'snacks', 'Tacos gratinados pizza', 'تاكوس غراتان بيتزا', 'Taco, pizza y gratinado en un solo antojo.', 'تاكوس وبيتزا وغراتان في رغبة واحدة.', 1180, true, false, 10),
    ('burger', 'hamburguesas', 'Burger', 'برغر', 'Un clásico contundente preparado a nuestra manera.', 'كلاسيكية مشبعة محضرة بطريقتنا.', 1260, true, false, 11),
    ('burger-gratinado', 'hamburguesas', 'Burger gratinado', 'برغر غراتان', 'Nuestro burger con una capa dorada y sabrosa.', 'برغرنا مع طبقة ذهبية شهية.', 1390, true, true, 12),
    ('pizza', 'pizzas', 'Pizza', 'بيتزا', 'Para compartir, o guardarla toda para ti.', 'للمشاركة، أو الاحتفاظ بها لك.', 1450, true, true, 13),
    ('fresh-juices', 'bebidas', 'Zumos naturales', 'عصائر طبيعية', 'El frescor que completa el plan.', 'الانتعاش الذي يكمل خطتك.', 480, true, false, 14),
    ('other-drinks', 'bebidas', 'Otras bebidas', 'مشروبات أخرى', 'Algo refrescante para acompañar.', 'مشروب منعش لمرافقة وجبتك.', 390, true, false, 15)
)
INSERT INTO public.products (
  category_id,
  slug,
  name_es,
  name_ar,
  description_es,
  description_ar,
  price_cents,
  image_url,
  available,
  featured,
  sort_order
)
SELECT
  categories.id,
  menu_products.slug,
  menu_products.name_es,
  menu_products.name_ar,
  menu_products.description_es,
  menu_products.description_ar,
  menu_products.price_cents,
  NULL,
  menu_products.available,
  menu_products.featured,
  menu_products.sort_order
FROM menu_products
JOIN public.categories AS categories
  ON categories.slug = menu_products.category_slug
ON CONFLICT (slug) DO NOTHING;
