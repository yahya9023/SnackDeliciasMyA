"use server";

import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { createSupabaseServerClient } from "../lib/supabase/server";
import { getActiveAdmin } from "../lib/supabase/auth";

async function requireAdminClient() {
  const activeAdmin = await getActiveAdmin();
  if (!activeAdmin) {
    throw new Error("Unauthorized");
  }
  return createSupabaseServerClient();
}

async function requireTrustedAdminClient() {
  const activeAdmin = await getActiveAdmin();
  if (!activeAdmin) throw new Error("Unauthorized");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey)
    throw new Error("Supabase server environment is not configured");
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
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
  if (!Number.isInteger(value) || value < 0)
    invalidInput("Invalid numeric value");
  return value;
}

function optionalCoordinate(
  formData: FormData,
  key: string,
  minimum: number,
  maximum: number,
) {
  const raw = optionalText(formData, key);
  if (raw === null) return null;
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value) || value < minimum || value > maximum)
    invalidInput(`Invalid ${key}`);
  return value;
}

function optionalUrl(formData: FormData, key: string) {
  const value = optionalText(formData, key);
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:")
      invalidInput(`Invalid ${key}`);
  } catch {
    invalidInput(`Invalid ${key}`);
  }
  return value;
}

function eurosToCents(formData: FormData) {
  const raw = optionalText(formData, "price_euros");
  if (raw === null) return null;
  const value = Number(raw.replace(",", "."));
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    Math.round(value * 100) !== value * 100
  ) {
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

function generateSlugFromText(value: string) {
  const slug = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return slug || "producto";
}

async function ensureCategoryExists(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  categoryId: string,
) {
  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  if (error) {
    console.error("Category validation failed", error);
    throw new Error("Could not validate category");
  }
  if (!data) invalidInput("Category does not exist");
}

const maxImageSize = 5 * 1024 * 1024;
const allowedImageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function getImageFile(formData: FormData) {
  const value = formData.get("image_file");
  if (!(value instanceof File) || value.size === 0) return null;
  const extension = allowedImageTypes.get(value.type);
  if (!extension) invalidInput("Invalid image type");
  if (value.size > maxImageSize) invalidInput("Image is too large");
  return { file: value, extension };
}

async function optimizeImageForStorage(file: File) {
  const input = Buffer.from(await file.arrayBuffer());
  const optimized = await sharp(input)
    .rotate()
    .webp({ quality: 82, effort: 4 })
    .toBuffer();

  return {
    buffer: optimized,
    contentType: "image/webp",
    extension: "webp",
  };
}

function storagePathFromUrl(value: string | null) {
  if (!value) return null;
  const marker = "/storage/v1/object/public/product-images/";
  return value.includes(marker) ? value.split(marker)[1] : value;
}

async function removeStoredImage(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  value: string | null,
) {
  const path = storagePathFromUrl(value);
  if (!path) return;
  const { error } = await supabase.storage
    .from("product-images")
    .remove([path]);
  if (error) console.error("Product image cleanup failed", error);
}

function homepageImageStoragePath(value: string | null) {
  if (!value || !value.startsWith("homepage/")) return null;
  return value;
}

async function removeHomepageImage(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  storagePath: string | null,
) {
  const path = homepageImageStoragePath(storagePath);
  if (!path) return;
  const { error } = await supabase.storage
    .from("homepage-images")
    .remove([path]);
  if (error) console.error("Homepage image cleanup failed", error);
}

export async function signOutAdmin() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/admin", "layout");
  redirect("/admin/login");
}

export async function updateOrderStatus(formData: FormData) {
  const supabase = await requireTrustedAdminClient();
  const orderId = requiredText(formData, "order_id");
  const status = requiredText(formData, "status");
  if (status !== "confirmed" && status !== "cancelled")
    throw new Error("Invalid order status");
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);
  if (error) {
    console.error("Order status update failed", error);
    throw new Error("Could not update order status");
  }
  revalidatePath("/admin");
}

export async function deleteAllOrders() {
  const supabase = await requireTrustedAdminClient();

  const { error: paymentsError } = await supabase
    .from("payments")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (paymentsError) {
    console.error("Bulk order payment cleanup failed", paymentsError);
    throw new Error("Could not delete all order payments");
  }

  const { error: itemsError } = await supabase
    .from("order_items")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (itemsError) {
    console.error("Bulk order item cleanup failed", itemsError);
    throw new Error("Could not delete all order items");
  }

  const { error } = await supabase
    .from("orders")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) {
    console.error("Bulk order deletion failed", error);
    throw new Error("Could not delete all orders");
  }

  revalidatePath("/admin");
}

