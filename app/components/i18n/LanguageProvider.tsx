"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getTranslationCopy, type Locale, type TranslationCopy } from "../../i18n/translations";

type LanguageContextValue = {
  locale: Locale;
  copy: TranslationCopy;
  setLocale: (locale: Locale) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("es");
  const copy = getTranslationCopy(locale);

  const changeLocale = (nextLocale: Locale) => {
    if (nextLocale === "es" || nextLocale === "ar") {
      setLocale(nextLocale);
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  return (
    <LanguageContext.Provider value={{ locale, copy, setLocale: changeLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
}