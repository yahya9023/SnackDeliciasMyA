import { ImagePlaceholder } from "../home/ImagePlaceholder";
import type { Locale } from "../../i18n/translations";
import type { MenuProduct } from "../../data/menu-data";

type MenuProductCardProps = {
  product: MenuProduct;
  locale: Locale;
  featuredLabel: string;
  unavailableLabel: string;
  imagePlaceholder: string;
};

export function MenuProductCard({ product, locale, featuredLabel, unavailableLabel, imagePlaceholder }: MenuProductCardProps) {
  const name = product.name[locale];
  const description = product.description[locale];

  return (
    <article className={`menu-product-card ${product.available === false ? "menu-product-card--unavailable" : ""}`}>
      <ImagePlaceholder className="menu-product-card__image" label={product.image ?? imagePlaceholder} tone="saffron" />
      <div className="menu-product-card__body">
        <div className="menu-product-card__meta">
          <span>{product.featured ? featuredLabel : ""}</span>
          {product.price !== undefined ? <span>{product.price}</span> : null}
        </div>
        <h3>{name}</h3>
        <p>{description}</p>
        {product.available === false ? <span className="menu-product-card__unavailable">{unavailableLabel}</span> : null}
      </div>
    </article>
  );
}