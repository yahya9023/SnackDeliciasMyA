"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLanguage } from "../i18n/LanguageProvider";
import { deleteCategory, deleteProduct, saveCategory, saveProduct, signOutAdmin } from "../../admin/actions";

type AdminRow = Record<string, string | number | boolean | null>;

type AdminDashboardProps = { admin: AdminRow; products: AdminRow[]; categories: AdminRow[]; error: string };

export function AdminDashboard({ admin, products, categories, error }: AdminDashboardProps) {
  const { copy } = useLanguage();
  const router = useRouter();
  const [section, setSection] = useState<"products" | "categories" | "orders" | "sales">("products");
  const [productId, setProductId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function runAction(action: (formData: FormData) => Promise<void>, formData: FormData) {
    setActionError("");
    setSuccessMessage("");
    startTransition(async () => {
      try { await action(formData); setProductId(null); setCategoryId(null); setSuccessMessage(copy.admin.saved); router.refresh(); }
      catch (error) {
        if (error instanceof Error && error.message === "CATEGORY_HAS_PRODUCTS") {
          setActionError(copy.admin.categoryHasProducts);
        } else if (process.env.NODE_ENV === "development" && error instanceof Error) {
          setActionError(error.message);
        } else {
          setActionError(copy.admin.requestError);
        }
      }
    });
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand-mark" href="/"><span className="brand-mark__dot" aria-hidden="true" /><span>Snack <b>Delicias</b> MyA</span></Link>
        <nav aria-label={copy.admin.dashboard}>
          {([["products", copy.admin.products], ["categories", copy.admin.categories], ["orders", copy.admin.orders], ["sales", copy.admin.sales]] as const).map(([id, label]) => <button className={section === id ? "admin-nav-button admin-nav-button--active" : "admin-nav-button"} key={id} onClick={() => setSection(id)} type="button">{label}</button>)}
        </nav>
        <form action={signOutAdmin}><button className="admin-logout" type="submit">{copy.admin.logout}</button></form>
      </aside>
      <section className="admin-content">
        <header className="admin-header"><div><p className="eyebrow">{copy.admin.dashboard}</p><h1>{section === "products" ? copy.admin.products : section === "categories" ? copy.admin.categories : section === "orders" ? copy.admin.orders : copy.admin.sales}</h1></div><div className="admin-user"><strong>{String(admin.display_name || admin.email)}</strong><span>{String(admin.role)}</span></div></header>
        {error || actionError ? <p className="admin-error" role="alert">{actionError || error}</p> : null}
        {successMessage ? <p className="admin-success" role="status">{successMessage}</p> : null}
        {section === "products" ? <ProductManager products={products} categories={categories} editingId={productId} setEditingId={setProductId} copy={copy.admin} pending={isPending} onSave={runAction} /> : null}
        {section === "categories" ? <CategoryManager categories={categories} editingId={categoryId} setEditingId={setCategoryId} copy={copy.admin} pending={isPending} onSave={runAction} /> : null}
        {section === "orders" || section === "sales" ? <div className="admin-placeholder"><h2>{section === "orders" ? copy.admin.orders : copy.admin.sales}</h2><p>{copy.admin.comingSoon}</p></div> : null}
      </section>
    </main>
  );
}

type ManagerCopy = Record<string, string>;
type ActionRunner = (action: (formData: FormData) => Promise<void>, formData: FormData) => void;

function ProductManager({ products, categories, editingId, setEditingId, copy, pending, onSave }: { products: AdminRow[]; categories: AdminRow[]; editingId: string | null; setEditingId: (id: string | null) => void; copy: ManagerCopy; pending: boolean; onSave: ActionRunner }) {
  const editing = products.find((product) => product.id === editingId);
  return <div className="admin-manager"><div className="admin-section-heading"><div><h2>{copy.products}</h2><p>{products.length ? `${products.length} ${copy.products.toLowerCase()}` : copy.emptyProducts}</p></div><button className="button-primary" onClick={() => setEditingId("")} type="button">{copy.addProduct}</button></div>{editingId !== null ? <ProductForm product={editing} categories={categories} copy={copy} pending={pending} onSave={onSave} onCancel={() => setEditingId(null)} /> : null}<div className="admin-list">{products.map((product) => <article className="admin-list-row" key={String(product.id)}><div><strong>{String(product.name_es)}</strong><span>{String(product.name_ar)} · {product.available ? copy.available : ""}</span></div><div className="admin-row-actions"><button onClick={() => setEditingId(String(product.id))} type="button">{copy.editProduct}</button><form action={async (formData) => onSave(deleteProduct, formData)}><input name="id" type="hidden" value={String(product.id)} /><button onClick={(event) => { if (!window.confirm(copy.confirmDelete)) event.preventDefault(); }} type="submit">{copy.delete}</button></form></div></article>)}</div></div>;
}

function ProductForm({ product, categories, copy, pending, onSave, onCancel }: { product?: AdminRow; categories: AdminRow[]; copy: ManagerCopy; pending: boolean; onSave: ActionRunner; onCancel: () => void }) {
  const [preview, setPreview] = useState(String(product?.image_url ?? ""));
  const [fileError, setFileError] = useState("");

  return <form className="admin-editor admin-form" encType="multipart/form-data" onSubmit={(event) => { event.preventDefault(); if (!fileError) onSave(saveProduct, new FormData(event.currentTarget)); }}><input name="id" type="hidden" value={String(product?.id ?? "")} /><label>{copy.nameEs}<input defaultValue={String(product?.name_es ?? "")} name="name_es" required /></label><label>{copy.nameAr}<input defaultValue={String(product?.name_ar ?? "")} name="name_ar" required /></label><label>{copy.descriptionEs}<textarea defaultValue={String(product?.description_es ?? "")} name="description_es" required /></label><label>{copy.descriptionAr}<textarea defaultValue={String(product?.description_ar ?? "")} name="description_ar" required /></label><label>{copy.category}<select defaultValue={String(product?.category_id ?? categories[0]?.id ?? "")} name="category_id" required>{categories.map((category) => <option key={String(category.id)} value={String(category.id)}>{String(category.name_es)}</option>)}</select></label><label>{copy.priceEuros}<input defaultValue={product?.price_cents == null ? "" : (Number(product.price_cents) / 100).toFixed(2)} min="0" name="price_euros" step="0.01" type="number" /></label><label>{copy.imageUpload}<input accept="image/jpeg,image/png,image/webp" name="image_file" onChange={(event) => { const file = event.target.files?.[0]; setFileError(""); if (!file) { setPreview(String(product?.image_url ?? "")); return; } if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setFileError(copy.imageTypeError); setPreview(""); return; } if (file.size > 5 * 1024 * 1024) { setFileError(copy.imageSizeError); setPreview(""); return; } setPreview(URL.createObjectURL(file)); }} type="file" /></label>{preview ? <div className="admin-image-preview"><span>{product?.image_url && !fileError ? copy.currentImage : copy.imageUpload}</span><Image alt={copy.imageUpload} height={192} src={preview} unoptimized width={256} /></div> : null}{fileError ? <p className="admin-error" role="alert">{fileError}</p> : null}{product?.image_url ? <label className="admin-checkbox"><input name="remove_image" type="checkbox" />{copy.imageRemove}</label> : null}<label>{copy.sortOrder}<input defaultValue={String(product?.sort_order ?? 0)} min="0" name="sort_order" type="number" /></label><label className="admin-checkbox"><input defaultChecked={product?.available !== false} name="available" type="checkbox" />{copy.available}</label><label className="admin-checkbox"><input defaultChecked={Boolean(product?.featured)} name="featured" type="checkbox" />{copy.featured}</label><div className="admin-editor-actions"><button className="button-primary" disabled={pending || Boolean(fileError)} type="submit">{copy.save}</button><button className="button-secondary" onClick={onCancel} type="button">{copy.cancel}</button></div></form>;
}

