"use client";

import { useState } from "react";
import { menuCategories, menuProducts, type MenuCategoryId } from "../../data/menu-data";
import { useLanguage } from "../i18n/LanguageProvider";
import { MenuCategory } from "./MenuCategory";

export function MenuSection() {
  const { locale, copy } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<MenuCategoryId | "all">("all");
  const visibleCategories = selectedCategory === "all" ? menuCategories : menuCategories.filter((category) => category.id === selectedCategory);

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
            <MenuCategory key={category.id} category={category} products={menuProducts.filter((product) => product.category === category.id)} locale={locale} featuredLabel={copy.menu.featured} unavailableLabel={copy.menu.unavailable} imagePlaceholder={copy.menu.imagePlaceholder} />
          ))}
        </div>
      </div>
    </section>
  );
}