import type { Category, Product } from "./types";
import { menuCategories, menuProducts } from "../data/menu-data";

const migrationDate = "1970-01-01T00:00:00.000Z";

export const currentMenuCategories: Category[] = menuCategories.map((category, index) => ({
  id: category.id,
  name: category.name,
  description: category.description,
  sortOrder: index,
  active: true,
  createdAt: migrationDate,
  updatedAt: migrationDate,
}));

export const currentMenuProducts: Product[] = menuProducts.map((product, index) => ({
  id: product.id,
  categoryId: product.category,
  name: product.name,
  description: product.description,
  ...(product.price === undefined ? {} : { priceCents: product.price }),
  ...(product.image === undefined ? {} : { imagePath: product.image }),
  available: product.available ?? true,
  featured: product.featured,
  sortOrder: index,
  createdAt: migrationDate,
  updatedAt: migrationDate,
}));