export async function deleteAllSales() {
  const supabase = await requireTrustedAdminClient();

  const { error } = await supabase
    .from("payments")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) {
    console.error("Bulk sale deletion failed", error);
    throw new Error("Could not delete all sales");
  }

  revalidatePath("/admin");
}

export async function saveHomepageImage(formData: FormData) {
  const supabase = await requireAdminClient();
  const slot = Number(formData.get("slot"));
  const image = getImageFile(formData);
  if (![1, 2, 3].includes(slot) || !image)
    throw new Error("Invalid homepage image");

  const optimizedImage = await optimizeImageForStorage(image.file);

  const { data: current, error: currentError } = await supabase
    .from("homepage_images")
    .select("storage_path")
    .eq("slot", slot)
    .maybeSingle();
  if (currentError) throw new Error("Could not load homepage image");
  const storagePath = `homepage/slot-${slot}/${randomUUID()}.${optimizedImage.extension}`;
  const { error: uploadError } = await supabase.storage
    .from("homepage-images")
    .upload(storagePath, optimizedImage.buffer, {
      contentType: optimizedImage.contentType,
      upsert: false,
    });
  if (uploadError) throw new Error("Could not upload homepage image");
  const { data: publicUrlData } = supabase.storage
    .from("homepage-images")
    .getPublicUrl(storagePath);
  const { error: saveError } = await supabase
    .from("homepage_images")
    .upsert(
      { slot, image_url: publicUrlData.publicUrl, storage_path: storagePath },
      { onConflict: "slot" },
    );
  if (saveError) {
    await removeHomepageImage(supabase, storagePath);
    throw new Error("Could not save homepage image");
  }
  await removeHomepageImage(supabase, current?.storage_path ?? null);
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function saveBusinessSettings(formData: FormData) {
  const supabase = await requireAdminClient();
  const phone = optionalText(formData, "phone") ?? "";
  if (phone && !/^[+\d][\d\s().-]{5,24}$/.test(phone))
    invalidInput("Invalid phone");
  const days = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];
  const openingHours = days.map((day) => ({
    day,
    enabled: formData.get(`hours_${day}_enabled`) === "on",
    open: String(formData.get(`hours_${day}_open`) ?? ""),
    close: String(formData.get(`hours_${day}_close`) ?? ""),
    splitOpen: String(formData.get(`hours_${day}_split_open`) ?? ""),
    splitClose: String(formData.get(`hours_${day}_split_close`) ?? ""),
  }));
  const { error } = await supabase.from("business_settings").upsert(
    {
      id: 1,
      address: optionalText(formData, "address") ?? "",
      latitude: optionalCoordinate(formData, "latitude", -90, 90),
      longitude: optionalCoordinate(formData, "longitude", -180, 180),
      phone,
      opening_hours: openingHours,
      social_instagram: optionalUrl(formData, "social_instagram"),
      social_facebook: optionalUrl(formData, "social_facebook"),
      social_tiktok: optionalUrl(formData, "social_tiktok"),
      social_whatsapp: optionalText(formData, "social_whatsapp") ?? "",
    },
    { onConflict: "id" },
  );
  if (error) {
    console.error("Business settings mutation failed", error);
    throw new Error("Could not save business settings");
  }
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteHomepageImage(formData: FormData) {
  const supabase = await requireAdminClient();
  const slot = Number(formData.get("slot"));
  if (![1, 2, 3].includes(slot)) throw new Error("Invalid homepage image");
  const { data: current, error: lookupError } = await supabase
    .from("homepage_images")
    .select("storage_path")
    .eq("slot", slot)
    .maybeSingle();
  if (lookupError) throw new Error("Could not load homepage image");
  const { error } = await supabase
    .from("homepage_images")
    .delete()
    .eq("slot", slot);
  if (error) throw new Error("Could not delete homepage image");
  await removeHomepageImage(supabase, current?.storage_path ?? null);
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function clearWhatsAppAnalytics() {
  const supabase = await requireAdminClient();
  const { error } = await supabase
    .from("product_whatsapp_clicks")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) {
    console.error("WhatsApp analytics deletion failed", {
      code: error.code,
      message: error.message,
    });
    throw new Error("Could not clear WhatsApp analytics");
  }
  revalidatePath("/admin");
}

export async function saveProduct(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = optionalText(formData, "id");
  const image = getImageFile(formData);
  const removeImage = formData.get("remove_image") === "on";
  let generatedSlug = validSlug(
    generateSlugFromText(requiredText(formData, "name_es")),
  );
  let previousImageUrl: string | null = null;
  if (id) {
    const { data, error } = await supabase
      .from("products")
      .select("image_url, slug")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("Product image lookup failed", error);
      throw new Error("Could not load product image");
    }
    previousImageUrl = data?.image_url ?? null;
    if (data?.slug) {
      generatedSlug = data.slug;
    }
  }
  const payload = {
    category_id: requiredText(formData, "category_id"),
    name_es: requiredText(formData, "name_es"),
    name_ar: requiredText(formData, "name_ar"),
    description_es: requiredText(formData, "description_es"),
    description_ar: requiredText(formData, "description_ar"),
    slug: validSlug(generatedSlug),
    price_cents: eurosToCents(formData),
    image_url: previousImageUrl,
    available: formData.get("available") === "on",
    featured: formData.get("featured") === "on",
    sort_order: integerValue(formData, "sort_order"),
  };
  await ensureCategoryExists(supabase, payload.category_id);
  const sizes = formData
    .getAll("sizes")
    .filter(
      (value): value is string =>
        value === "M" || value === "L" || value === "XL",
    );
  const sizePriceBySize = new Map<string, number | null>();
  for (const size of ["M", "L", "XL"] as const) {
    if (!sizes.includes(size)) continue;
    const rawPrice = optionalText(formData, `size_price_${size}`);
    if (rawPrice === null) {
      sizePriceBySize.set(size, null);
      continue;
    }
    const value = Number(rawPrice.replace(",", "."));
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      Math.round(value * 100) !== value * 100
    ) {
      invalidInput(`Invalid ${size} price`);
    }
    sizePriceBySize.set(size, Math.round(value * 100));
  }
  const sauceIds = formData
    .getAll("sauce_ids")
    .filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
  if (new Set(sizes).size !== sizes.length) invalidInput("Invalid sizes");
  if (new Set(sauceIds).size !== sauceIds.length)
    invalidInput("Invalid sauces");
  if (sauceIds.length) {
    const { data: sauces, error: sauceError } = await supabase
      .from("sauces")
      .select("id")
      .in("id", sauceIds);
    if (sauceError || (sauces ?? []).length !== sauceIds.length)
      invalidInput("Invalid sauces");
  }
  if (removeImage && !image) payload.image_url = null;

  let productId = id;
  if (id) {
    const { error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", id);
    if (error) {
      console.error("Product mutation failed", error);
      throw new Error("Could not save product");
    }
  } else {
    const { data, error } = await supabase
      .from("products")
      .insert(payload)
      .select("id")
      .single();
    if (error || !data) {
      console.error("Product creation failed", error);
      throw new Error("Could not save product");
    }
    productId = data.id;
  }

  if (!productId) throw new Error("Could not save product");
  const { error: clearSizesError } = await supabase
    .from("product_sizes")
    .delete()
    .eq("product_id", productId);
  const { error: clearSaucesError } = await supabase
    .from("product_sauces")
    .delete()
    .eq("product_id", productId);
  if (clearSizesError || clearSaucesError)
    throw new Error("Could not save product options");
  if (sizes.length) {
    const sizeRows = sizes.map((size) => ({
      product_id: productId,
      size,
      price_cents: sizePriceBySize.get(size) ?? null,
    }));
    const { error } = await supabase.from("product_sizes").insert(sizeRows);
    if (error) {
      console.error("Product size insert failed", {
        code: error.code,
        message: error.message,
        productId,
        sizes,
      });
      if (
        error.code === "42703" ||
        /column.*price_cents|price_cents.*column/i.test(error.message)
      ) {
        throw new Error(
          process.env.NODE_ENV === "development"
            ? "Database migration missing: product_sizes.price_cents must exist. Apply supabase/migrations/20260825000100_size_price_support.sql."
            : "Could not save product sizes",
        );
      }
      throw new Error("Could not save product sizes");
    }
  }
  if (sauceIds.length) {
    const { error } = await supabase
      .from("product_sauces")
      .insert(
        sauceIds.map((sauceId) => ({
          product_id: productId,
          sauce_id: sauceId,
        })),
      );
    if (error) throw new Error("Could not save product sauces");
  }

  if (image && productId) {
    const optimizedImage = await optimizeImageForStorage(image.file);
    const path = `${productId}/${randomUUID()}.${optimizedImage.extension}`;
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, optimizedImage.buffer, {
        contentType: optimizedImage.contentType,
        upsert: false,
      });
    if (uploadError) {
      console.error("Product image upload failed", {
        fileName: image.file.name,
        fileType: image.file.type,
        fileSize: image.file.size,
        storagePath: path,
        message: uploadError.message,
      });
      if (!id) await supabase.from("products").delete().eq("id", productId);
      throw new Error(
        process.env.NODE_ENV === "development"
          ? `Storage upload failed: ${uploadError.message} | file=${image.file.name} | type=${image.file.type} | size=${image.file.size} | path=${path}`
          : "Could not upload product image",
      );
    }
    const { data: publicUrlData } = supabase.storage
      .from("product-images")
      .getPublicUrl(path);
    const { error: imageUpdateError } = await supabase
      .from("products")
      .update({ image_url: publicUrlData.publicUrl })
      .eq("id", productId);
    if (imageUpdateError) {
      await removeStoredImage(supabase, publicUrlData.publicUrl);
      if (!id) await supabase.from("products").delete().eq("id", productId);
      console.error("Product image reference update failed", imageUpdateError);
      throw new Error("Could not save product image");
    }
    if (previousImageUrl) await removeStoredImage(supabase, previousImageUrl);
  } else if (removeImage && previousImageUrl) {
    await removeStoredImage(supabase, previousImageUrl);
  }
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteProduct(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = requiredText(formData, "id");
  const { data: product, error: lookupError } = await supabase
    .from("products")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();
  if (lookupError) {
    console.error("Product lookup failed", { productId: id, error: lookupError });
    throw new Error("Could not delete product");
  }

  const cleanupSteps = [
    supabase.from("product_sizes").delete().eq("product_id", id),
    supabase.from("product_sauces").delete().eq("product_id", id),
    supabase.from("product_whatsapp_clicks").delete().eq("product_id", id),
    supabase.from("order_items").update({ product_id: null }).eq("product_id", id),
  ];

  const cleanupResults = await Promise.all(cleanupSteps);
  const failedCleanup = cleanupResults.find((result) => result.error);
  if (failedCleanup?.error) {
    console.error("Product deletion cleanup failed", {
      productId: id,
      error: failedCleanup.error,
    });
    throw new Error("Could not delete product");
  }

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    console.error("Product deletion failed", { productId: id, error });
    throw new Error("Could not delete product");
  }

  if (product?.image_url) await removeStoredImage(supabase, product.image_url);
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function saveCategory(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = optionalText(formData, "id");
  let currentCategory: { description_es: string | null; description_ar: string | null; slug: string | null } | null = null;

  if (id) {
    const { data, error } = await supabase
      .from("categories")
      .select("description_es, description_ar, slug")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("Category lookup failed", error);
      throw new Error("Could not save category");
    }
    currentCategory = data;
  }

  const generatedSlug = validSlug(
    optionalText(formData, "slug") ??
      currentCategory?.slug ??
      generateSlugFromText(requiredText(formData, "name_es")),
  );

  const payload = {
    name_es: requiredText(formData, "name_es"),
    name_ar: requiredText(formData, "name_ar"),
    description_es: optionalText(formData, "description_es") ?? currentCategory?.description_es ?? "",
    description_ar: optionalText(formData, "description_ar") ?? currentCategory?.description_ar ?? "",
    slug: generatedSlug,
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
  const { count, error: countError } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);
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

export async function saveSauce(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = optionalText(formData, "id");
  const payload = {
    name_es: requiredText(formData, "name_es"),
    name_ar: requiredText(formData, "name_ar"),
    available: formData.get("available") === "on",
  };
  const result = id
    ? await supabase.from("sauces").update(payload).eq("id", id)
    : await supabase.from("sauces").insert(payload);
  if (result.error) {
    console.error("Sauce mutation failed", result.error);
    throw new Error("Could not save sauce");
  }
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteSauce(formData: FormData) {
  const supabase = await requireAdminClient();
  const id = requiredText(formData, "id");
  const { error } = await supabase
    .from("sauces")
    .update({ available: false })
    .eq("id", id);
  if (error) throw new Error("Could not deactivate sauce");
  revalidatePath("/admin");
  revalidatePath("/");
}
