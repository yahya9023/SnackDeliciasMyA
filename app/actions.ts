"use server";

import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { sendAdminNewOrderPushNotification } from "./lib/push";
import { buildWhatsAppLink } from "./lib/whatsapp";

const ORDER_FORM_CART = "cart";
const ORDER_FORM_CUSTOMER_NAME = "customer_name";
const ORDER_FORM_CUSTOMER_PHONE = "customer_phone";
const ORDER_FORM_CUSTOMER_EMAIL = "customer_email";
const ORDER_FORM_NOTES = "notes";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseCart(rawCart: FormDataEntryValue | null) {
  if (typeof rawCart !== "string" || !rawCart.trim()) {
    throw new Error("CART_REQUIRED");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawCart);
  } catch {
    throw new Error("CART_INVALID");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("CART_INVALID");
  }

  return parsed;
}

function parseCustomerName(value: FormDataEntryValue | null) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (!cleaned) {
    throw new Error("NAME_REQUIRED");
  }
  return cleaned;
}

function parseCustomerPhone(value: FormDataEntryValue | null) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (!cleaned) {
    throw new Error("PHONE_REQUIRED");
  }

  if (!/^[+()\d\s-]{6,20}$/.test(cleaned) || cleaned.replace(/\D/g, "").length < 6) {
    throw new Error("PHONE_INVALID");
  }

  return cleaned;
}

function parseEmail(value: FormDataEntryValue | null) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (!cleaned) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    throw new Error("EMAIL_INVALID");
  }
  return cleaned;
}

function parseNotes(value: FormDataEntryValue | null) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (!cleaned) return null;
  if (cleaned.length > 400) {
    throw new Error("NOTES_TOO_LONG");
  }
  return cleaned;
}

function toNumber(value: unknown) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error("QUANTITY_INVALID");
  }
  return parsed;
}

function getStripeClient() {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeSecretKey) {
    throw new Error("STRIPE_UNAVAILABLE");
  }

  return new Stripe(stripeSecretKey);
}

export async function trackProductWhatsAppClick(productId: string) {
  const normalizedProductId = typeof productId === "string" ? productId.trim() : "";
  if (!uuidPattern.test(normalizedProductId)) {
    return { ok: false, url: "" };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  if (!url || !publishableKey || !whatsappNumber) {
    return { ok: false, url: "" };
  }

  const client = createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: product, error: productLookupError } = await client
    .from("products")
    .select("id, name_es, available")
    .eq("id", normalizedProductId)
    .maybeSingle();

  if (productLookupError || !product || product.available !== true) {
    return { ok: false, url: "" };
  }

  const whatsappUrl = buildWhatsAppLink(product.name_es);
  if (!whatsappUrl) {
    return { ok: false, url: "" };
  }

  const { data: insertedClick, error: insertError } = await client.from("product_whatsapp_clicks").insert({
    product_id: product.id,
  });

  if (process.env.NODE_ENV === "development") {
    console.info("[WhatsApp debug] click insert result", {
      succeeded: !insertError,
      insertedRow: insertedClick ?? null,
      error: insertError ? { code: insertError.code, message: insertError.message } : null,
    });
  }

  if (insertError) {
    console.error("WhatsApp click tracking failed", { code: insertError.code, message: insertError.message });
    return { ok: false, url: whatsappUrl };
  }

  return { ok: true, url: whatsappUrl };
}

