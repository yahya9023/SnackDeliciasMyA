"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { createWebsiteOrder } from "../actions";
import { useCart } from "../components/cart/CartContext";
import { useLanguage } from "../components/i18n/LanguageProvider";

const formatCents = (value: number) => `${(value / 100).toFixed(2)}€`;

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutPageFallback />}>
      <CheckoutPageContent />
    </Suspense>
  );
}

function CheckoutPageFallback() {
  return (
    <main className="checkout-page">
      <div className="page-container">
        <div className="checkout-panel">
          <p className="eyebrow">Cargando...</p>
        </div>
      </div>
    </main>
  );
}

function CheckoutPageContent() {
  const { copy, locale } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items, subtotalCents, clearCart, changeQuantity, removeItem } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ orderReference: string; totalCents: number } | null>(null);
  const [livePaymentStatus, setLivePaymentStatus] = useState<"pending" | "paid" | "failed" | "cancelled" | null>(null);

  const empty = items.length === 0;
  const status = searchParams.get("status");
  const orderReferenceFromQuery = searchParams.get("order_reference");

  useEffect(() => {
    if (!orderReferenceFromQuery) {
      return;
    }

    let active = true;

    const loadPaymentState = async () => {
      try {
        const response = await fetch(`/api/checkout/status?order_reference=${encodeURIComponent(orderReferenceFromQuery)}`);

        if (!response.ok) {
          if (active) {
            setLivePaymentStatus("pending");
          }
          return;
        }

        const payload = (await response.json()) as {
          order?: {
            paymentStatus?: "pending" | "paid" | "failed" | "cancelled";
          };
        };

        if (active) {
          setLivePaymentStatus(payload.order?.paymentStatus ?? "pending");
        }
      } catch {
        if (active) {
          setLivePaymentStatus("pending");
        }
      }
    };

    void loadPaymentState();

    return () => {
      active = false;
    };
  }, [orderReferenceFromQuery]);

  const resolvedPaymentStatus = livePaymentStatus ?? "pending";
  const paymentIsConfirmed = resolvedPaymentStatus === "paid";

  const itemCount = useMemo(() => items.reduce((total, item) => total + item.quantity, 0), [items]);

  const submitOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || empty) return;

    const normalizedName = customerName.trim();
    const normalizedPhone = customerPhone.trim();
    const normalizedEmail = customerEmail.trim();
    const normalizedNotes = notes.trim();

    if (!normalizedName) {
      setError(copy.cart.validationNameRequired);
      return;
    }
    if (!normalizedPhone) {
      setError(copy.cart.validationPhoneRequired);
      return;
    }
    if (!/^[+()\d\s-]{6,20}$/.test(normalizedPhone) || normalizedPhone.replace(/\D/g, "").length < 6) {
      setError(copy.cart.validationPhoneInvalid);
      return;
    }
    if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError(copy.cart.validationEmailInvalid);
      return;
    }
    if (normalizedNotes.length > 400) {
      setError(copy.cart.validationNotesTooLong);
      return;
    }

    setPending(true);
    setError(null);

    const formData = new FormData();
    formData.set("cart", JSON.stringify(items.map((item) => ({ productId: item.productId, quantity: item.quantity, size: item.size, sauceId: item.sauceId, noSauceSelected: item.noSauceSelected }))));
    formData.set("customer_name", normalizedName);
    formData.set("customer_phone", normalizedPhone);
    formData.set("customer_email", normalizedEmail);
    formData.set("notes", normalizedNotes);

    try {
      const result = await createWebsiteOrder(formData);
      if (!result?.success) {
        setError(copy.cart.genericError);
        return;
      }

      clearCart();
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }

      setSuccess({ orderReference: result.orderReference, totalCents: result.totalCents });
    } catch (error) {
      const message = error instanceof Error ? error.message : copy.cart.genericError;
      const translated = message === "NAME_REQUIRED" ? copy.cart.validationNameRequired
        : message === "PHONE_REQUIRED" ? copy.cart.validationPhoneRequired
        : message === "PHONE_INVALID" ? copy.cart.validationPhoneInvalid
        : message === "EMAIL_INVALID" ? copy.cart.validationEmailInvalid
        : message === "NOTES_TOO_LONG" ? copy.cart.validationNotesTooLong
        : message === "CART_REQUIRED" ? copy.cart.validationCartRequired
        : message === "PRODUCT_INVALID" ? copy.cart.validationProductInvalid
        : message === "PRODUCT_UNAVAILABLE" ? copy.cart.validationProductUnavailable
        : message === "PRICE_INVALID" ? copy.cart.validationPriceInvalid
        : message === "QUANTITY_INVALID" ? copy.cart.validationQuantityInvalid
        : message === "SIZE_INVALID" ? "El tamaño seleccionado no está disponible."
        : message === "SAUCE_INVALID" ? "La salsa seleccionada no está disponible."
        : message === "PAYMENT_SETUP_FAILED" ? copy.cart.genericError
        : copy.cart.genericError;
      setError(translated);
    } finally {
      setPending(false);
    }
  };

  if ((status === "success" || status === "cancelled") && orderReferenceFromQuery) {
    const displayMessage = paymentIsConfirmed ? copy.cart.successMessage : copy.cart.pendingNotice;

    return (
      <main className="checkout-page">
        <div className="page-container">
          <div className="checkout-success">
            <p className="eyebrow">{copy.cart.successTitle}</p>
            <h2>{copy.cart.successTitle}</h2>
            <p>{displayMessage}</p>
            <p><strong>{copy.cart.orderReference}:</strong> {orderReferenceFromQuery}</p>
            <button className="button-primary" onClick={() => router.push("/")} type="button">{copy.navigation.home}</button>
          </div>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main className="checkout-page">
        <div className="page-container">
          <div className="checkout-success">
            <p className="eyebrow">{copy.cart.successTitle}</p>
            <h2>{copy.cart.successTitle}</h2>
            <p>{copy.cart.successMessage}</p>
            <p><strong>{copy.cart.orderReference}:</strong> {success.orderReference}</p>
            <p><strong>{copy.cart.total}:</strong> {formatCents(success.totalCents)}</p>
            <p>{copy.cart.pendingNotice}</p>
            <button className="button-primary" onClick={() => router.push("/")} type="button">{copy.navigation.home}</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="page-container" style={{ paddingTop: "1rem" }}>
        <Link className="button-primary" href="/#home">Inicio</Link>
      </div>
      <div className="page-container checkout-shell">
        <div className="checkout-panel">
          <p className="eyebrow">{copy.cart.title}</p>
          <h1>{copy.cart.reviewTitle}</h1>
          <p>{copy.cart.reviewDescription}</p>
        </div>

        <div className="checkout-grid">
          <form className="checkout-panel checkout-form" onSubmit={submitOrder}>
            <label>
              {copy.cart.customerName}
              <input name="customer_name" onChange={(event) => setCustomerName(event.target.value)} value={customerName} />
            </label>
            <label>
              {copy.cart.customerPhone}
              <input name="customer_phone" onChange={(event) => setCustomerPhone(event.target.value)} value={customerPhone} />
            </label>
            <label>
              {copy.cart.customerEmail}
              <input name="customer_email" onChange={(event) => setCustomerEmail(event.target.value)} type="email" value={customerEmail} />
            </label>
            <label>
              {copy.cart.notes}
              <textarea name="notes" onChange={(event) => setNotes(event.target.value)} value={notes} />
            </label>

            {error ? <div className="checkout-error" role="alert">{error}</div> : null}

            <button className="button-primary" disabled={pending || empty} type="submit">
              {pending ? copy.cart.processing : copy.cart.submit}
            </button>
          </form>

          <aside className="checkout-panel">
            <p className="eyebrow">{copy.cart.summary}</p>
            <div className="checkout-order-items">
              {empty ? <p>{copy.cart.empty}</p> : items.map((item) => (
                <div className="checkout-order-item" key={`${item.productId}-${item.size ?? ""}-${item.sauceId ?? "none"}-${item.noSauceSelected ? "no-sauce" : ""}`}>
                  <div className="checkout-order-item__meta">
                    <strong>{locale === "es" ? item.nameEs : item.nameAr}</strong>
                    <span>{item.quantity} × {formatCents(item.unitPriceCents)}</span>
                    {item.size ? <span>Tamaño: {item.size}</span> : null}
                    {item.noSauceSelected ? <span>Salsa: Sin salsas</span> : item.sauceNameEs ? <span>Salsa: {locale === "es" ? item.sauceNameEs : item.sauceNameAr}</span> : null}
                  </div>
                  <div className="checkout-order-item__meta" style={{ alignItems: "flex-end" }}>
                    <button className="cart-item__controls" onClick={() => changeQuantity(item.productId, item.quantity - 1, item.size, item.sauceId, item.noSauceSelected)} type="button" aria-label="Decrease quantity">−</button>
                    <button className="cart-item__controls" onClick={() => changeQuantity(item.productId, item.quantity + 1, item.size, item.sauceId, item.noSauceSelected)} type="button" aria-label="Increase quantity">+</button>
                    <button className="cart-item__total" onClick={() => removeItem(item.productId, item.size, item.sauceId, item.noSauceSelected)} type="button">{copy.cart.remove}</button>
                    <strong>{formatCents(item.subtotalCents)}</strong>
                  </div>
                </div>
              ))}
            </div>
            <div className="checkout-total">
              <span>{copy.cart.subtotal}</span>
              <strong>{formatCents(subtotalCents)}</strong>
            </div>
            <div className="checkout-total">
              <span>{copy.cart.total}</span>
              <strong>{formatCents(subtotalCents)}</strong>
            </div>
            <p style={{ marginTop: "1rem" }}>{copy.cart.pendingNotice}</p>
            <p style={{ marginTop: "0.5rem" }}>{itemCount} {copy.cart.unit}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