function CategoryManager({ categories, editingId, setEditingId, copy, pending, onSave }: { categories: AdminRow[]; editingId: string | null; setEditingId: (id: string | null) => void; copy: ManagerCopy; pending: boolean; onSave: ActionRunner }) {
  const editing = categories.find((category) => category.id === editingId);
  return <div className="admin-manager"><div className="admin-section-heading"><div><h2>{copy.categories}</h2><p>{categories.length ? `${categories.length} ${copy.categories.toLowerCase()}` : copy.emptyCategories}</p></div><button className="button-primary" onClick={() => setEditingId("")} type="button">{copy.addCategory}</button></div>{editingId !== null ? <CategoryForm category={editing} copy={copy} pending={pending} onSave={onSave} onCancel={() => setEditingId(null)} /> : null}<div className="admin-list">{categories.map((category) => <article className="admin-list-row" key={String(category.id)}><div><strong>{String(category.name_es)}</strong><span>{String(category.name_ar)} · {copy.sortOrder}: {String(category.sort_order)}</span></div><div className="admin-row-actions"><button onClick={() => setEditingId(String(category.id))} type="button">{copy.editCategory}</button><form action={async (formData) => onSave(deleteCategory, formData)}><input name="id" type="hidden" value={String(category.id)} /><button onClick={(event) => { if (!window.confirm(copy.confirmDelete)) event.preventDefault(); }} type="submit">{copy.delete}</button></form></div></article>)}</div></div>;
}

function CategoryForm({ category, copy, pending, onSave, onCancel }: { category?: AdminRow; copy: ManagerCopy; pending: boolean; onSave: ActionRunner; onCancel: () => void }) {
  return <form className="admin-editor admin-form" onSubmit={(event) => { event.preventDefault(); onSave(saveCategory, new FormData(event.currentTarget)); }}><input name="id" type="hidden" value={String(category?.id ?? "")} /><label>{copy.nameEs}<input defaultValue={String(category?.name_es ?? "")} name="name_es" required /></label><label>{copy.nameAr}<input defaultValue={String(category?.name_ar ?? "")} name="name_ar" required /></label><label>{copy.descriptionEs}<textarea defaultValue={String(category?.description_es ?? "")} name="description_es" required /></label><label>{copy.descriptionAr}<textarea defaultValue={String(category?.description_ar ?? "")} name="description_ar" required /></label><label>{copy.slug}<input defaultValue={String(category?.slug ?? "")} name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></label><label>{copy.sortOrder}<input defaultValue={String(category?.sort_order ?? 0)} min="0" name="sort_order" type="number" /></label><div className="admin-editor-actions"><button className="button-primary" disabled={pending} type="submit">{copy.save}</button><button className="button-secondary" onClick={onCancel} type="button">{copy.cancel}</button></div></form>;
}
