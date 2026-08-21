"use client";

import { useLanguage } from "./components/i18n/LanguageProvider";
import { Button } from "./components/ui/Button";
import { Card } from "./components/ui/Card";
import { LanguageSwitcher } from "./components/ui/LanguageSwitcher";

export default function Home() {
  const { copy } = useLanguage();

  return (
    <main>
      <header className="page-container flex items-center justify-between py-6">
        <a className="font-bold tracking-tight" href="#foundation">
          Snack <span className="text-primary">Delicias</span> MyA
        </a>
        <div className="flex items-center gap-5">
          <span className="eyebrow hidden sm:inline">{copy.header.kicker}</span>
          <LanguageSwitcher />
        </div>
      </header>

      <section className="section-spacing border-y border-border" id="foundation">
        <div className="page-container">
          <p className="eyebrow mb-5">{copy.hero.kicker}</p>
          <h1 className="display-heading max-w-4xl">{copy.hero.title}</h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-muted">
            {copy.hero.description}
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button href="#components">{copy.hero.primaryAction}</Button>
            <Button href="#components" variant="secondary">{copy.hero.secondaryAction}</Button>
          </div>
        </div>
      </section>

      <section className="section-spacing" id="components">
        <div className="page-container">
          <div className="mb-10 max-w-xl">
            <p className="eyebrow mb-3">{copy.components.kicker}</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{copy.components.title}</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {copy.components.cards.map((card) => (
              <Card key={card.label} {...card} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
