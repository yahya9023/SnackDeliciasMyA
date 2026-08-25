"use client";

import type { Locale } from "../../i18n/translations";
import type { MenuCategory as MenuCategoryData, MenuProduct } from "../../data/menu-data";
import { MenuProductCard } from "./MenuProductCard";
import Link from "next/link";
import { useLanguage } from "../i18n/LanguageProvider";

type MenuCategoryProps = {
  category: MenuCategoryData;
  products: MenuProduct[];
  locale: Locale;
  previewLimit?: number;
  showViewAll?: boolean;
};

export function MenuCategory({ category, products, locale, previewLimit, showViewAll = true }: MenuCategoryProps) {
  const { copy, locale: activeLocale } = useLanguage();
  const displayLocale = activeLocale ?? locale;
  const visibleProducts = previewLimit === undefined ? products : products.slice(0, previewLimit);
  return (
    <section className="menu-category" id={`menu-${category.id}`}>
      <div className="menu-category__heading">
        <div>
          <span className="menu-category__index">{category.id}</span>
          <h3>{category.name[displayLocale]}</h3>
        </div>
        <p>{category.description[displayLocale]}</p>
      </div>
      <div className="menu-category__products">
        {visibleProducts.map((product) => <MenuProductCard key={product.id} product={product} locale={displayLocale} featuredLabel={copy.menu.featured} unavailableLabel={copy.menu.unavailable} imagePlaceholder={copy.menu.imagePlaceholder} />)}
      </div>
      {showViewAll && category.slug && products.length > visibleProducts.length ? <Link className="text-link" href={`/menu/${encodeURIComponent(category.slug)}`}>{copy.menu.viewAll}<span aria-hidden="true"> ↗</span></Link> : null}
    </section>
  );
}