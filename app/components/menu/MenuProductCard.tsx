"use client";

import { useState } from "react";
import { ImagePlaceholder } from "../home/ImagePlaceholder";
import { useLanguage } from "../i18n/LanguageProvider";
import type { Locale } from "../../i18n/translations";
import type { MenuProduct, ProductSize } from "../../data/menu-data";
import { useCart } from "../cart/CartContext";
import { trackProductWhatsAppClick } from "../../actions";
import { buildWhatsAppLink, getWhatsAppDiagnostics } from "../../lib/whatsapp";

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

const NO_SAUCE_VALUE = "__no_sauce__";

export function MenuProductCard({ product, locale, featuredLabel, unavailableLabel, imagePlaceholder }: MenuProductCardProps) {
  const name = product.name[locale];
  const description = product.description[locale];
  const { addItem } = useCart();
  const { copy } = useLanguage();
  const [isTrackingWhatsApp, setIsTrackingWhatsApp] = useState(false);
  const [selectedSize, setSelectedSize] = useState<ProductSize | undefined>();
  const [selectedSauceId, setSelectedSauceId] = useState<string | undefined>();
  const noSauceSelected = selectedSauceId === NO_SAUCE_VALUE;
  const assignedSauces = product.sauces?.filter((sauce) => sauce.name.es !== "Sin salsas") ?? [];
  const selectedSauce = assignedSauces.find((sauce) => sauce.id === selectedSauceId);
  const selectedPriceCents = selectedSize ? (product.sizePrices?.[selectedSize] ?? product.price) : product.price;
  const currentUnitPriceCents = selectedSize ? (product.sizePrices?.[selectedSize] ?? product.price ?? 0) : (product.price ?? 0);

  const handleWhatsAppClick = async () => {
    if (!product.databaseId) {
      return;
    }

    const diagnostics = getWhatsAppDiagnostics();
    const targetUrl = buildWhatsAppLink(name);
    const clickDebug = { ...diagnostics, clickHandlerExecuted: true };

    if (process.env.NODE_ENV !== "production") {
      console.info("[WhatsApp debug] click started", clickDebug);
    }

    if (targetUrl) {
      try {
        const popup = window.open(targetUrl, "_blank", "noopener,noreferrer");
        const popupBlocked = !popup;

        if (process.env.NODE_ENV !== "production") {
          console.info("[WhatsApp debug] window.open result", { ...clickDebug, popupBlocked });
        }

        if (popupBlocked) {
          window.location.href = targetUrl;
        }
      } catch {
        if (process.env.NODE_ENV !== "production") {
          console.warn("[WhatsApp debug] window.open threw", { ...clickDebug, popupBlocked: true, error: "window.open_exception" });
        }

        window.location.href = targetUrl;
      }
    } else if (process.env.NODE_ENV !== "production") {
      console.warn("[WhatsApp debug] missing/invalid production env", clickDebug);
    }

    setIsTrackingWhatsApp(true);
    void trackProductWhatsAppClick(product.databaseId)
      .catch(() => undefined)
      .finally(() => setIsTrackingWhatsApp(false));
  };

  return (
    <article className={`menu-product-card ${product.available === false ? "menu-product-card--unavailable" : ""}`} id={`menu-product-${product.id}`}>
      <div className="menu-product-card__image">
        {product.imageUrl ? (
          <img
            alt={name}
            className="menu-product-card__image-content"
            decoding="async"
            height={700}
            loading="lazy"
            src={product.imageUrl}
            width={900}
          />
        ) : (
          <ImagePlaceholder className="menu-product-card__image-placeholder" imageUrl={undefined} label={product.image ?? imagePlaceholder} loading="lazy" tone="saffron" width={900} height={700} />
        )}
      </div>
      <div className="menu-product-card__body">
        <div className="menu-product-card__meta">
          <span>{product.featured ? featuredLabel : ""}</span>
          {selectedPriceCents !== undefined ? <span>{formatPrice(selectedPriceCents)}</span> : product.price !== undefined ? <span>{formatPrice(product.price)}</span> : null}
        </div>
        <h3>{name}</h3>
        <p>{description}</p>
        {product.sizes?.length ? <fieldset className="menu-product-card__options"><legend>{copy.menu.size}</legend><div className="menu-product-card__choices">{product.sizes.map((size) => <label key={size}><input checked={selectedSize === size} name={`size-${product.id}`} onChange={() => setSelectedSize(size)} type="radio" value={size} /><span>{size} {formatPrice(product.sizePrices?.[size] ?? product.price)}</span></label>)}</div></fieldset> : null}
        {assignedSauces.length ? <label className="menu-product-card__sauce">{copy.menu.sauce}<select onChange={(event) => setSelectedSauceId(event.target.value)} value={selectedSauceId ?? ""}><option value="">{copy.menu.chooseSauce}</option>{assignedSauces.map((sauce) => <option key={sauce.id} value={sauce.id}>{sauce.name[locale]}</option>)}<option value={NO_SAUCE_VALUE}>Sin salsas</option></select></label> : null}
        {product.available === false ? <span className="menu-product-card__unavailable">{unavailableLabel}</span> : (
          <div className="menu-product-card__actions">
            <button
              className="menu-product-card__add"
              disabled={!product.databaseId || (Boolean(product.sizes?.length) && !selectedSize) || (assignedSauces.length > 0 && !selectedSauceId)}
              onClick={() => product.databaseId && addItem({
                productId: product.databaseId,
                nameEs: product.name.es,
                nameAr: product.name.ar,
                unitPriceCents: currentUnitPriceCents,
                size: selectedSize,
                sauceId: selectedSauce?.id,
                sauceNameEs: selectedSauce?.name.es,
                sauceNameAr: selectedSauce?.name.ar,
                noSauceSelected,
              })}
              type="button"
            >
              {copy.cart.add}
            </button>
            <button
              aria-label={`Contactar por WhatsApp sobre ${product.name.es}`}
              className="menu-product-card__whatsapp"
              disabled={!product.databaseId || isTrackingWhatsApp}
              onClick={handleWhatsAppClick}
              title={`Contactar por WhatsApp sobre ${product.name.es}`}
              type="button"
            >
              <svg aria-hidden="true" className="menu-product-card__whatsapp-icon" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg">
                <path d="M380.9 97.1C347 63.2 300.6 45 251.7 45c-124.7 0-225.9 101.2-225.9 225.9 0 39.9 10.4 78.9 30.2 113.1L45 451.2l70.8-19.2c32.7 17.8 69.4 27.2 107.2 27.2h.1c124.7 0 225.9-101.2 225.9-225.9 0-49.3-19.2-95.7-54.1-129.6zM251.7 409.9c-33.8 0-66.7-9.1-95.2-26.3l-6.8-4.1-42 11.4 11.2-40.9-4.5-6.8c-18.8-28.7-28.5-61.8-28.5-95.7 0-103.1 83.8-186.9 186.9-186.9 49.9 0 96.7 19.5 132.1 54.8 35.4 35.4 54.9 82.1 54.9 132.1 0 103.1-83.8 186.9-186.9 186.9zm103-140.6c-5.7-2.8-33.7-16.7-39-18.6-5.2-2-9-2.8-12.7 2.8-3.7 5.7-14.4 18.6-17.7 22.3-3.3 3.7-6.5 4.2-12.1 1.4-5.7-2.8-24-8.9-45.7-28.3-16.9-15.1-28.3-33.7-31.6-39.4-3.3-5.7-.4-8.8 2.5-11.6 2.6-2.6 5.7-6.7 8.5-10.1 2.8-3.4 3.8-5.8 5.7-9.6 1.9-3.8 1-7.1-.5-9.9-1.5-2.8-12.7-30.7-17.4-42-4.6-11.1-9.2-9.6-12.7-9.8-3.3-.1-7-.1-10.5-.1-3.5 0-9.2 1.4-14 7.1-4.8 5.7-18.3 17.8-18.3 43.5s18.8 50.4 21.3 53.9c2.6 3.5 36.8 56.2 89 78.8 12.4 5.3 22.1 8.5 29.6 10.8 12.5 4 23.8 3.5 32.8 2.1 10-1.5 33.7-13.8 38.5-27 4.8-13.3 4.8-24.7 3.3-27-1.6-2.3-5.3-3.7-11.1-6.5z" fill="currentColor" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}