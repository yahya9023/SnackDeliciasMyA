"use client";

import { CategoryCard } from "./components/home/CategoryCard";
import { FeaturePanel } from "./components/home/FeaturePanel";
import { HomeFooter } from "./components/home/HomeFooter";
import { HomeHeader } from "./components/home/HomeHeader";
import { ImagePlaceholder } from "./components/home/ImagePlaceholder";
import { ProductCard } from "./components/home/ProductCard";
import { useLanguage } from "./components/i18n/LanguageProvider";
import { Button } from "./components/ui/Button";

export default function Home() {
  const { copy } = useLanguage();

  return (
    <main>
      <HomeHeader />

      <section className="hero-section" id="home">
        <div className="page-container hero-section__inner">
          <div className="hero-section__copy">
            <p className="eyebrow">{copy.hero.kicker}</p>
            <h1 className="display-heading">{copy.hero.title}</h1>
            <p className="hero-section__description">{copy.hero.description}</p>
            <div className="hero-section__actions">
              <Button href="#menu">{copy.hero.primaryAction}</Button>
              <Button href="#about" variant="secondary">{copy.hero.secondaryAction}</Button>
            </div>
          </div>
          <div className="hero-section__visual">
            <ImagePlaceholder label={copy.hero.placeholder} tone="terracotta" />
            <span className="hero-section__note">{copy.hero.note}</span>
            <span className="hero-section__badge">M<br /><small>MyA</small></span>
          </div>
        </div>
      </section>

      <section className="section-spacing" id="menu">
        <div className="page-container">
          <div className="section-intro">
            <div>
              <p className="eyebrow">{copy.categories.kicker}</p>
              <h2>{copy.categories.title}</h2>
            </div>
            <p>{copy.categories.description}</p>
          </div>
          <div className="category-grid">
            {copy.categories.items.map((category) => (
              <CategoryCard key={category.label} {...category} />
            ))}
          </div>
        </div>
      </section>

      <section className="section-spacing section-tinted">
        <div className="page-container">
          <div className="section-intro section-intro--favorites">
            <div>
              <p className="eyebrow">{copy.favorites.kicker}</p>
              <h2>{copy.favorites.title}</h2>
            </div>
            <div>
              <p>{copy.favorites.description}</p>
              <a className="text-link" href="#menu">{copy.favorites.action}<span aria-hidden="true"> ↗</span></a>
            </div>
          </div>
          <div className="product-grid">
            {copy.favorites.items.map((product) => (
              <ProductCard key={product.label} {...product} placeholder={copy.favorites.placeholder} action={copy.favorites.add} />
            ))}
          </div>
        </div>
      </section>

      <section className="section-spacing" id="about">
        <div className="page-container feature-stack">
          <FeaturePanel {...copy.moroccan} id="moroccan" variant="moroccan" />
          <FeaturePanel {...copy.fastFood} id="fast-food" variant="fast" />
        </div>
      </section>

      <section className="final-cta">
        <div className="page-container final-cta__inner">
          <p className="eyebrow">{copy.finalCta.kicker}</p>
          <h2>{copy.finalCta.title}</h2>
          <p>{copy.finalCta.description}</p>
          <Button href="#menu">{copy.finalCta.action}</Button>
        </div>
      </section>

      <HomeFooter />
    </main>
  );
}
