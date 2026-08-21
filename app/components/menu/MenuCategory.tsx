import type { Locale } from "../../i18n/translations";
import type { MenuCategory as MenuCategoryData, MenuProduct } from "../../data/menu-data";
import { MenuProductCard } from "./MenuProductCard";

type MenuCategoryProps = {
  category: MenuCategoryData;
  products: MenuProduct[];
  locale: Locale;
  featuredLabel: string;
  unavailableLabel: string;
  imagePlaceholder: string;
};

export function MenuCategory({ category, products, locale, featuredLabel, unavailableLabel, imagePlaceholder }: MenuCategoryProps) {
  return (
    <section className="menu-category" id={`menu-${category.id}`}>
      <div className="menu-category__heading">
        <div>
          <span className="menu-category__index">{category.id}</span>
          <h3>{category.name[locale]}</h3>
        </div>
        <p>{category.description[locale]}</p>
      </div>
      <div className="menu-category__products">
        {products.map((product) => <MenuProductCard key={product.id} product={product} locale={locale} featuredLabel={featuredLabel} unavailableLabel={unavailableLabel} imagePlaceholder={imagePlaceholder} />)}
      </div>
    </section>
  );
}