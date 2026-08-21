export const locales = ["es", "ar"] as const;

export type Locale = (typeof locales)[number];

export const translations = {
  es: {
    language: {
      label: "Idioma",
      switchTo: "العربية",
    },
    header: { kicker: "Base de diseño" },
    hero: {
      kicker: "Comida reconfortante marroquí",
      title: "Una base cálida para algo delicioso.",
      description:
        "Un lenguaje visual pensado para dulces marroquíes, comida callejera y el espíritu generoso de Snack Delicias MyA.",
      primaryAction: "Acción principal",
      secondaryAction: "Acción secundaria",
    },
    components: {
      kicker: "Componentes principales",
      title: "Simple, táctil y listo para reutilizar.",
      cards: [
        { label: "01", title: "Paleta cálida", description: "El rojo especiado lidera la experiencia y el azafrán queda reservado para los momentos que merecen atención." },
        { label: "02", title: "Jerarquía clara", description: "Una tipografía expresiva se combina con una sans-serif serena para facilitar la lectura." },
        { label: "03", title: "Estructura suave", description: "Bordes redondeados, líneas finas y sombras contenidas mantienen la interfaz cercana." },
      ],
    },
  },
  ar: {
    language: {
      label: "اللغة",
      switchTo: "Español",
    },
    header: { kicker: "أساس التصميم" },
    hero: {
      kicker: "مأكولات مغربية تبعث على الراحة",
      title: "أساس دافئ لشيء شهي.",
      description:
        "لغة بصرية مدروسة للحلويات المغربية وأطعمة الشارع وروح الكرم في Snack Delicias MyA.",
      primaryAction: "الإجراء الأساسي",
      secondaryAction: "الإجراء الثانوي",
    },
    components: {
      kicker: "المكونات الأساسية",
      title: "بسيط وملموس وجاهز لإعادة الاستخدام.",
      cards: [
        { label: "٠١", title: "لوحة دافئة", description: "يقود الأحمر المستوحى من التوابل التجربة، بينما يُستخدم الزعفران للحظات التي تستحق الانتباه." },
        { label: "٠٢", title: "تسلسل واضح", description: "يتناغم الخط التعبيري مع خط sans-serif هادئ لتسهيل القراءة." },
        { label: "٠٣", title: "بنية ناعمة", description: "تحافظ الحواف المستديرة والخطوط الرقيقة والظلال الهادئة على واجهة ودودة." },
      ],
    },
  },
} satisfies Record<Locale, unknown>;

export type TranslationCopy = (typeof translations)[Locale];