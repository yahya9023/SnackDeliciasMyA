import { AdminDashboard } from "../../components/admin/AdminDashboard";
import { requireActiveAdmin } from "../../lib/supabase/auth";
import { createSupabaseServerClient } from "../../lib/supabase/server";

export default async function AdminPage() {
  const { admin } = await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const [
    { data: products, error: productsError },
    { data: categories, error: categoriesError },
    { data: orders, error: ordersError },
    { data: orderItems, error: orderItemsError },
    { data: payments, error: paymentsError },
    { data: whatsappClicks, error: whatsappClicksError },
    { data: recentWhatsappClicks, error: recentWhatsappClicksError },
    { data: homepageImages, error: homepageImagesError },
    { data: sauces, error: saucesError },
    { data: productSizes, error: productSizesError },
    { data: productSauces, error: productSaucesError },
    { data: businessSettings, error: businessSettingsError },
  ] = await Promise.all([
    supabase.from("products").select("id, category_id, slug, name_es, name_ar, description_es, description_ar, price_cents, image_url, available, featured, sort_order, created_at, updated_at").order("sort_order"),
    supabase.from("categories").select("id, name_es, name_ar, description_es, description_ar, slug, sort_order, created_at, updated_at").order("sort_order"),
    supabase.from("orders").select("id, order_reference, customer_name, customer_phone, customer_email, source, status, payment_status, total_cents, notes, created_at, updated_at").order("created_at", { ascending: false }),
    supabase.from("order_items").select("id, order_id, product_name_es, product_name_ar, unit_price_cents, quantity, subtotal_cents, size, sauce_name_es, sauce_name_ar, created_at").order("created_at"),
    supabase.from("payments").select("id, order_id, status, amount_cents, provider, created_at, updated_at").order("created_at", { ascending: false }),
    supabase.from("product_whatsapp_clicks").select("id, product_id, created_at").order("created_at", { ascending: false }),
    supabase.from("product_whatsapp_clicks").select("id, product_id, created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(5),
    supabase.from("homepage_images").select("id, slot, image_url, storage_path, created_at, updated_at").order("slot"),
    supabase.from("sauces").select("id, name_es, name_ar, available, created_at, updated_at").order("name_es"),
    supabase.from("product_sizes").select("product_id, size, price_cents"),
    supabase.from("product_sauces").select("product_id, sauce_id"),
    supabase.from("business_settings").select("id, address, latitude, longitude, phone, opening_hours, social_instagram, social_facebook, social_tiktok, social_whatsapp, updated_at").eq("id", 1).maybeSingle(),
  ]);

  const productNames = new Map((products ?? []).map((product) => [String(product.id), String(product.name_es)]));
  const whatsappSummary = new Map<string, { productId: string; productName: string; clickCount: number; lastClickedAt: string }>();
  for (const click of whatsappClicks ?? []) {
    const productId = String(click.product_id);
    const existing = whatsappSummary.get(productId);
    if (existing) existing.clickCount += 1;
    else whatsappSummary.set(productId, { productId, productName: productNames.get(productId) ?? "Producto eliminado", clickCount: 1, lastClickedAt: String(click.created_at) });
  }
  const whatsappAnalytics = [...whatsappSummary.values()].sort((left, right) => right.clickCount - left.clickCount);
  const whatsappRecent = (recentWhatsappClicks ?? [])
    .map((click) => ({ id: String(click.id), productId: String(click.product_id), productName: productNames.get(String(click.product_id)) ?? "Producto eliminado", clickedAt: String(click.created_at) }))
    .sort((left, right) => {
      const timestampDifference = Date.parse(right.clickedAt) - Date.parse(left.clickedAt);
      return timestampDifference || right.id.localeCompare(left.id);
    })
    .slice(0, 5);
  if (process.env.NODE_ENV === "development") {
    const newestClick = recentWhatsappClicks?.[0] ?? null;
    console.info("[WhatsApp debug] admin initial recent query", {
      succeeded: !recentWhatsappClicksError,
      error: recentWhatsappClicksError ? { code: recentWhatsappClicksError.code, message: recentWhatsappClicksError.message } : null,
      rowCount: recentWhatsappClicks?.length ?? 0,
      newestRow: newestClick ? { id: newestClick.id, product_id: newestClick.product_id, created_at: newestClick.created_at } : null,
    });
  }
  const paidPayments = (payments ?? []).filter((payment) => payment.status === "paid" && orders?.some((order) => String(order.id) === String(payment.order_id) && order.payment_status === "paid"));

  return <AdminDashboard admin={admin} products={products ?? []} categories={categories ?? []} orders={orders ?? []} orderItems={orderItems ?? []} payments={paidPayments} whatsappAnalytics={whatsappAnalytics} whatsappRecent={whatsappRecent} homepageImages={homepageImages ?? []} sauces={sauces ?? []} productSizes={productSizes ?? []} productSauces={productSauces ?? []} businessSettings={businessSettings ?? {}} error={productsError?.message ?? categoriesError?.message ?? ordersError?.message ?? orderItemsError?.message ?? paymentsError?.message ?? whatsappClicksError?.message ?? recentWhatsappClicksError?.message ?? homepageImagesError?.message ?? saucesError?.message ?? productSizesError?.message ?? productSaucesError?.message ?? businessSettingsError?.message ?? ""} />;
}
