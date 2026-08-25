import { notFound } from "next/navigation";
import { HomeFooter } from "../../components/home/HomeFooter";
import { HomeHeader } from "../../components/home/HomeHeader";
import { MenuCategory } from "../../components/menu/MenuCategory";
import { buildStorefrontMenu, type DatabaseCategoryRow, type DatabaseProductRow, type DatabaseProductSauceRow, type DatabaseSauceRow, type DatabaseSizeRow } from "../../domain/storefront-menu";
import { createSupabaseServerClient } from "../../lib/supabase/server";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: categoryRows, error: categoryError } = await supabase
    .from("categories")
    .select("id, slug, name_es, name_ar, description_es, description_ar, sort_order")
    .eq("slug", slug)
    .limit(1);

  if (categoryError || !categoryRows?.length) notFound();
  const categoryRow = categoryRows[0];
  const { data: productRows, error: productsError } = await supabase
    .from("products")
    .select("id, category_id, slug, name_es, name_ar, description_es, description_ar, price_cents, image_url, available, featured, sort_order")
    .eq("category_id", categoryRow.id)
    .eq("available", true)
    .order("sort_order");

  if (productsError || !productRows?.length) notFound();
  const productIds = productRows.map((product) => product.id);
  const [{ data: sizes }, { data: sauces }, { data: productSauces }] = await Promise.all([
    supabase.from("product_sizes").select("product_id, size, price_cents").in("product_id", productIds),
    supabase.from("sauces").select("id, name_es, name_ar, available"),
    supabase.from("product_sauces").select("product_id, sauce_id").in("product_id", productIds),
  ]);
  const menu = buildStorefrontMenu(
    [categoryRow] as DatabaseCategoryRow[],
    productRows as DatabaseProductRow[],
    (sizes ?? []) as DatabaseSizeRow[],
    (sauces ?? []) as DatabaseSauceRow[],
    (productSauces ?? []) as DatabaseProductSauceRow[],
  );
  const category = menu.categories[0];
  if (!category || !menu.products.length) notFound();

  return (
    <main className="home-page">
      <HomeHeader />
      <section className="menu-section section-spacing" id="menu">
        <div className="page-container">
          <MenuCategory category={category} products={menu.products} locale="es" showViewAll={false} />
        </div>
      </section>
      <HomeFooter />
    </main>
  );
}
