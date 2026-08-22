export type MenuCategoryId =
  | "moroccan"
  | "sweets"
  | "tacos"
  | "burgers"
  | "pizza"
  | "drinks";

export type MenuProduct = {
  id: string;
  databaseId?: string;
  name: { es: string; ar: string };
  description: { es: string; ar: string };
  category: MenuCategoryId;
  price?: number;
  image?: string;
  imageUrl?: string;
  available?: boolean;
  featured: boolean;
  sizes?: ProductSize[];
  sauces?: ProductSauce[];
};

export type ProductSize = "M" | "L" | "XL";
export type ProductSauce = { id: string; name: { es: string; ar: string } };

export type MenuCategory = {
  id: MenuCategoryId;
  name: { es: string; ar: string };
  description: { es: string; ar: string };
  tone: string;
};

export const menuCategories: MenuCategory[] = [
  { id: "moroccan", name: { es: "Especialidades marroquíes", ar: "تخصصات مغربية" }, description: { es: "Recetas llenas de aroma y memoria.", ar: "وصفات غنية بالعطر والذكريات." }, tone: "terracotta" },
  { id: "sweets", name: { es: "Dulces marroquíes", ar: "حلويات مغربية" }, description: { es: "Pequeños bocados para celebrar.", ar: "لقيمات صغيرة للاحتفال." }, tone: "saffron" },
  { id: "tacos", name: { es: "Tacos", ar: "تاكوس" }, description: { es: "Crujientes, generosos y con carácter.", ar: "مقرمشة وسخية ومليئة بالشخصية." }, tone: "olive" },
  { id: "burgers", name: { es: "Burgers", ar: "برغر" }, description: { es: "Clásicos con nuestro toque.", ar: "كلاسيكيات بلمستنا الخاصة." }, tone: "charcoal" },
  { id: "pizza", name: { es: "Pizza", ar: "بيتزا" }, description: { es: "Para compartir, o no.", ar: "للمشاركة، أو لا." }, tone: "rose" },
  { id: "drinks", name: { es: "Zumos y bebidas", ar: "عصائر ومشروبات" }, description: { es: "El frescor que completa el plan.", ar: "انتعاش يكمل خطتك." }, tone: "mint" },
];

export const menuProducts: MenuProduct[] = [
  { id: "pastilla", name: { es: "Pastilla", ar: "بسطيلة" }, description: { es: "Capas delicadas y el contraste dulce-salado de Marruecos.", ar: "طبقات رقيقة وتباين حلو ومالح من المغرب." }, category: "moroccan", featured: true, price: 890 },
  { id: "msemen", name: { es: "Msemen", ar: "مسمن" }, description: { es: "Hojaldre marroquí para empezar el día con calma.", ar: "فطيرة مغربية لبدء اليوم بهدوء." }, category: "moroccan", featured: true, price: 750 },
  { id: "moroccan-tea", name: { es: "Té marroquí", ar: "شاي مغربي" }, description: { es: "Una pausa aromática para compartir.", ar: "استراحة عطرية للمشاركة." }, category: "moroccan", featured: false, price: 420 },
  { id: "briwat", name: { es: "Briwat", ar: "بريوات" }, description: { es: "Crujiente por fuera, lleno de sabor por dentro.", ar: "مقرمشة من الخارج ومليئة بالنكهة من الداخل." }, category: "sweets", featured: true, price: 620 },
  { id: "ghriyba", name: { es: "Ghriyba", ar: "غريبة" }, description: { es: "Un bocado dulce, casero y delicadamente quebradizo.", ar: "لقمة حلوة منزلية هشة برقة." }, category: "sweets", featured: true, price: 580 },
  { id: "baqlawa", name: { es: "Baqlawa", ar: "بقلاوة" }, description: { es: "Capas finas con un toque dulce y crujiente.", ar: "طبقات رقيقة بلمسة حلوة ومقرمشة." }, category: "sweets", featured: false, price: 660 },
  { id: "moroccan-halwa", name: { es: "Halwa marroquí", ar: "حلوى مغربية" }, description: { es: "Dulce tradicional para disfrutar despacio.", ar: "حلوى تقليدية للاستمتاع بها بهدوء." }, category: "sweets", featured: false, price: 610 },
  { id: "tacos", name: { es: "Tacos", ar: "تاكوس" }, description: { es: "Relleno generoso, salsa y mucho carácter.", ar: "حشوة سخية وصلصة وشخصية مميزة." }, category: "tacos", featured: true, price: 950 },
  { id: "tacos-gratinados", name: { es: "Tacos gratinados", ar: "تاكوس غراتان" }, description: { es: "Una capa dorada irresistible sobre nuestro taco.", ar: "طبقة ذهبية لا تقاوم فوق تاكوسنا." }, category: "tacos", featured: true, price: 1120 },
  { id: "tacos-pizza", name: { es: "Tacos pizza", ar: "تاكوس بيتزا" }, description: { es: "El encuentro perfecto entre dos antojos.", ar: "اللقاء المثالي بين رغبتين." }, category: "tacos", featured: true, price: 1090 },
  { id: "tacos-gratinados-pizza", name: { es: "Tacos gratinados pizza", ar: "تاكوس غراتان بيتزا" }, description: { es: "Taco, pizza y gratinado en un solo antojo.", ar: "تاكوس وبيتزا وغراتان في رغبة واحدة." }, category: "tacos", featured: false, price: 1180 },
  { id: "burger", name: { es: "Burger", ar: "برغر" }, description: { es: "Un clásico contundente preparado a nuestra manera.", ar: "كلاسيكية مشبعة محضرة بطريقتنا." }, category: "burgers", featured: false, price: 1260 },
  { id: "burger-gratinado", name: { es: "Burger gratinado", ar: "برغر غراتان" }, description: { es: "Nuestro burger con una capa dorada y sabrosa.", ar: "برغرنا مع طبقة ذهبية شهية." }, category: "burgers", featured: true, price: 1390 },
  { id: "pizza", name: { es: "Pizza", ar: "بيتزا" }, description: { es: "Para compartir, o guardarla toda para ti.", ar: "للمشاركة، أو الاحتفاظ بها لك." }, category: "pizza", featured: true, price: 1450 },
  { id: "fresh-juices", name: { es: "Zumos naturales", ar: "عصائر طبيعية" }, description: { es: "El frescor que completa el plan.", ar: "الانتعاش الذي يكمل خطتك." }, category: "drinks", featured: false, price: 480 },
  { id: "other-drinks", name: { es: "Otras bebidas", ar: "مشروبات أخرى" }, description: { es: "Algo refrescante para acompañar.", ar: "مشروب منعش لمرافقة وجبتك." }, category: "drinks", featured: false, price: 390 },
];