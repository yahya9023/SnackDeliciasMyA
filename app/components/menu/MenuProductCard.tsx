"use client";

import { ImagePlaceholder } from "../home/ImagePlaceholder";
import { useLanguage } from "../i18n/LanguageProvider";
import type { Locale } from "../../i18n/translations";
import type { MenuProduct } from "../../data/menu-data";
import { useCart } from "../cart/CartContext";

type MenuProductCardProps = {
  product: MenuProduct;
  locale: Locale;
  featuredLabel: string;
  unavailableLabel: string;
  imagePlaceholder: string;
};

function formatPrice(value: number | undefined) {
  if (value === undefined) return null;
  return `${(value / 100).toFixed(2)}€`;
}

export function MenuProductCard({ product, locale, featuredLabel, unavailableLabel, imagePlaceholder }: MenuProductCardProps) {
  const name = product.name[locale];
  const description = product.description[locale];
  const { addItem } = useCart();
  const { copy } = useLanguage();

  return (
    <article className={`menu-product-card ${product.available === false ? "menu-product-card--unavailable" : ""}`}>
      <ImagePlaceholder className="menu-product-card__image" label={product.image ?? imagePlaceholder} tone="saffron" />
      <div className="menu-product-card__body">
        <div className="menu-product-card__meta">
          <span>{product.featured ? featuredLabel : ""}</span>
          {product.price !== undefined ? <span>{formatPrice(product.price)}</span> : null}
        </div>
        <h3>{name}</h3>
        <p>{description}</p>
        {product.available === false ? <span className="menu-product-card__unavailable">{unavailableLabel}</span> : (
          <button
            className="menu-product-card__add"
            disabled={!product.databaseId}
            onClick={() => product.databaseId && addItem({
              productId: product.databaseId,
              nameEs: product.name.es,
              nameAr: product.name.ar,
              unitPriceCents: product.price ?? 0,
            })}
            type="button"
          >
            {copy.cart.add}
          </button>
        )}
      </div>
    </article>
  );
}