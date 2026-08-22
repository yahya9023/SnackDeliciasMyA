import { AdminDashboard } from "../../components/admin/AdminDashboard";
import { requireActiveAdmin } from "../../lib/supabase/auth";
import { createSupabaseServerClient } from "../../lib/supabase/server";

export default async function AdminPage() {
  const { admin } = await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const [{ data: products, error: productsError }, { data: categories, error: categoriesError }] = await Promise.all([
    supabase.from("products").select("id, category_id, slug, name_es, name_ar, description_es, description_ar, price_cents, image_url, available, featured, sort_order, created_at, updated_at").order("sort_order"),
    supabase.from("categories").select("id, name_es, name_ar, description_es, description_ar, slug, sort_order, created_at, updated_at").order("sort_order"),
  ]);

  return <AdminDashboard admin={admin} products={products ?? []} categories={categories ?? []} error={productsError?.message ?? categoriesError?.message ?? ""} />;
}
