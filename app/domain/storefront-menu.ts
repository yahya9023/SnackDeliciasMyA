import { menuProducts, type MenuCategory, type MenuProduct, type ProductSauce, type ProductSize } from "../data/menu-data";

export type DatabaseCategoryRow = {
  id?: unknown;
  slug?: unknown;
  name_es?: unknown;
  name_ar?: unknown;
  description_es?: unknown;
  description_ar?: unknown;
  sort_order?: unknown;
};

export type DatabaseProductRow = {
  id?: unknown;
  category_id?: unknown;
  slug?: unknown;
  name_es?: unknown;
  name_ar?: unknown;
  description_es?: unknown;
  description_ar?: unknown;
  price_cents?: unknown;
  image_url?: unknown;
  available?: unknown;
  featured?: unknown;
  sort_order?: unknown;
};

export type DatabaseSizeRow = {
  product_id?: unknown;
  size?: unknown;
  price_cents?: unknown;
};

export type DatabaseSauceRow = {
  id?: unknown;
  name_es?: unknown;
  name_ar?: unknown;
  available?: unknown;
};

export type DatabaseProductSauceRow = {
  product_id?: unknown;
  sauce_id?: unknown;
};

export type StorefrontCategory = MenuCategory & {
  slug: string;
};

export type StorefrontMenu = {
  categories: StorefrontCategory[];
  products: MenuProduct[];
};

const tones = ["terracotta", "saffron", "olive", "charcoal", "rose", "mint"];

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function numberOrUndefined(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function buildStorefrontMenu(
  categoryRows: DatabaseCategoryRow[],
  productRows: DatabaseProductRow[],
  sizeRows: DatabaseSizeRow[] = [],
  sauceRows: DatabaseSauceRow[] = [],
  productSauceRows: DatabaseProductSauceRow[] = [],
): StorefrontMenu {
  const categories = categoryRows
    .filter((category) => text(category.id) && text(category.slug) && text(category.name_es) && text(category.name_ar))
    .sort((left, right) => (numberOrUndefined(left.sort_order) ?? 0) - (numberOrUndefined(right.sort_order) ?? 0))
    .map((category, index) => ({
      id: text(category.id),
      slug: text(category.slug),
      name: { es: text(category.name_es), ar: text(category.name_ar) },
      description: { es: text(category.description_es), ar: text(category.description_ar) },
      tone: tones[index % tones.length],
    }));

  const staticProductsBySlug = new Map(menuProducts.map((product) => [product.id, product]));
  const sizesByProduct = new Map<string, ProductSize[]>();
  const sizePricesByProduct = new Map<string, Partial<Record<ProductSize, number>>>();
  for (const row of sizeRows) {
    const productId = text(row.product_id);
    const size = row.size === "M" || row.size === "L" || row.size === "XL" ? row.size : undefined;
    if (!productId || !size) continue;
    sizesByProduct.set(productId, [...(sizesByProduct.get(productId) ?? []), size]);
    const price = numberOrUndefined(row.price_cents);
    if (price === undefined || !Number.isInteger(price) || price < 0) continue;
    sizePricesByProduct.set(productId, { ...(sizePricesByProduct.get(productId) ?? {}), [size]: price });
  }

  const saucesById = new Map<string, ProductSauce>();
  for (const sauce of sauceRows) {
    const id = text(sauce.id);
    const nameEs = text(sauce.name_es);
    const nameAr = text(sauce.name_ar);
    if (id && nameEs && nameAr && sauce.available === true && nameEs !== "Sin salsas") {
      saucesById.set(id, { id, name: { es: nameEs, ar: nameAr } });
    }
  }
  const saucesByProduct = new Map<string, ProductSauce[]>();
  for (const relation of productSauceRows) {
    const productId = text(relation.product_id);
    const sauceId = text(relation.sauce_id);
    const sauce = saucesById.get(sauceId);
    if (!productId || !sauce) continue;
    saucesByProduct.set(productId, [...(saucesByProduct.get(productId) ?? []), sauce]);
  }

  const products = productRows
    .filter((product) => product.available === true && text(product.id) && text(product.category_id) && text(product.slug) && text(product.name_es) && text(product.name_ar))
    .sort((left, right) => (numberOrUndefined(left.sort_order) ?? 0) - (numberOrUndefined(right.sort_order) ?? 0))
    .map((product) => {
      const staticProduct = staticProductsBySlug.get(text(product.slug));
      return {
        id: text(product.slug),
        databaseId: text(product.id),
        name: staticProduct?.name ?? { es: text(product.name_es), ar: text(product.name_ar) },
        description: staticProduct?.description ?? { es: text(product.description_es), ar: text(product.description_ar) },
        category: text(product.category_id),
        price: numberOrUndefined(product.price_cents) ?? staticProduct?.price,
        sizePrices: sizePricesByProduct.get(text(product.id)),
        image: staticProduct?.image,
        imageUrl: text(product.image_url) || undefined,
        available: true,
        featured: staticProduct?.featured ?? product.featured === true,
        sizes: sizesByProduct.get(text(product.id)),
        sauces: saucesByProduct.get(text(product.id)),
      } satisfies MenuProduct;
    });

  const availableCategoryIds = new Set(products.map((product) => product.category));
  return {
    categories: categories.filter((category) => availableCategoryIds.has(category.id)),
    products,
  };
}
