"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../lib/supabase/server";
import { getActiveAdmin } from "../lib/supabase/auth";

async function requireAdminClient() {
  const activeAdmin = await getActiveAdmin();
  if (!activeAdmin) {
    throw new Error("Unauthorized");
  }
  return createSupabaseServerClient();
}

function invalidInput(message: string): never {
  throw new Error(message);
}

function requiredText(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Missing ${key}`);
  }
  return value.trim();
}

function optionalText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function integerValue(formData: FormData, key: string) {
  const raw = formData.get(key);
  const value = Number(raw);
  if (raw === null || raw === "") return 0;
  if (!Number.isInteger(value) || value < 0) invalidInput("Invalid numeric value");
  return value;
}

function eurosToCents(formData: FormData) {
  const raw = optionalText(formData, "price_euros");
  if (raw === null) return null;
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value) || value < 0 || Math.round(value * 100) !== value * 100) {
    invalidInput("Invalid price");
  }
  return Math.round(value * 100);
}

function validSlug(value: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    invalidInput("Invalid slug");
  }
  return value;
}

async function ensureCategoryExists(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, categoryId: string) {
  const { data, error } = await supabase.from("categories").select("id").eq("id", categoryId).maybeSingle();
  if (error) {
    console.error("Category validation failed", error);
    throw new Error("Could not validate category");
  }
  if (!data) invalidInput("Category does not exist");
}

export async function signOutAdmin() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/admin", "layout");
  redirect("/admin/login");
}

export async function saveProduct(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = optionalText(formData, "id");
  const payload = {
    category_id: requiredText(formData, "category_id"),
    name_es: requiredText(formData, "name_es"),
    name_ar: requiredText(formData, "name_ar"),
    description_es: requiredText(formData, "description_es"),
    description_ar: requiredText(formData, "description_ar"),
    price_cents: eurosToCents(formData),
    image_url: optionalText(formData, "image_url"),
    available: formData.get("available") === "on",
    featured: formData.get("featured") === "on",
    sort_order: integerValue(formData, "sort_order"),
  };
  await ensureCategoryExists(supabase, payload.category_id);
  const result = id
    ? await supabase.from("products").update(payload).eq("id", id)
    : await supabase.from("products").insert(payload);
  if (result.error) {
    console.error("Product mutation failed", result.error);
    throw new Error("Could not save product");
  }
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteProduct(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = requiredText(formData, "id");
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    console.error("Product deletion failed", error);
    throw new Error("Could not delete product");
  }
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function saveCategory(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = optionalText(formData, "id");
  const payload = {
    name_es: requiredText(formData, "name_es"),
    name_ar: requiredText(formData, "name_ar"),
    description_es: requiredText(formData, "description_es"),
    description_ar: requiredText(formData, "description_ar"),
    slug: validSlug(requiredText(formData, "slug")),
    sort_order: integerValue(formData, "sort_order"),
  };
  const result = id
    ? await supabase.from("categories").update(payload).eq("id", id)
    : await supabase.from("categories").insert(payload);
  if (result.error) {
    console.error("Category mutation failed", result.error);
    throw new Error("Could not save category");
  }
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteCategory(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = requiredText(formData, "id");
  const { count, error: countError } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
  if (countError) {
    console.error("Category product check failed", countError);
    throw new Error("Could not verify category dependencies");
  }
  if ((count ?? 0) > 0) {
    throw new Error("CATEGORY_HAS_PRODUCTS");
  }
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    console.error("Category deletion failed", error);
    throw new Error("Could not delete category");
  }
  revalidatePath("/admin");
  revalidatePath("/");
}
