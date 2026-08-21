"use client";

import { useLanguage } from "../i18n/LanguageProvider";

export function LanguageSwitcher() {
  const { locale, copy, setLocale } = useLanguage();
  const nextLocale = locale === "es" ? "ar" : "es";

  return (
    <button
      aria-label={`${copy.language.label}: ${copy.language.switchTo}`}
      className="rounded-lg border border-border px-3 py-2 text-xs font-bold transition-colors hover:border-secondary hover:bg-surface-muted"
      onClick={() => setLocale(nextLocale)}
      type="button"
    >
      {copy.language.switchTo}
    </button>
  );
}