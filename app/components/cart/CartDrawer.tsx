"use client";

import { useEffect } from "react";
import { useLanguage } from "../i18n/LanguageProvider";
import { useCart } from "./CartContext";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
};

export function CartDrawer({ open, onClose, onCheckout }: CartDrawerProps) {
  const { copy, locale } = useLanguage();
  const { items, increment, decrement, removeItem, subtotalCents } = useCart();

  const formatCents = (value: number) => `${(value / 100).toFixed(2)}€`;

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div aria-labelledby="cart-title" aria-modal="true" className="cart-overlay" onClick={onClose} role="dialog">
      <div className="cart-drawer" onClick={(event) => event.stopPropagation()}>
        <div className="cart-header">
          <div>
            <p className="eyebrow">{copy.cart.title}</p>
            <h3 id="cart-title">{copy.cart.summary}</h3>
          </div>
          <button className="cart-close" onClick={onClose} type="button" aria-label={copy.navigation.close}>×</button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <p>{copy.cart.empty}</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => (
                <div className="cart-item" key={`${item.productId}-${item.size ?? ""}-${item.sauceId ?? "none"}-${item.noSauceSelected ? "no-sauce" : ""}`}>
                  <div className="cart-item__copy">
                    <strong>{locale === "es" ? item.nameEs : item.nameAr}</strong>
                    <span>{formatCents(item.unitPriceCents)} / {copy.cart.unit}</span>
                    {item.size ? <span>Tamaño: {item.size}</span> : null}
                    {item.noSauceSelected ? <span>Salsa: Sin salsas</span> : item.sauceNameEs ? <span>Salsa: {locale === "es" ? item.sauceNameEs : item.sauceNameAr}</span> : null}
                  </div>
                  <div className="cart-item__controls">
                    <button aria-label={`${copy.cart.remove} ${item.nameEs}`} onClick={() => decrement(item.productId, item.size, item.sauceId, item.noSauceSelected)} type="button">−</button>
                    <span>{item.quantity}</span>
                    <button aria-label={`${copy.cart.add} ${item.nameEs}`} onClick={() => increment(item.productId, item.size, item.sauceId, item.noSauceSelected)} type="button">+</button>
                  </div>
                  <div className="cart-item__total">
                    <span>{formatCents(item.subtotalCents)}</span>
                    <button onClick={() => removeItem(item.productId, item.size, item.sauceId, item.noSauceSelected)} type="button">{copy.cart.remove}</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <div>
                <span>{copy.cart.subtotal}</span>
                <strong>{formatCents(subtotalCents)}</strong>
              </div>
              <button className="button-primary" onClick={onCheckout} type="button">{copy.cart.checkout}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
