"use client";

import { useEffect, useState } from "react";
import { menuCategories, menuProducts, type MenuCategoryId, type MenuProduct, type ProductSize } from "../../data/menu-data";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";
import { useCart } from "../cart/CartContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { MenuCategory } from "./MenuCategory";
import { HomeScrollReveal } from "../home/HomeScrollReveal";

export function MenuSection() {
  const { locale, copy } = useLanguage();
  const { migrateProductIds } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<MenuCategoryId | "all">("all");
  const [storefrontProducts, setStorefrontProducts] = useState<MenuProduct[]>([]);

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      const client = createSupabaseBrowserClient();
      const [{ data: products, error: productsError }, { data: categories, error: categoriesError }, { data: sizes }, { data: sauces }, { data: productSauces }] = await Promise.all([
        client.from("products").select("id, category_id, slug, name_es, name_ar, description_es, description_ar, price_cents, image_url, available, featured, sort_order"),
        client.from("categories").select("id, slug"),
        client.from("product_sizes").select("product_id, size"),
        client.from("sauces").select("id, name_es, name_ar, available"),
        client.from("product_sauces").select("product_id, sauce_id"),
      ]);
      if (productsError || categoriesError || !active) return;

      const categorySlugById = new Map<string, string>((categories ?? []).map((category: { id: string; slug: string }) => [category.id, category.slug]));
      const staticProductsBySlug = new Map(menuProducts.map((product) => [product.id, product]));
      const nextProducts: MenuProduct[] = [];
      const slugToId: Record<string, string> = {};
      const sizesByProduct = new Map<string, ProductSize[]>();
      for (const size of sizes ?? []) {
        if (typeof size.product_id === "string" && (size.size === "M" || size.size === "L" || size.size === "XL")) {
          sizesByProduct.set(size.product_id, [...(sizesByProduct.get(size.product_id) ?? []), size.size]);
        }
      }
      const saucesById = new Map<string, { id: string; name: { es: string; ar: string } }>((sauces ?? []).filter((sauce: { id?: unknown; name_es?: unknown; name_ar?: unknown; available?: unknown }) => typeof sauce.id === "string" && typeof sauce.name_es === "string" && typeof sauce.name_ar === "string" && sauce.available === true).map((sauce: { id?: unknown; name_es?: unknown; name_ar?: unknown }) => [sauce.id as string, { id: sauce.id as string, name: { es: sauce.name_es as string, ar: sauce.name_ar as string } }]));
      const sauceIdsByProduct = new Map<string, string[]>();
      for (const relation of productSauces ?? []) {
        if (typeof relation.product_id === "string" && typeof relation.sauce_id === "string" && saucesById.has(relation.sauce_id)) {
          sauceIdsByProduct.set(relation.product_id, [...(sauceIdsByProduct.get(relation.product_id) ?? []), relation.sauce_id]);
        }
      }
      for (const product of products ?? []) {
        if (typeof product.slug !== "string" || typeof product.id !== "string" || typeof product.name_es !== "string" || typeof product.name_ar !== "string") continue;
        const staticProduct = staticProductsBySlug.get(product.slug);
        const categorySlug = typeof product.category_id === "string" ? categorySlugById.get(product.category_id) : undefined;
        const category = staticProduct?.category ?? databaseCategoryToMenuCategory(categorySlug);
        if (!category) continue;

        nextProducts.push({
          id: product.slug,
          databaseId: product.id,
          name: staticProduct?.name ?? { es: product.name_es, ar: product.name_ar },
          description: staticProduct?.description ?? { es: product.description_es ?? "", ar: product.description_ar ?? "" },
          category,
          price: staticProduct?.price ?? product.price_cents ?? undefined,
          image: staticProduct?.image,
          imageUrl: product.image_url ?? undefined,
          available: product.available === true,
          featured: staticProduct?.featured ?? product.featured === true,
          sizes: sizesByProduct.get(product.id),
          sauces: sauceIdsByProduct.get(product.id)?.map((sauceId) => saucesById.get(sauceId)!).filter(Boolean),
        });
        slugToId[product.slug] = product.id;
      }
      setStorefrontProducts(nextProducts);
      migrateProductIds(slugToId);
    };
    void loadProducts();
    return () => {
      active = false;
    };
  }, [migrateProductIds]);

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
            <HomeScrollReveal className="home-menu-category-reveal" key={category.id}>
              <MenuCategory category={category} products={storefrontProducts.filter((product) => product.category === category.id)} locale={locale} featuredLabel={copy.menu.featured} unavailableLabel={copy.menu.unavailable} imagePlaceholder={copy.menu.imagePlaceholder} />
            </HomeScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function databaseCategoryToMenuCategory(slug: string | undefined): MenuCategoryId | undefined {
  if (slug === "hamburguesas") return "burgers";
  if (slug === "pizzas") return "pizza";
  if (slug === "postres") return "sweets";
  if (slug === "bebidas") return "drinks";
  if (slug === "snacks" || slug === "bocadillos") return "tacos";
  return undefined;
}