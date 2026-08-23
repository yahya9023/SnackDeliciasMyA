"use client";

import { FeaturePanel } from "./components/home/FeaturePanel";
import { HomeFooter } from "./components/home/HomeFooter";
import { HomeHeader } from "./components/home/HomeHeader";
import { ImagePlaceholder } from "./components/home/ImagePlaceholder";
import { ProductCard } from "./components/home/ProductCard";
import { useLanguage } from "./components/i18n/LanguageProvider";
import { createSupabaseBrowserClient } from "./lib/supabase/client";
import { MenuSection } from "./components/menu/MenuSection";
import { Button } from "./components/ui/Button";
import { HomeScrollReveal } from "./components/home/HomeScrollReveal";
import { useEffect, useState } from "react";
import { menuProducts } from "./data/menu-data";

export default function Home() {
  const { copy } = useLanguage();
  const [homepageImages, setHomepageImages] = useState<Record<number, string>>({});
  const [favoriteImages, setFavoriteImages] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    void createSupabaseBrowserClient()
      .from("homepage_images")
      .select("slot, image_url")
      .order("slot")
      .then(({ data }: { data: Array<{ slot: number | null; image_url: string | null }> | null }) => {
        if (!active) return;
        const nextImages: Record<number, string> = {};
        for (const image of data ?? []) {
          if (typeof image.slot === "number" && typeof image.image_url === "string" && image.image_url) nextImages[image.slot] = image.image_url;
        }
        setHomepageImages(nextImages);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    void createSupabaseBrowserClient()
      .from("products")
      .select("slug, image_url")
      .then(({ data }: { data: Array<{ slug: string | null; image_url: string | null }> | null }) => {
        if (!active) return;
        const imagesBySlug: Record<string, string> = {};
        for (const product of data ?? []) {
          if (product.slug && product.image_url) imagesBySlug[product.slug] = product.image_url;
        }
        setFavoriteImages(imagesBySlug);
      });
    return () => { active = false; };
  }, []);

  return (
    <main className="home-page">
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
            <ImagePlaceholder
              decoding="async"
              fetchPriority="high"
              height={900}
              imageUrl={homepageImages[1]}
              label={copy.hero.placeholder}
              loading="eager"
              tone="terracotta"
              width={1200}
            />
            <span className="hero-section__note">{copy.hero.note}</span>
            <span className="hero-section__badge">M<br /><small>MyA</small></span>
          </div>
        </div>
      </section>

      <HomeScrollReveal className="home-menu-reveal">
        <MenuSection />
      </HomeScrollReveal>

      <section className="section-spacing section-tinted">
        <div className="page-container">
          <HomeScrollReveal className="home-favorites-intro">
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
          </HomeScrollReveal>
          <div className="product-grid">
            {copy.favorites.items.map((product) => (
              <HomeScrollReveal className="home-card-reveal" delay={copy.favorites.items.indexOf(product) * 70} key={product.label}>
                <ProductCard {...product} actionHref={(() => {
                  const matchingProduct = menuProducts.find((menuProduct) => menuProduct.name.es === product.title || menuProduct.name.ar === product.title);
                  return matchingProduct ? `#menu-product-${matchingProduct.id}` : "#menu";
                })()} imageUrl={favoriteImages[menuProducts.find((menuProduct) => menuProduct.name.es === product.title || menuProduct.name.ar === product.title)?.id ?? ""]} placeholder={copy.favorites.placeholder} action={copy.favorites.add} />
              </HomeScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-spacing" id="about">
        <div className="page-container feature-stack">
          <HomeScrollReveal>
            <FeaturePanel {...copy.moroccan} id="moroccan" imageUrl={homepageImages[2]} variant="moroccan" />
          </HomeScrollReveal>
          <HomeScrollReveal delay={80}>
            <FeaturePanel {...copy.fastFood} id="fast-food" imageUrl={homepageImages[3]} variant="fast" />
          </HomeScrollReveal>
        </div>
      </section>

      <HomeScrollReveal className="home-final-reveal">
        <section className="final-cta">
          <div className="page-container final-cta__inner">
          <p className="eyebrow">{copy.finalCta.kicker}</p>
          <h2>{copy.finalCta.title}</h2>
          <p>{copy.finalCta.description}</p>
          <Button href="#menu">{copy.finalCta.action}</Button>
          </div>
        </section>
      </HomeScrollReveal>

      <HomeFooter />
    </main>
  );
}
