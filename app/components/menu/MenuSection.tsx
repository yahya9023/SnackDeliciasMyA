"use client";

import { useEffect, useState } from "react";
import { menuCategories, menuProducts, type MenuCategoryId } from "../../data/menu-data";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";
import { useCart } from "../cart/CartContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { MenuCategory } from "./MenuCategory";

export function MenuSection() {
  const { locale, copy } = useLanguage();
  const { migrateProductIds } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<MenuCategoryId | "all">("all");
  const [liveProducts, setLiveProducts] = useState<Record<string, { id: string; available: boolean }>>({});

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      const { data, error } = await createSupabaseBrowserClient()
        .from("products")
        .select("id, slug, available");
      if (error || !active) return;

      const nextProducts: Record<string, { id: string; available: boolean }> = {};
      const slugToId: Record<string, string> = {};
      for (const product of data ?? []) {
        if (typeof product.slug !== "string" || typeof product.id !== "string") continue;
        nextProducts[product.slug] = { id: product.id, available: product.available === true };
        slugToId[product.slug] = product.id;
      }
      setLiveProducts(nextProducts);
      migrateProductIds(slugToId);
    };
    void loadProducts();
    return () => {
      active = false;
    };
  }, [migrateProductIds]);

  const visibleCategories = selectedCategory === "all" ? menuCategories : menuCategories.filter((category) => category.id === selectedCategory);
  const storefrontProducts = menuProducts.map((product) => ({
    ...product,
    databaseId: liveProducts[product.id]?.id,
    available: product.available !== false && (liveProducts[product.id]?.available ?? false),
  }));

  return (
    <section className="menu-section section-spacing" id="menu">
      <div className="page-container">
        <div className="section-intro menu-section__intro">
          <div>
            <p className="eyebrow">{copy.menu.kicker}</p>
            <h2>{copy.menu.title}</h2>
          </div>
          <p>{copy.menu.description}</p>
        </div>
        <nav className="menu-filter" aria-label={copy.navigation.menu}>
          <button className={selectedCategory === "all" ? "menu-filter__button menu-filter__button--active" : "menu-filter__button"} onClick={() => setSelectedCategory("all")} type="button">{copy.menu.all}</button>
          {menuCategories.map((category) => (
            <button key={category.id} className={selectedCategory === category.id ? "menu-filter__button menu-filter__button--active" : "menu-filter__button"} onClick={() => setSelectedCategory(category.id)} type="button">{category.name[locale]}</button>
          ))}
        </nav>
        <div className="menu-section__categories">
          {visibleCategories.map((category) => (
            <MenuCategory key={category.id} category={category} products={storefrontProducts.filter((product) => product.category === category.id)} locale={locale} featuredLabel={copy.menu.featured} unavailableLabel={copy.menu.unavailable} imagePlaceholder={copy.menu.imagePlaceholder} />
          ))}
        </div>
      </div>
    </section>
  );
}