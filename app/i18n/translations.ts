export const locales = ["es", "ar"] as const;

export type Locale = (typeof locales)[number];

type TranslationCategory = {
  label: string;
  title: string;
  description: string;
  tone: string;
};

type TranslationProduct = {
  label: string;
  title: string;
  description: string;
  category: string;
};

export type TranslationCopy = {
  language: { label: string; switchTo: string };
  navigation: {
    home: string;
    menu: string;
    about: string;
    contact: string;
    open: string;
    close: string;
    menuCta: string;
  };
  hero: {
    kicker: string;
    title: string;
    description: string;
    primaryAction: string;
    secondaryAction: string;
    placeholder: string;
    note: string;
  };
  categories: {
    kicker: string;
    title: string;
    description: string;
    items: TranslationCategory[];
  };
  menu: {
    kicker: string;
    title: string;
    description: string;
    all: string;
    categoryCount: string;
    featured: string;
    unavailable: string;
    imagePlaceholder: string;
    discover: string;
    viewAll: string;
    size: string;
    sauce: string;
    chooseSauce: string;
  };
  favorites: {
    kicker: string;
    title: string;
    description: string;
    action: string;
    placeholder: string;
    add: string;
    items: TranslationProduct[];
  };
  moroccan: {
    kicker: string;
    title: string;
    description: string;
    action: string;
    placeholder: string;
    stamp: string;
  };
  fastFood: {
    kicker: string;
    title: string;
    description: string;
    action: string;
    placeholder: string;
    tags: string[];
  };
  finalCta: {
    kicker: string;
    title: string;
    description: string;
    action: string;
  };
  cart: {
    title: string;
    summary: string;
    empty: string;
    subtotal: string;
    checkout: string;
    unit: string;
    remove: string;
    add: string;
    reviewTitle: string;
    reviewDescription: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    notes: string;
    submit: string;
    processing: string;
    successTitle: string;
    successMessage: string;
    orderReference: string;
    total: string;
    pendingNotice: string;
    validationNameRequired: string;
    validationPhoneRequired: string;
    validationPhoneInvalid: string;
    validationEmailInvalid: string;
    validationNotesTooLong: string;
    validationCartRequired: string;
    validationProductInvalid: string;
    validationProductUnavailable: string;
    validationPriceInvalid: string;
    validationQuantityInvalid: string;
    genericError: string;
  };
  footer: {
    description: string;
    explore: string;
    contact: string;
    placeholders: {
      address: string;
      phone: string;
      hours: string;
      social: string;
    };
    rights: string;
  };
  admin: {
    loginTitle: string;
    loginDescription: string;
    email: string;
    password: string;
    login: string;
    loggingIn: string;
    invalidCredentials: string;
    accessDenied: string;
    dashboard: string;
    products: string;
    categories: string;
    orders: string;
    sales: string;
    logout: string;
    emptyProducts: string;
    emptyCategories: string;
    addProduct: string;
    editProduct: string;
    addCategory: string;
    editCategory: string;
    save: string;
    cancel: string;
    delete: string;
    nameEs: string;
    nameAr: string;
    descriptionEs: string;
    descriptionAr: string;
    priceCents: string;
    priceEuros: string;
    imageUrl: string;
    imageUpload: string;
    imageReplace: string;
    imageRemove: string;
    imageTypeError: string;
    imageSizeError: string;
    currentImage: string;
    slug: string;
    sortOrder: string;
    category: string;
    available: string;
    featured: string;
    noPrice: string;
    comingSoon: string;
    requestError: string;
    saved: string;
    deleted: string;
    confirmDelete: string;
    categoryHasProducts: string;
    forgotPassword: string;
    forgotPasswordDescription: string;
    sendResetLink: string;
    emailSent: string;
    backToLogin: string;
    newPassword: string;
    confirmPassword: string;
    passwordMismatch: string;
    resetPassword: string;
    resetSuccessful: string;
    linkExpired: string;
    invalidResetLink: string;
    genericAuthError: string;
  };
};

