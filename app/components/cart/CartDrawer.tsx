"use client";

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

  if (!open) return null;

  return (
    <div aria-modal="true" className="cart-overlay" role="dialog">
      <div className="cart-drawer">
        <div className="cart-header">
          <div>
            <p className="eyebrow">{copy.cart.title}</p>
            <h3>{copy.cart.summary}</h3>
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
                <div className="cart-item" key={item.productId}>
                  <div className="cart-item__copy">
                    <strong>{locale === "es" ? item.nameEs : item.nameAr}</strong>
                    <span>{formatCents(item.unitPriceCents)} / {copy.cart.unit}</span>
                  </div>
                  <div className="cart-item__controls">
                    <button onClick={() => decrement(item.productId)} type="button">−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => increment(item.productId)} type="button">+</button>
                  </div>
                  <div className="cart-item__total">
                    <span>{formatCents(item.subtotalCents)}</span>
                    <button onClick={() => removeItem(item.productId)} type="button">{copy.cart.remove}</button>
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