export async function createWebsiteOrder(formData: FormData) {
  const rawCart = formData.get(ORDER_FORM_CART);
  const cartItems = parseCart(rawCart);

  const customerName = parseCustomerName(formData.get(ORDER_FORM_CUSTOMER_NAME));
  const customerPhone = parseCustomerPhone(formData.get(ORDER_FORM_CUSTOMER_PHONE));
  const customerEmail = parseEmail(formData.get(ORDER_FORM_CUSTOMER_EMAIL));
  const notes = parseNotes(formData.get(ORDER_FORM_NOTES));

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error("CART_REQUIRED");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("ORDER_UNAVAILABLE");
  }

  const client = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const productIds = cartItems
    .map((item) => (typeof item === "object" && item && "productId" in item ? item.productId : undefined))
    .filter((value): value is string => typeof value === "string" && uuidPattern.test(value));

  if (productIds.length !== cartItems.length) {
    throw new Error("PRODUCT_INVALID");
  }

  const { data: products, error: productError } = await client
    .from("products")
    .select("id, name_es, name_ar, price_cents, available")
    .in("id", productIds);

  if (productError || !products) {
    throw new Error("PRODUCT_LOOKUP_FAILED");
  }

  const productMap = new Map(products.map((product) => [product.id, product]));
  const [{ data: productSizes, error: sizesError }, { data: productSauces, error: saucesError }] = await Promise.all([
    client.from("product_sizes").select("product_id, size, price_cents").in("product_id", productIds),
    client.from("product_sauces").select("product_id, sauce_id, sauces(id, name_es, name_ar, available)").in("product_id", productIds),
  ]);
  if (sizesError || saucesError) throw new Error("PRODUCT_LOOKUP_FAILED");
  const sizesByProduct = new Map<string, string[]>();
  const sizePriceByProduct = new Map<string, Map<string, number>>();
  for (const entry of productSizes ?? []) {
    if (typeof entry.product_id === "string" && typeof entry.size === "string") {
      sizesByProduct.set(entry.product_id, [...(sizesByProduct.get(entry.product_id) ?? []), entry.size]);
      const sizePriceMap = sizePriceByProduct.get(entry.product_id) ?? new Map<string, number>();
      if (typeof entry.price_cents === "number" && Number.isInteger(entry.price_cents) && entry.price_cents >= 0) {
        sizePriceMap.set(entry.size, entry.price_cents);
      }
      sizePriceByProduct.set(entry.product_id, sizePriceMap);
    }
  }
  const saucesByProduct = new Map<string, Map<string, { name_es: string; name_ar: string }>>();
  for (const entry of productSauces ?? []) {
    const sauce = Array.isArray(entry.sauces) ? entry.sauces[0] : entry.sauces;
    if (typeof entry.product_id === "string" && typeof entry.sauce_id === "string" && sauce?.available === true && sauce.name_es !== "Sin salsas" && typeof sauce.name_es === "string" && typeof sauce.name_ar === "string") {
      const productSaucesMap = saucesByProduct.get(entry.product_id) ?? new Map();
      productSaucesMap.set(entry.sauce_id, { name_es: sauce.name_es, name_ar: sauce.name_ar });
      saucesByProduct.set(entry.product_id, productSaucesMap);
    }
  }

  const normalizedLines = cartItems.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("PRODUCT_INVALID");
    }

    const productId = typeof item.productId === "string" ? item.productId : undefined;
    const quantity = typeof item.quantity === "number" ? item.quantity : toNumber(item.quantity);

    if (!productId || !uuidPattern.test(productId)) {
      throw new Error("PRODUCT_INVALID");
    }

    const product = productMap.get(productId);
    if (!product || product.available !== true) {
      throw new Error("PRODUCT_UNAVAILABLE");
    }

    const fallbackUnitPriceCents = Number(product.price_cents);
    if (!Number.isInteger(fallbackUnitPriceCents) || fallbackUnitPriceCents < 0) {
      throw new Error("PRICE_INVALID");
    }

    const safeQuantity = toNumber(quantity);
    if (safeQuantity < 1) {
      throw new Error("QUANTITY_INVALID");
    }

    const requestedSize = typeof item.size === "string" && item.size ? item.size : null;
    const requestedSauceId = typeof item.sauceId === "string" && item.sauceId ? item.sauceId : null;
    const noSauceSelected = item.noSauceSelected === true;
    const availableSizes = sizesByProduct.get(productId) ?? [];
    const availableSauces = saucesByProduct.get(productId) ?? new Map();
    if ((availableSizes.length > 0 && (!requestedSize || !availableSizes.includes(requestedSize))) || (availableSizes.length === 0 && requestedSize)) throw new Error("SIZE_INVALID");
    if ((availableSauces.size > 0 && !noSauceSelected && (!requestedSauceId || !availableSauces.has(requestedSauceId))) || (availableSauces.size === 0 && (requestedSauceId || noSauceSelected)) || (noSauceSelected && requestedSauceId)) throw new Error("SAUCE_INVALID");
    const sauce = requestedSauceId ? availableSauces.get(requestedSauceId) : undefined;
    const sizePriceCents = requestedSize ? (sizePriceByProduct.get(productId)?.get(requestedSize) ?? fallbackUnitPriceCents) : fallbackUnitPriceCents;
    if (!Number.isInteger(sizePriceCents) || sizePriceCents < 0) {
      throw new Error("PRICE_INVALID");
    }

    return {
      productId,
      quantity: safeQuantity,
      nameEs: String(product.name_es ?? ""),
      nameAr: String(product.name_ar ?? ""),
      unitPriceCents: sizePriceCents,
      subtotalCents: sizePriceCents * safeQuantity,
      size: requestedSize,
      sauceId: requestedSauceId,
      sauceNameEs: noSauceSelected ? "Sin salsas" : sauce?.name_es ?? null,
      sauceNameAr: noSauceSelected ? "بدون صلصة" : sauce?.name_ar ?? null,
    };
  });

  const totalCents = normalizedLines.reduce((total, line) => total + line.subtotalCents, 0);

  const { data: orderData, error: insertOrderError } = await client
    .from("orders")
    .insert({
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail,
      notes,
      source: "website",
      status: "pending",
      payment_status: "pending",
      total_cents: totalCents,
    })
    .select("id, order_reference")
    .single();

  if (insertOrderError || !orderData) {
    throw new Error("ORDER_CREATE_FAILED");
  }

  const orderItems = normalizedLines.map((line) => ({
    order_id: orderData.id,
    product_id: line.productId,
    product_name_es: line.nameEs,
    product_name_ar: line.nameAr,
    unit_price_cents: line.unitPriceCents,
    quantity: line.quantity,
    subtotal_cents: line.subtotalCents,
    size: line.size,
    sauce_id: line.sauceId,
    sauce_name_es: line.sauceNameEs,
    sauce_name_ar: line.sauceNameAr,
  }));

  const { error: insertItemsError } = await client.from("order_items").insert(orderItems);
  if (insertItemsError) {
    throw new Error("ORDER_CREATE_FAILED");
  }

  let stripeSession: Stripe.Checkout.Session | null = null;
  const stripe = getStripeClient();

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    stripeSession = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "eur",
      customer_email: customerEmail ?? undefined,
      billing_address_collection: "auto",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: totalCents,
            product_data: {
              name: `Snack Delicias MyA order ${orderData.order_reference}`,
              description: `Order ${orderData.order_reference}`,
            },
          },
        },
      ],
      success_url: `${siteUrl}/checkout?status=success&order_reference=${encodeURIComponent(orderData.order_reference)}`,
      cancel_url: `${siteUrl}/checkout?status=cancelled&order_reference=${encodeURIComponent(orderData.order_reference)}`,
      metadata: {
        order_id: orderData.id,
        order_reference: orderData.order_reference,
      },
    });
  } catch {
    await client.from("orders").update({ payment_status: "pending" }).eq("id", orderData.id);
    throw new Error("PAYMENT_SETUP_FAILED");
  }

  if (!stripeSession?.id || !stripeSession.url) {
    await client.from("orders").update({ payment_status: "pending" }).eq("id", orderData.id);
    throw new Error("PAYMENT_SETUP_FAILED");
  }

  const { error: insertPaymentError } = await client.from("payments").insert({
    order_id: orderData.id,
    status: "pending",
    amount_cents: totalCents,
    provider: "stripe",
    provider_payment_id: stripeSession.id,
  });

  if (insertPaymentError) {
    await stripe.checkout.sessions.expire(stripeSession.id).catch(() => undefined);
    await client.from("orders").update({ payment_status: "pending" }).eq("id", orderData.id);
    throw new Error("PAYMENT_SETUP_FAILED");
  }

  await sendAdminNewOrderPushNotification({
    orderReference: orderData.order_reference,
    customerName,
    totalCents,
    paymentStatus: "pending",
  });

  return {
    success: true,
    orderReference: orderData.order_reference,
    totalCents,
    customerName,
    checkoutUrl: stripeSession.url,
  };
}