const spanish: TranslationCopy = {
  language: { label: "Idioma", switchTo: "العربية" },
  navigation: { home: "Inicio", menu: "Menú", about: "Sobre nosotros", contact: "Contacto", open: "Abrir menú", close: "Cerrar menú", menuCta: "Ver menú" },
  hero: { kicker: "Hecho para compartir", title: "Sabores que hacen volver", description: "Especialidades marroquíes, tacos, burgers, pizzas, dulces y mucho más.", primaryAction: "Ver menú", secondaryAction: "Descubrir nuestras especialidades", placeholder: "Aquí irá la fotografía principal del restaurante", note: "SABORES DE MARRUECOS · ACTITUD DE SNACK" },
  categories: {
    kicker: "Para cada antojo", title: "Un menú con muchas historias que contar.", description: "De la pastilla familiar al taco que te salva la noche, hay un sabor esperándote.",
    items: [
      { label: "01", title: "Especialidades marroquíes", description: "Recetas llenas de aroma y memoria.", tone: "terracotta" },
      { label: "02", title: "Dulces marroquíes", description: "Pequeños bocados para celebrar.", tone: "saffron" },
      { label: "03", title: "Tacos", description: "Crujientes, generosos y con carácter.", tone: "olive" },
      { label: "04", title: "Burgers", description: "Clásicos con nuestro toque.", tone: "charcoal" },
      { label: "05", title: "Pizza", description: "Para compartir, o no.", tone: "rose" },
      { label: "06", title: "Zumos y bebidas", description: "El frescor que completa el plan.", tone: "mint" },
    ],
  },
  menu: { kicker: "La carta", title: "Elige tu próximo antojo.", description: "Explora nuestras categorías y descubre una mezcla de tradición marroquí y favoritos de snack.", all: "Todo", categoryCount: "productos", featured: "Favorito", unavailable: "No disponible por ahora", imagePlaceholder: "Imagen pendiente", discover: "Descubrir", viewAll: "Ver todos", size: "Tamaño", sauce: "Salsa", chooseSauce: "Elige una salsa" },
  favorites: {
    kicker: "Los favoritos", title: "Más pedidos", description: "Lo que vuelve a la mesa una y otra vez.", action: "Ver todo el menú", placeholder: "Imagen pendiente", add: "Descubrir",
    items: [
      { label: "01", title: "Tacos gratinados", description: "Relleno generoso, salsa y una capa dorada irresistible.", category: "Tacos" },
      { label: "02", title: "Tacos pizza", description: "El encuentro perfecto entre dos antojos.", category: "Tacos" },
      { label: "03", title: "Pastilla", description: "Capas delicadas y el contraste dulce-salado de Marruecos.", category: "Marruecos" },
      { label: "04", title: "Msemen", description: "Hojaldre marroquí para empezar el día con calma.", category: "Marruecos" },
      { label: "05", title: "Briwat", description: "Crujiente por fuera, lleno de sabor por dentro.", category: "Dulces" },
      { label: "06", title: "Ghriyba", description: "Un bocado dulce, casero y delicadamente quebradizo.", category: "Dulces" },
    ],
  },
  moroccan: { kicker: "Desde Marruecos, con cariño", title: "El sabor de Marruecos", description: "Descubre nuestras especialidades marroquíes, preparadas para compartir momentos y sabores.", action: "Descubrir especialidades", placeholder: "Aquí irá una imagen de nuestras especialidades marroquíes", stamp: "Recetas con historia" },
  fastFood: { kicker: "El lado snack", title: "Antojos con actitud", description: "Tacos, tacos gratinados, tacos pizza, burgers y pizza para cuando quieres algo contundente.", action: "Explorar el lado snack", placeholder: "Aquí irá una imagen de nuestros snacks", tags: ["Tacos", "Gratinados", "Burgers", "Pizza"] },
  finalCta: { kicker: "Tu próximo antojo empieza aquí", title: "¿Qué te apetece hoy?", description: "Descubre todo lo que tenemos preparado para ti.", action: "Ver el menú" },
  cart: { title: "Carrito", summary: "Resumen del pedido", empty: "Tu carrito está vacío.", subtotal: "Subtotal", checkout: "Ir al pago", unit: "ud.", remove: "Quitar", add: "Añadir", reviewTitle: "Revisa tu pedido", reviewDescription: "Completa tus datos y comprueba antes de enviar.", customerName: "Nombre y apellidos", customerPhone: "Teléfono", customerEmail: "Correo electrónico (opcional)", notes: "Notas (opcional)", submit: "Confirmar pedido", processing: "Enviando pedido…", successTitle: "Pedido recibido", successMessage: "Pedido recibido. El pago está pendiente de confirmación.", orderReference: "Referencia", total: "Total", pendingNotice: "El pago está pendiente de confirmación.", validationNameRequired: "El nombre es obligatorio.", validationPhoneRequired: "El teléfono es obligatorio.", validationPhoneInvalid: "Introduce un teléfono válido.", validationEmailInvalid: "Introduce un correo electrónico válido.", validationNotesTooLong: "Las notas no pueden superar 400 caracteres.", validationCartRequired: "Añade al menos un producto al carrito.", validationProductInvalid: "Uno de los productos no es válido.", validationProductUnavailable: "Uno de los productos ya no está disponible.", validationPriceInvalid: "Hay un precio no válido en tu carrito.", validationQuantityInvalid: "La cantidad de algún producto no es válida.", genericError: "No se pudo crear el pedido. Inténtalo de nuevo." },
  footer: { description: "Especialidades marroquíes y favoritos de snack, preparados para disfrutarlos a tu manera.", explore: "Explorar", contact: "Información", placeholders: { address: "Dirección próximamente", phone: "Teléfono próximamente", hours: "Horarios próximamente", social: "Redes sociales próximamente" }, rights: "Todos los derechos reservados." },
  admin: { loginTitle: "Acceso de administración", loginDescription: "Inicia sesión para gestionar el contenido del restaurante.", email: "Correo electrónico", password: "Contraseña", login: "Iniciar sesión", loggingIn: "Iniciando sesión…", invalidCredentials: "No se pudo iniciar sesión. Comprueba tus datos.", accessDenied: "Esta cuenta no tiene acceso de administrador activo.", dashboard: "Panel de administración", products: "Productos", categories: "Categorías", orders: "Pedidos", sales: "Ventas", logout: "Cerrar sesión", emptyProducts: "Todavía no hay productos en la base de datos.", emptyCategories: "Todavía no hay categorías en la base de datos.", addProduct: "Añadir producto", editProduct: "Editar producto", addCategory: "Añadir categoría", editCategory: "Editar categoría", save: "Guardar", cancel: "Cancelar", delete: "Eliminar", nameEs: "Nombre en español", nameAr: "Nombre en árabe", descriptionEs: "Descripción en español", descriptionAr: "Descripción en árabe", priceCents: "Precio en céntimos", priceEuros: "Precio en euros", imageUrl: "URL de imagen", imageUpload: "Imagen del producto", imageReplace: "Reemplazar imagen", imageRemove: "Quitar imagen", currentImage: "Imagen actual", imageTypeError: "Selecciona una imagen JPG, PNG o WEBP.", imageSizeError: "La imagen no puede superar los 5 MB.", slug: "Slug", sortOrder: "Orden", category: "Categoría", available: "Disponible", featured: "Destacado", noPrice: "Sin precio", comingSoon: "Esta sección estará disponible en una próxima etapa.", requestError: "No se pudo completar la operación.", saved: "Cambios guardados.", deleted: "Elemento eliminado.", confirmDelete: "¿Seguro que quieres eliminar este elemento?", categoryHasProducts: "No se puede eliminar esta categoría mientras tenga productos asociados.", forgotPassword: "¿Olvidaste tu contraseña?", forgotPasswordDescription: "Te enviaremos un enlace seguro para crear una nueva contraseña.", sendResetLink: "Enviar enlace de recuperación", emailSent: "Si existe una cuenta con ese correo, recibirás un enlace para restablecer la contraseña.", backToLogin: "Volver al inicio de sesión", newPassword: "Nueva contraseña", confirmPassword: "Confirmar contraseña", passwordMismatch: "Las contraseñas no coinciden.", resetPassword: "Restablecer contraseña", resetSuccessful: "Contraseña actualizada. Ya puedes iniciar sesión.", linkExpired: "Este enlace ha caducado.", invalidResetLink: "El enlace de recuperación no es válido o ha caducado.", genericAuthError: "No se pudo completar la operación de autenticación." },
};

