"use client";

import { useEffect, useState } from "react";
import { buildStorefrontMenu, type DatabaseCategoryRow, type DatabaseProductRow, type DatabaseProductSauceRow, type DatabaseSauceRow, type DatabaseSizeRow, type StorefrontCategory } from "../../domain/storefront-menu";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";
import { useCart } from "../cart/CartContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { HomeScrollReveal } from "../home/HomeScrollReveal";
import { MenuCategory } from "./MenuCategory";

const HOME_PRODUCTS_LIMIT = 4;

export function MenuSection() {
  const { locale, copy } = useLanguage();
  const { migrateProductIds } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<string | "all">("all");
  const [categories, setCategories] = useState<StorefrontCategory[]>([]);
  const [storefrontProducts, setStorefrontProducts] = useState<ReturnType<typeof buildStorefrontMenu>["products"]>([]);

  useEffect(() => {
    let active = true;
    const loadMenu = async () => {
      const client = createSupabaseBrowserClient();
      const [{ data: products, error: productsError }, { data: categoryRows, error: categoriesError }, { data: sizes }, { data: sauces }, { data: productSauces }] = await Promise.all([
        client.from("products").select("id, category_id, slug, name_es, name_ar, description_es, description_ar, price_cents, image_url, available, featured, sort_order").eq("available", true),
        client.from("categories").select("id, slug, name_es, name_ar, description_es, description_ar, sort_order").order("sort_order"),
        client.from("product_sizes").select("product_id, size, price_cents"),
        client.from("sauces").select("id, name_es, name_ar, available"),
        client.from("product_sauces").select("product_id, sauce_id"),
      ]);
      if (productsError || categoriesError || !active) return;
      const menu = buildStorefrontMenu(
        (categoryRows ?? []) as DatabaseCategoryRow[],
        (products ?? []) as DatabaseProductRow[],
        (sizes ?? []) as DatabaseSizeRow[],
        (sauces ?? []) as DatabaseSauceRow[],
        (productSauces ?? []) as DatabaseProductSauceRow[],
      );
      setCategories(menu.categories);
      setStorefrontProducts(menu.products);
      migrateProductIds(Object.fromEntries(menu.products.map((product) => [product.id, product.databaseId]).filter((entry): entry is [string, string] => Boolean(entry[1]))));
    };
    void loadMenu();
    return () => {
      active = false;
    };
  }, [migrateProductIds]);

  const visibleCategories = selectedCategory === "all" ? categories : categories.filter((category) => category.id === selectedCategory);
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
          {categories.map((category) => (
            <button key={category.id} className={selectedCategory === category.id ? "menu-filter__button menu-filter__button--active" : "menu-filter__button"} onClick={() => setSelectedCategory(category.id)} type="button">{category.name[locale]}</button>
          ))}
        </nav>
        <div className="menu-section__categories">
          {visibleCategories.map((category) => (
            <HomeScrollReveal className="home-menu-category-reveal" key={category.id}>
              <MenuCategory category={category} products={storefrontProducts.filter((product) => product.category === category.id)} locale={locale} previewLimit={HOME_PRODUCTS_LIMIT} />
            </HomeScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