const arabic: TranslationCopy = {
  language: { label: "اللغة", switchTo: "Español" },
  navigation: { home: "الرئيسية", menu: "القائمة", about: "من نحن", contact: "اتصل بنا", open: "فتح القائمة", close: "إغلاق القائمة", menuCta: "عرض القائمة" },
  hero: { kicker: "صُنع للمشاركة", title: "نكهات تجعلك تعود من جديد", description: "تخصصات مغربية، تاكوس، برغر، بيتزا، حلويات وأكثر بكثير.", primaryAction: "عرض القائمة", secondaryAction: "اكتشف تخصصاتنا", placeholder: "ستُضاف هنا الصورة الرئيسية للمطعم", note: "نكهات المغرب · روح السناك" },
  categories: {
    kicker: "لكل رغبة", title: "قائمة تحمل الكثير من الحكايات.", description: "من البسطيلة العائلية إلى التاكو الذي ينقذ ليلتك، هناك نكهة بانتظارك.",
    items: [
      { label: "٠١", title: "تخصصات مغربية", description: "وصفات غنية بالعطر والذكريات.", tone: "terracotta" },
      { label: "٠٢", title: "حلويات مغربية", description: "لقيمات صغيرة للاحتفال.", tone: "saffron" },
      { label: "٠٣", title: "تاكوس", description: "مقرمشة وسخية ومليئة بالشخصية.", tone: "olive" },
      { label: "٠٤", title: "برغر", description: "كلاسيكيات بلمستنا الخاصة.", tone: "charcoal" },
      { label: "٠٥", title: "بيتزا", description: "للمشاركة، أو لا.", tone: "rose" },
      { label: "٠٦", title: "عصائر ومشروبات", description: "انتعاش يكمل خطتك.", tone: "mint" },
    ],
  },
  menu: { kicker: "القائمة", title: "اختر رغبتك القادمة.", description: "استكشف فئاتنا واكتشف مزيجاً من التقاليد المغربية ومفضلات السناك.", all: "الكل", categoryCount: "منتجات", featured: "مفضل", unavailable: "غير متوفر حالياً", imagePlaceholder: "صورة قريباً", discover: "اكتشف", viewAll: "عرض الكل", size: "الحجم", sauce: "الصلصة", chooseSauce: "اختر صلصة" },
  favorites: {
    kicker: "المفضلة", title: "الأكثر طلباً", description: "ما يعود إلى المائدة مرة بعد مرة.", action: "عرض القائمة كاملة", placeholder: "صورة قريباً", add: "اكتشف",
    items: [
      { label: "٠١", title: "تاكوس غراتان", description: "حشوة سخية وصلصة وطبقة ذهبية لا تقاوم.", category: "تاكوس" },
      { label: "٠٢", title: "تاكوس بيتزا", description: "اللقاء المثالي بين رغبتين.", category: "تاكوس" },
      { label: "٠٣", title: "بسطيلة", description: "طبقات رقيقة وتباين حلو ومالح من المغرب.", category: "مغرب" },
      { label: "٠٤", title: "مسمن", description: "فطيرة مغربية لبدء اليوم بهدوء.", category: "مغرب" },
      { label: "٠٥", title: "بريوات", description: "مقرمشة من الخارج ومليئة بالنكهة من الداخل.", category: "حلويات" },
      { label: "٠٦", title: "غريبة", description: "لقمة حلوة منزلية هشة برقة.", category: "حلويات" },
    ],
  },
  moroccan: { kicker: "من المغرب، بمحبة", title: "نكهة المغرب", description: "اكتشف تخصصاتنا المغربية المحضرة لمشاركة اللحظات والنكهات.", action: "اكتشف التخصصات", placeholder: "ستُضاف هنا صورة لتخصصاتنا المغربية", stamp: "وصفات لها حكاية" },
  fastFood: { kicker: "جانب السناك", title: "رغبات بشخصية", description: "تاكوس، تاكوس غراتان، تاكوس بيتزا، برغر وبيتزا عندما ترغب في وجبة مشبعة.", action: "استكشف جانب السناك", placeholder: "ستُضاف هنا صورة سناكاتنا", tags: ["تاكوس", "غراتان", "برغر", "بيتزا"] },
  finalCta: { kicker: "رغبتك القادمة تبدأ هنا", title: "ماذا تشتهي اليوم؟", description: "اكتشف كل ما حضرناه لك.", action: "عرض القائمة" },
  cart: { title: "السلة", summary: "ملخص الطلب", empty: "سلة التسوق فارغة.", subtotal: "المجموع الفرعي", checkout: "الذهاب إلى الدفع", unit: "وحدة", remove: "إزالة", add: "أضف", reviewTitle: "راجع طلبك", reviewDescription: "أكمل بياناتك وتحقق من الطلب قبل الإرسال.", customerName: "الاسم الكامل", customerPhone: "الهاتف", customerEmail: "البريد الإلكتروني (اختياري)", notes: "ملاحظات (اختياري)", submit: "تأكيد الطلب", processing: "جارٍ إرسال الطلب…", successTitle: "تم استلام الطلب", successMessage: "تم استلام الطلب. يتم التحقق من الدفع pendiente.", orderReference: "المرجع", total: "الإجمالي", pendingNotice: "الدفع في انتظار التأكيد.", validationNameRequired: "الاسم مطلوب.", validationPhoneRequired: "الهاتف مطلوب.", validationPhoneInvalid: "أدخل هاتفاً صالحاً.", validationEmailInvalid: "أدخل بريدًا إلكترونيًا صحيحًا.", validationNotesTooLong: "لا يمكن أن تزيد الملاحظات عن 400 حرف.", validationCartRequired: "أضف منتجاً واحداً على الأقل إلى السلة.", validationProductInvalid: "أحد المنتجات غير صالح.", validationProductUnavailable: "أحد المنتجات لم يعد متاحاً.", validationPriceInvalid: "هناك سعر غير صالح في سلة التسوق.", validationQuantityInvalid: "كمية أحد المنتجات غير صالحة.", genericError: "تعذر إنشاء الطلب. حاول مرة أخرى." },
  footer: { description: "تخصصات مغربية ومفضلات السناك، محضرة لتستمتع بها بطريقتك.", explore: "استكشف", contact: "معلومات", placeholders: { address: "العنوان قريباً", phone: "الهاتف قريباً", hours: "ساعات العمل قريباً", social: "وسائل التواصل قريباً" }, rights: "جميع الحقوق محفوظة." },
  admin: { loginTitle: "دخول الإدارة", loginDescription: "سجّل الدخول لإدارة محتوى المطعم.", email: "البريد الإلكتروني", password: "كلمة المرور", login: "تسجيل الدخول", loggingIn: "جارٍ تسجيل الدخول…", invalidCredentials: "تعذر تسجيل الدخول. تحقق من بياناتك.", accessDenied: "هذا الحساب لا يملك صلاحية مدير نشطة.", dashboard: "لوحة الإدارة", products: "المنتجات", categories: "الفئات", orders: "الطلبات", sales: "المبيعات", logout: "تسجيل الخروج", emptyProducts: "لا توجد منتجات في قاعدة البيانات بعد.", emptyCategories: "لا توجد فئات في قاعدة البيانات بعد.", addProduct: "إضافة منتج", editProduct: "تعديل المنتج", addCategory: "إضافة فئة", editCategory: "تعديل الفئة", save: "حفظ", cancel: "إلغاء", delete: "حذف", nameEs: "الاسم بالإسبانية", nameAr: "الاسم بالعربية", descriptionEs: "الوصف بالإسبانية", descriptionAr: "الوصف بالعربية", priceCents: "السعر بالسنتيم", priceEuros: "السعر باليورو", imageUrl: "رابط الصورة", imageUpload: "صورة المنتج", imageReplace: "استبدال الصورة", imageRemove: "إزالة الصورة", currentImage: "الصورة الحالية", imageTypeError: "اختر صورة بصيغة JPG أو PNG أو WEBP.", imageSizeError: "يجب ألا يتجاوز حجم الصورة 5 ميغابايت.", slug: "المعرّف", sortOrder: "الترتيب", category: "الفئة", available: "متاح", featured: "مميز", noPrice: "بدون سعر", comingSoon: "هذا القسم سيكون متاحاً في مرحلة قادمة.", requestError: "تعذر إتمام العملية.", saved: "تم حفظ التغييرات.", deleted: "تم الحذف.", confirmDelete: "هل أنت متأكد من حذف هذا العنصر؟", categoryHasProducts: "لا يمكن حذف هذه الفئة ما دامت تحتوي على منتجات مرتبطة بها.", forgotPassword: "هل نسيت كلمة المرور؟", forgotPasswordDescription: "سنرسل لك رابطاً آمناً لإنشاء كلمة مرور جديدة.", sendResetLink: "إرسال رابط الاستعادة", emailSent: "إذا كان هناك حساب بهذا البريد، فستصلك رسالة لإعادة تعيين كلمة المرور.", backToLogin: "العودة إلى تسجيل الدخول", newPassword: "كلمة المرور الجديدة", confirmPassword: "تأكيد كلمة المرور", passwordMismatch: "كلمتا المرور غير متطابقتين.", resetPassword: "إعادة تعيين كلمة المرور", resetSuccessful: "تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن.", linkExpired: "انتهت صلاحية هذا الرابط.", invalidResetLink: "رابط الاستعادة غير صالح أو انتهت صلاحيته.", genericAuthError: "تعذر إتمام عملية المصادقة." },
};

export const translations: Record<Locale, TranslationCopy> = { es: spanish, ar: arabic };

export function getTranslationCopy(locale: Locale): TranslationCopy {
  return translations[locale];
}