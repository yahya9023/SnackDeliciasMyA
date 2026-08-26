"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import type { RealtimePostgresInsertPayload } from "@supabase/supabase-js";
import { useLanguage } from "../i18n/LanguageProvider";
import { ImagePlaceholder } from "../home/ImagePlaceholder";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";
import {
  clearWhatsAppAnalytics,
  deleteAllOrders,
  deleteAllSales,
  deleteCategory,
  deleteHomepageImage,
  deleteProduct,
  deleteSauce,
  saveBusinessSettings,
  saveCategory,
  saveHomepageImage,
  saveProduct,
  saveSauce,
  signOutAdmin,
  updateOrderStatus,
} from "../../admin/actions";

type AdminRow = Record<string, string | number | boolean | null>;

type AdminDashboardProps = {
  admin: AdminRow;
  products: AdminRow[];
  categories: AdminRow[];
  orders: AdminRow[];
  orderItems: AdminRow[];
  payments: AdminRow[];
  whatsappAnalytics: WhatsAppAnalyticsRow[];
  whatsappRecent: WhatsAppRecentRow[];
  homepageImages: AdminRow[];
  sauces: AdminRow[];
  productSizes: AdminRow[];
  productSauces: AdminRow[];
  businessSettings: Record<string, unknown>;
  error: string;
};
type WhatsAppAnalyticsRow = {
  productId: string;
  productName: string;
  clickCount: number;
  lastClickedAt: string;
};
type WhatsAppRecentRow = {
  id: string;
  productId: string;
  productName: string;
  clickedAt: string;
};
type AdminOrderRealtime = {
  id?: string;
  order_reference?: string;
  customer_name?: string;
  total_cents?: number;
  payment_status?: string;
  source?: string;
};
type AdminOrderNotification = {
  id: string;
  orderReference: string;
  customerName: string;
  totalCents: number;
  paymentStatus: "paid" | "pending";
  createdAt: number;
};
type AdminSection =
  | "products"
  | "categories"
  | "sauces"
  | "orders"
  | "sales"
  | "whatsapp"
  | "homepage-images"
  | "information";

const sectionQueryValues: Record<AdminSection, string> = {
  products: "productos",
  categories: "categorias",
  sauces: "salsas",
  orders: "pedidos",
  sales: "ventas",
  whatsapp: "whatsapp",
  "homepage-images": "homepage-images",
  information: "informacion",
};

function sectionFromQuery(value: string | null): AdminSection {
  const section = (
    Object.entries(sectionQueryValues) as [AdminSection, string][]
  ).find(([, queryValue]) => queryValue === value)?.[0];
  return section ?? "products";
}

export function AdminDashboard({
  admin,
  products,
  categories,
  orders,
  orderItems,
  payments,
  whatsappAnalytics,
  whatsappRecent,
  homepageImages,
  sauces,
  productSizes,
  productSauces,
  businessSettings,
  error,
}: AdminDashboardProps) {
  const { copy } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const section = sectionFromQuery(searchParams.get("section"));
  const [productId, setProductId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [isClearingAnalytics, setIsClearingAnalytics] = useState(false);
  const [orderAction, setOrderAction] = useState<{
    id: string;
    reference: string;
    status: "confirmed" | "cancelled";
  } | null>(null);
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<
    "orders" | "sales" | null
  >(null);
  const [notifications, setNotifications] = useState<AdminOrderNotification[]>(
    [],
  );
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(
    null,
  );
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");
  const [pushStatus, setPushStatus] = useState(
    "Aún no has activado las notificaciones.",
  );
  const [isRegisteringPush, setIsRegisteringPush] = useState(false);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined") return;

    function initPushState() {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        setPushPermission("unsupported");
        setPushStatus("Tu navegador no soporta notificaciones push.");
        return;
      }

      const nextPermission =
        Notification.permission === "granted"
          ? "granted"
          : Notification.permission === "denied"
            ? "denied"
            : "default";
      setPushPermission(nextPermission);

      if (nextPermission === "granted") {
        setPushStatus("✓ Notificaciones de pedidos activadas");
      } else if (nextPermission === "denied") {
        setPushStatus(
          "Las notificaciones del navegador están deshabilitadas. Actívalas en la configuración del navegador.",
        );
      }
    }

    initPushState();
  }, []);

  useEffect(() => {
    const knownOrderIds = new Set(
      (orders ?? []).map((order) => String(order.id)),
    );
    seenOrderIdsRef.current = knownOrderIds;
  }, [orders]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel("admin-new-order-alerts");

    const subscription = channel.on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "orders" },
      (payload: RealtimePostgresInsertPayload<Record<string, unknown>>) => {
        const newOrder = payload.new as Partial<AdminOrderRealtime>;
        const orderId = String(newOrder.id ?? "");
        const paymentStatus = String(newOrder.payment_status ?? "pending");
        const orderReference = String(newOrder.order_reference ?? orderId);
        const source = String(newOrder.source ?? "");

        if (
          !orderId ||
          source !== "website" ||
          seenOrderIdsRef.current.has(orderId)
        )
          return;

        const nextNotification: AdminOrderNotification = {
          id: orderId,
          orderReference,
          customerName: String(newOrder.customer_name ?? "Cliente"),
          totalCents: Number(newOrder.total_cents ?? 0),
          paymentStatus: paymentStatus === "paid" ? "paid" : "pending",
          createdAt: Date.now(),
        };

        seenOrderIdsRef.current.add(orderId);
        setNotifications((current) =>
          [
            nextNotification,
            ...current.filter((item) => item.id !== nextNotification.id),
          ].slice(0, 3),
        );
        setHighlightedOrderId(orderId);
      },
    );

    void subscription.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!highlightedOrderId) return;
    const timeoutId = window.setTimeout(
      () => setHighlightedOrderId(null),
      5000,
    );
    return () => window.clearTimeout(timeoutId);
  }, [highlightedOrderId]);

  useEffect(() => {
    if (!orderAction) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) setOrderAction(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isPending, orderAction]);

  function runAction(
    action: (formData: FormData) => Promise<void>,
    formData: FormData,
  ) {
    setActionError("");
    setSuccessMessage("");
    startTransition(async () => {
      try {
        await action(formData);
        setProductId(null);
        setCategoryId(null);
        setSuccessMessage(copy.admin.saved);
        router.refresh();
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "CATEGORY_HAS_PRODUCTS"
        ) {
          setActionError(copy.admin.categoryHasProducts);
        } else if (
          process.env.NODE_ENV === "development" &&
          error instanceof Error
        ) {
          setActionError(error.message);
        } else {
          setActionError(copy.admin.requestError);
        }
      }
    });
  }

  function clearAnalytics() {
    setIsClearingAnalytics(true);
    setActionError("");
    setSuccessMessage("");
    void clearWhatsAppAnalytics()
      .then(() => {
        setIsClearDialogOpen(false);
        setSuccessMessage("Historial eliminado correctamente.");
        router.refresh();
      })
      .catch(() =>
        setActionError("No se pudo eliminar el historial. Inténtalo de nuevo."),
      )
      .finally(() => setIsClearingAnalytics(false));
  }

  function navigateToSection(nextSection: AdminSection) {
    router.push(`/admin?section=${sectionQueryValues[nextSection]}`);
  }

  function confirmOrderAction() {
    if (!orderAction) return;
    const formData = new FormData();
    formData.set("order_id", orderAction.id);
    formData.set("status", orderAction.status);
    setActionError("");
    startTransition(async () => {
      try {
        await updateOrderStatus(formData);
        setOrderAction(null);
        setSuccessMessage("Pedido actualizado.");
        router.refresh();
      } catch {
        setActionError(copy.admin.requestError);
      }
    });
  }

  function confirmBulkDeleteTarget() {
    if (!bulkDeleteTarget) return;
    setActionError("");
    startTransition(async () => {
      try {
        if (bulkDeleteTarget === "orders") {
          await deleteAllOrders();
          setSuccessMessage("Todos los pedidos eliminados.");
        } else {
          await deleteAllSales();
          setSuccessMessage("Todas las ventas eliminadas.");
        }
        setBulkDeleteTarget(null);
        router.refresh();
      } catch {
        setActionError(copy.admin.requestError);
      }
    });
  }

  async function enableOrderNotifications() {
    if (typeof window === "undefined") return;

    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setPushPermission("unsupported");
      setPushStatus("Tu navegador no soporta Web Push.");
      return;
    }

    setIsRegisteringPush(true);
    setPushStatus("Activando notificaciones...");

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushPermission(permission);
        setPushStatus(
          "Las notificaciones quedaron desactivadas por el navegador.",
        );
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
      if (!publicKey) {
        setPushPermission("granted");
        setPushStatus("Falta la clave pública VAPID para activar Web Push.");
        return;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const response = await fetch("/api/admin/push-subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      if (!response.ok) {
        throw new Error("SAVE_SUBSCRIPTION_FAILED");
      }

      setPushPermission("granted");
      setPushStatus("✓ Notificaciones de pedidos activadas");
    } catch {
      setPushPermission(
        Notification.permission === "granted" ? "granted" : "default",
      );
      setPushStatus(
        "No se pudo activar la suscripción de notificaciones. Inténtalo de nuevo.",
      );
    } finally {
      setIsRegisteringPush(false);
    }
  }

  function dismissNotification(notificationId: string) {
    setNotifications((current) =>
      current.filter((notification) => notification.id !== notificationId),
    );
  }

  function handleNotificationClick(notification: AdminOrderNotification) {
    dismissNotification(notification.id);
    navigateToSection("orders");
    setHighlightedOrderId(notification.id);
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand-mark" href="/">
          <span className="brand-mark__dot" aria-hidden="true" />
          <span>
            Snack <b>Delicias</b> MyA
          </span>
        </Link>
        <nav aria-label={copy.admin.dashboard}>
          {(
            [
              ["products", copy.admin.products],
              ["categories", copy.admin.categories],
              ["sauces", "Salsas"],
              ["orders", copy.admin.orders],
              ["sales", copy.admin.sales],
              ["whatsapp", "WhatsApp"],
              ["homepage-images", "Fotos del inicio"],
              ["information", "Información"],
            ] as const
          ).map(([id, label]) => (
            <button
              className={
                section === id
                  ? "admin-nav-button admin-nav-button--active"
                  : "admin-nav-button"
              }
              key={id}
              onClick={() => navigateToSection(id)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>
        <form action={signOutAdmin}>
          <button className="admin-logout" type="submit">
            {copy.admin.logout}
          </button>
        </form>
      </aside>
      <section className="admin-content">
        <header className="admin-header">
          <div>
            <p className="eyebrow">{copy.admin.dashboard}</p>
            <h1>
              {section === "products"
                ? copy.admin.products
                : section === "categories"
                  ? copy.admin.categories
                  : section === "sauces"
                    ? "Salsas"
                    : section === "orders"
                      ? copy.admin.orders
                      : section === "sales"
                        ? copy.admin.sales
                        : section === "whatsapp"
                          ? "WhatsApp"
                          : "Fotos del inicio"}
            </h1>
          </div>
          <div className="admin-user">
            <strong>{String(admin.display_name || admin.email)}</strong>
            <span>{String(admin.role)}</span>
          </div>
        </header>
        <div className="admin-push-toggle">
          {pushPermission !== "granted" ? (
            <button
              className="button-primary"
              disabled={isRegisteringPush}
              onClick={enableOrderNotifications}
              type="button"
            >
              {isRegisteringPush
                ? "Activando..."
                : "Activar notificaciones de pedidos"}
            </button>
          ) : null}
          {pushStatus ? (
            <p className="admin-push-toggle__message">{pushStatus}</p>
          ) : null}
        </div>
        {error || actionError ? (
          <p className="admin-error" role="alert">
            {actionError || error}
          </p>
        ) : null}
        {successMessage ? (
          <p className="admin-success" role="status">
            {successMessage}
          </p>
        ) : null}
        {notifications.length ? (
          <div className="admin-notification-stack" aria-live="polite">
            {notifications.map((notification) => (
              <button
                className={`admin-notification admin-notification--${notification.paymentStatus === "paid" ? "paid" : "pending"}`}
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                type="button"
              >
                <div className="admin-notification__header">
                  <span aria-hidden="true">🛎</span>
                  <strong>Nuevo pedido online</strong>
                  <span
                    className="admin-notification__close"
                    onClick={(event) => {
                      event.stopPropagation();
                      dismissNotification(notification.id);
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label="Cerrar notificación"
                  >
                    ×
                  </span>
                </div>
                <p>{notification.orderReference}</p>
                <div className="admin-notification__meta">
                  <span>
                    {notification.paymentStatus === "paid"
                      ? "Pagado"
                      : "Pendiente de pago"}
                  </span>
                  <span>{notification.customerName}</span>
                  <span>{formatAdminAmount(notification.totalCents)}</span>
                </div>
              </button>
            ))}
          </div>
        ) : null}
        {section === "products" ? (
          <ProductManager
            products={products}
            categories={categories}
            sauces={sauces}
            productSizes={productSizes}
            productSauces={productSauces}
            editingId={productId}
            setEditingId={setProductId}
            copy={copy.admin}
            pending={isPending}
            onSave={runAction}
          />
        ) : null}
        {section === "categories" ? (
          <CategoryManager
            categories={categories}
            editingId={categoryId}
            setEditingId={setCategoryId}
            copy={copy.admin}
            pending={isPending}
            onSave={runAction}
          />
        ) : null}
        {section === "sauces" ? (
          <SauceManager
            sauces={sauces}
            editingId={categoryId}
            setEditingId={setCategoryId}
            copy={copy.admin}
            pending={isPending}
            onSave={runAction}
          />
        ) : null}
        {section === "orders" ? (
          <OrdersSection
            orders={orders}
            orderItems={orderItems}
            products={products}
            onRequestStatusChange={(order) => setOrderAction(order)}
            onRequestBulkDelete={() => setBulkDeleteTarget("orders")}
            highlightedOrderId={highlightedOrderId}
            copy={copy.admin}
          />
        ) : null}
        {section === "sales" ? (
          <SalesSection
            payments={payments}
            orders={orders}
            onRequestBulkDelete={() => setBulkDeleteTarget("sales")}
            copy={copy.admin}
          />
        ) : null}
        {section === "whatsapp" ? (
          <WhatsAppSection
            analytics={whatsappAnalytics}
            recent={whatsappRecent}
            products={products}
            onClear={() => setIsClearDialogOpen(true)}
          />
        ) : null}
        {section === "homepage-images" ? (
          <HomepageImagesSection
            images={homepageImages}
            pending={isPending}
            onSave={runAction}
          />
        ) : null}
        {section === "information" ? (
          <InformationSection
            settings={businessSettings}
            pending={isPending}
            onSave={runAction}
            copy={copy.admin}
          />
        ) : null}
        {orderAction ? (
          <div
            className="admin-modal-backdrop"
            onClick={() => {
              if (!isPending) setOrderAction(null);
            }}
            role="presentation"
          >
            <section
              aria-labelledby="order-action-title"
              aria-modal="true"
              className="admin-modal"
              onClick={(event) => event.stopPropagation()}
              role="dialog"
            >
              <h2 id="order-action-title">
                {orderAction.status === "confirmed"
                  ? "¿Confirmar este pedido?"
                  : "¿Cancelar este pedido?"}
              </h2>
              <p>
                Pedido: <strong>{orderAction.reference}</strong>
              </p>
              <p>
                Esta acción marcará el pedido como{" "}
                {orderAction.status === "confirmed"
                  ? "confirmado"
                  : "cancelado"}
                .
              </p>
              <div className="admin-modal-actions">
                <button
                  className="button-secondary"
                  disabled={isPending}
                  onClick={() => setOrderAction(null)}
                  type="button"
                >
                  {orderAction.status === "confirmed" ? "Cancelar" : "Volver"}
                </button>
                <button
                  className={
                    orderAction.status === "confirmed"
                      ? "button-primary"
                      : "button-danger"
                  }
                  disabled={isPending}
                  onClick={confirmOrderAction}
                  type="button"
                >
                  {isPending
                    ? "Guardando..."
                    : orderAction.status === "confirmed"
                      ? "Confirmar pedido"
                      : "Cancelar pedido"}
                </button>
              </div>
            </section>
          </div>
        ) : null}
        {bulkDeleteTarget ? (
          <div
            className="admin-modal-backdrop"
            onClick={() => {
              if (!isPending) setBulkDeleteTarget(null);
            }}
            role="presentation"
          >
            <section
              aria-labelledby="bulk-delete-title"
              aria-modal="true"
              className="admin-modal"
              onClick={(event) => event.stopPropagation()}
              role="dialog"
            >
              <h2 id="bulk-delete-title">
                {bulkDeleteTarget === "orders"
                  ? "¿Eliminar todos los pedidos?"
                  : "¿Eliminar todas las ventas?"}
              </h2>
              <p>
                {bulkDeleteTarget === "orders"
                  ? "Esta acción eliminará permanentemente todos los pedidos y no se puede deshacer."
                  : "Esta acción eliminará permanentemente todas las ventas y no se puede deshacer."}
              </p>
              <div className="admin-modal-actions">
                <button
                  className="button-secondary"
                  disabled={isPending}
                  onClick={() => setBulkDeleteTarget(null)}
                  type="button"
                >
                  Cancelar
                </button>
                <button
                  className="button-danger"
                  disabled={isPending}
                  onClick={confirmBulkDeleteTarget}
                  type="button"
                >
                  {isPending
                    ? "Eliminando..."
                    : bulkDeleteTarget === "orders"
                      ? "Eliminar todo"
                      : "Eliminar todo"}
                </button>
              </div>
            </section>
          </div>
        ) : null}
        {isClearDialogOpen ? (
          <div className="admin-modal-backdrop" role="presentation">
            <section
              aria-labelledby="clear-whatsapp-title"
              aria-modal="true"
              className="admin-modal"
              role="dialog"
            >
              <h2 id="clear-whatsapp-title">
                ¿Eliminar historial de WhatsApp?
              </h2>
              <p>
                Esta acción eliminará permanentemente todos los clicks
                registrados de WhatsApp. Los productos, pedidos y pagos no se
                verán afectados.
              </p>
              <div className="admin-modal-actions">
                <button
                  className="button-secondary"
                  disabled={isClearingAnalytics}
                  onClick={() => setIsClearDialogOpen(false)}
                  type="button"
                >
                  Cancelar
                </button>
                <button
                  className="button-danger"
                  disabled={isClearingAnalytics}
                  onClick={clearAnalytics}
                  type="button"
                >
                  {isClearingAnalytics ? "Eliminando..." : "Eliminar historial"}
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </section>
    </main>
  );
}

function urlBase64ToUint8Array(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const normalized =
    padded.length % 4 === 0
      ? padded
      : `${padded}${"=".repeat(4 - (padded.length % 4))}`;
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function formatAdminDate(value: unknown) {
  if (typeof value !== "string") return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
}

function formatAdminAmount(value: unknown) {
  const cents = Number(value);
  return Number.isFinite(cents) ? `${(cents / 100).toFixed(2)} €` : "";
}

function statusLabel(value: unknown) {
  if (value === "paid") return "Pagado";
  if (value === "failed") return "Fallido";
  if (value === "cancelled") return "Cancelado";
  if (value === "pending") return "Pendiente";
  return String(value ?? "");
}

function statusTone(value: unknown) {
  if (value === "paid") return "success";
  if (value === "failed" || value === "cancelled") return "error";
  return "warning";
}

function orderCardTone(status: unknown) {
  if (status === "confirmed") return " admin-data-row--confirmed";
  if (status === "cancelled") return " admin-data-row--cancelled";
  return "";
}

function OrderStatusAction({
  order,
  onRequest,
}: {
  order: AdminRow;
  onRequest: (action: {
    id: string;
    reference: string;
    status: "confirmed" | "cancelled";
  }) => void;
}) {
  const isPending = order.status === "pending";
  const action =
    isPending && order.payment_status === "paid"
      ? { label: "Confirmar pedido", nextStatus: "confirmed" }
      : isPending && order.payment_status !== "paid"
        ? { label: "Cancelar pedido", nextStatus: "cancelled" }
        : null;
  if (!action) return null;
  return (
    <button
      className="button-secondary admin-order-status-action"
      onClick={() =>
        onRequest({
          id: String(order.id),
          reference: String(order.order_reference),
          status: action.nextStatus as "confirmed" | "cancelled",
        })
      }
      type="button"
    >
      {action.label}
    </button>
  );
}

function OrdersSection({
  orders,
  orderItems,
  products,
  onRequestStatusChange,
  onRequestBulkDelete,
  highlightedOrderId,
  copy,
}: {
  orders: AdminRow[];
  orderItems: AdminRow[];
  products: AdminRow[];
  onRequestStatusChange: (action: {
    id: string;
    reference: string;
    status: "confirmed" | "cancelled";
  }) => void;
  onRequestBulkDelete: () => void;
  highlightedOrderId: string | null;
  copy: ManagerCopy;
}) {
  const imageByProductName = new Map(
    products.map((product) => [
      String(product.name_es),
      typeof product.image_url === "string" ? product.image_url : null,
    ]),
  );
  if (!orders.length)
    return (
      <div className="admin-manager">
        <div className="admin-section-heading">
          <div>
            <h2>{copy.orders}</h2>
            <p>{copy.emptyOrders ?? "No hay pedidos registrados."}</p>
          </div>
          <button
            className="button-danger admin-section-delete-button"
            disabled={orders.length === 0}
            onClick={onRequestBulkDelete}
            type="button"
          >
            🗑 Eliminar todo
          </button>
        </div>
        <div className="admin-placeholder">
          <p>{copy.emptyOrders ?? "No hay pedidos registrados."}</p>
        </div>
      </div>
    );
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>{copy.orders}</h2>
          <p>{orders.length} pedidos</p>
        </div>
        <button
          className="button-danger admin-section-delete-button"
          onClick={onRequestBulkDelete}
          type="button"
        >
          🗑 Eliminar todo
        </button>
      </div>
      <div className="admin-data-list">
        {orders.map((order) => (
          <article
            className={`admin-data-row${orderCardTone(order.status)}${highlightedOrderId === String(order.id) ? " admin-data-row--highlighted" : ""}`}
            key={String(order.id)}
          >
            <div>
              <strong>{String(order.order_reference)}</strong>
              <span>
                {String(order.customer_name)} · {String(order.customer_phone)}
              </span>
              <span>{formatAdminDate(order.created_at)}</span>
              <div className="admin-statuses">
                <span className="admin-status">
                  <span>Pedido:</span>
                  <strong
                    className={`admin-status__badge admin-status__badge--${statusTone(order.status)}`}
                  >
                    {statusLabel(order.status)}
                  </strong>
                </span>
                <span className="admin-status">
                  <span>Pago:</span>
                  <strong
                    className={`admin-status__badge admin-status__badge--${statusTone(order.payment_status)}`}
                  >
                    {statusLabel(order.payment_status)}
                  </strong>
                </span>
              </div>
              <OrderStatusAction
                onRequest={onRequestStatusChange}
                order={order}
              />
              {order.customer_email ? (
                <span>{String(order.customer_email)}</span>
              ) : null}
              {order.notes ? <span>{String(order.notes)}</span> : null}
              <div className="admin-data-row__items">
                {orderItems
                  .filter((item) => item.order_id === order.id)
                  .map((item) => (
                    <div className="admin-order-item" key={String(item.id)}>
                      <ImagePlaceholder
                        className="admin-order-item__image"
                        imageUrl={imageByProductName.get(
                          String(item.product_name_es),
                        )}
                        label={String(item.product_name_es)}
                        tone="saffron"
                      />
                      <div className="admin-order-item__details">
                        <div className="admin-order-item__headline">
                          <strong>{String(item.product_name_es)}</strong>
                          <span>×{String(item.quantity)}</span>
                          <strong>
                            {formatAdminAmount(item.subtotal_cents)}
                          </strong>
                        </div>
                        <div className="admin-order-item__meta">
                          {item.size ? (
                            <span>
                              <b>Tamaño:</b> {String(item.size)}
                            </span>
                          ) : null}
                          {item.sauce_name_es ? (
                            <span>
                              <b>Salsa:</b> {String(item.sauce_name_es)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
            <strong>{formatAdminAmount(order.total_cents)}</strong>
          </article>
        ))}
      </div>
    </div>
  );
}

function SalesSection({
  payments,
  orders,
  onRequestBulkDelete,
  copy,
}: {
  payments: AdminRow[];
  orders: AdminRow[];
  onRequestBulkDelete: () => void;
  copy: ManagerCopy;
}) {
  const orderById = new Map(orders.map((order) => [String(order.id), order]));
  const paidCents = payments
    .filter((payment) => payment.status === "paid")
    .reduce((total, payment) => total + Number(payment.amount_cents || 0), 0);
  if (!payments.length)
    return (
      <div className="admin-manager">
        <div className="admin-section-heading">
          <div>
            <h2>{copy.sales}</h2>
            <p>{copy.emptySales ?? "No hay ventas registradas."}</p>
          </div>
          <button
            className="button-danger admin-section-delete-button"
            disabled={payments.length === 0}
            onClick={onRequestBulkDelete}
            type="button"
          >
            🗑 Eliminar todo
          </button>
        </div>
        <div className="admin-placeholder">
          <p>{copy.emptySales ?? "No hay ventas registradas."}</p>
        </div>
      </div>
    );
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>{copy.sales}</h2>
          <p>
            {payments.length} ventas · {formatAdminAmount(paidCents)} cobrados
          </p>
        </div>
        <button
          className="button-danger admin-section-delete-button"
          onClick={onRequestBulkDelete}
          type="button"
        >
          🗑 Eliminar todo
        </button>
      </div>
      <div className="admin-data-list">
        {payments.map((payment) => {
          const order = orderById.get(String(payment.order_id));
          return (
            <article className="admin-data-row" key={String(payment.id)}>
              <div>
                <strong>
                  {String(order?.order_reference ?? payment.order_id)}
                </strong>
                <span>{order ? String(order.customer_name) : ""}</span>
                <span>
                  {formatAdminDate(payment.created_at)} ·{" "}
                  {String(payment.provider)}
                </span>
                <span className="admin-status">
                  <span>Pago:</span>
                  <strong
                    className={`admin-status__badge admin-status__badge--${statusTone(payment.status)}`}
                  >
                    {statusLabel(payment.status)}
                  </strong>
                </span>
              </div>
              <strong>{formatAdminAmount(payment.amount_cents)}</strong>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function WhatsAppSection({
  analytics,
  recent,
  products,
  onClear,
}: {
  analytics: WhatsAppAnalyticsRow[];
  recent: WhatsAppRecentRow[];
  products: AdminRow[];
  onClear: () => void;
}) {
  const [liveRecent, setLiveRecent] = useState(recent);

  useEffect(() => {
    const syncTimer = window.setTimeout(() => setLiveRecent((current) => {
      if (process.env.NODE_ENV === "development") {
        console.info("[WhatsApp debug] liveRecent state update", {
          previousLength: current.length,
          newLength: recent.length,
          newestRow: recent[0] ? { id: recent[0].id, productId: recent[0].productId, clickedAt: recent[0].clickedAt } : null,
        });
      }
      return recent;
    }), 0);
    return () => window.clearTimeout(syncTimer);
  }, [recent]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let active = true;
    const productNames = new Map(
      products.map((product) => [String(product.id), String(product.name_es)]),
    );

    const sortRecent = (rows: WhatsAppRecentRow[]) => rows
      .sort((left, right) => {
        const timestampDifference = Date.parse(right.clickedAt) - Date.parse(left.clickedAt);
        return timestampDifference || right.id.localeCompare(left.id);
      })
      .slice(0, 5);

    const refreshRecent = async () => {
      if (process.env.NODE_ENV === "development") console.info("[WhatsApp debug] polling executed");
      const { data, error } = await supabase
        .from("product_whatsapp_clicks")
        .select("id, product_id, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(5);
      if (process.env.NODE_ENV === "development") {
        console.info("[WhatsApp debug] polling result", {
          succeeded: !error,
          error: error ? { code: error.code, message: error.message } : null,
          rowCount: data?.length ?? 0,
          newestRow: data?.[0] ? { id: data[0].id, product_id: data[0].product_id, created_at: data[0].created_at } : null,
        });
      }
      if (!active || error || !data) return;
      const nextRecent = sortRecent(data.map((click: { id: string; product_id: string; created_at: string }) => ({
        id: String(click.id),
        productId: String(click.product_id),
        productName: productNames.get(String(click.product_id)) ?? "Producto eliminado",
        clickedAt: String(click.created_at),
      })));
      setLiveRecent((current) => {
        if (process.env.NODE_ENV === "development") console.info("[WhatsApp debug] liveRecent state update", { previousLength: current.length, newLength: nextRecent.length, newestRow: nextRecent[0] ? { id: nextRecent[0].id, productId: nextRecent[0].productId, clickedAt: nextRecent[0].clickedAt } : null });
        return nextRecent;
      });
    };

    const channel = supabase
      .channel("admin-whatsapp-click-activity")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "product_whatsapp_clicks" }, (payload: RealtimePostgresInsertPayload<Record<string, unknown>>) => {
        const click = payload.new;
        const id = String(click.id ?? "");
        const productId = String(click.product_id ?? "");
        const clickedAt = String(click.created_at ?? "");
        if (process.env.NODE_ENV === "development") console.info("[WhatsApp debug] realtime INSERT event", { id, productId, clickedAt });
        if (!id || !productId || !clickedAt) return;
        setLiveRecent((current) => {
          const nextRecent = sortRecent([
          { id, productId, productName: productNames.get(productId) ?? "Producto eliminado", clickedAt },
          ...current.filter((item) => item.id !== id),
          ]);
          if (process.env.NODE_ENV === "development") console.info("[WhatsApp debug] liveRecent state update", { previousLength: current.length, newLength: nextRecent.length, newestRow: nextRecent[0] ? { id: nextRecent[0].id, productId: nextRecent[0].productId, clickedAt: nextRecent[0].clickedAt } : null });
          return nextRecent;
        });
      })
      .subscribe((status: string, error?: Error) => {
        if (process.env.NODE_ENV !== "development") return;
        if (status === "SUBSCRIBED") console.info("[WhatsApp debug] realtime subscription status", { status });
        else console.warn("[WhatsApp debug] realtime subscription status", { status, error: error?.message ?? null });
      });

    const refreshTimer = window.setInterval(() => void refreshRecent(), 5000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [products, recent]);

  const totalClicks = analytics.reduce(
    (total, product) => total + product.clickCount,
    0,
  );
  const mostClicked = analytics[0];
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>WhatsApp</h2>
          <p>
            {totalClicks} clicks · {analytics.length} productos
            {mostClicked ? ` · Más solicitado: ${mostClicked.productName}` : ""}
          </p>
        </div>
        <button
          className="button-danger"
          disabled={totalClicks === 0}
          onClick={onClear}
          type="button"
        >
          Eliminar historial
        </button>
      </div>
      {analytics.length ? (
        <div className="admin-data-list">
          {analytics.map((product) => (
            <article className="admin-data-row" key={product.productId}>
              <div>
                <strong>{product.productName}</strong>
                <span>
                  {product.clickCount}{" "}
                  {product.clickCount === 1 ? "click" : "clicks"}
                </span>
                <span>
                  Último click: {formatAdminDate(product.lastClickedAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-placeholder">
          <p>No hay clicks de WhatsApp registrados.</p>
        </div>
      )}
      {liveRecent.length ? (
        <div className="admin-data-list admin-data-list--recent">
          <h3>Clicks recientes</h3>
          {liveRecent.map((click, index) => (
            <article
              className="admin-data-row"
              key={click.id || `${click.productId}-${click.clickedAt}-${index}`}
            >
              <div>
                <strong>{click.productName}</strong>
                <span>{formatAdminDate(click.clickedAt)}</span>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function HomepageImagesSection({
  images,
  pending,
  onSave,
}: {
  images: AdminRow[];
  pending: boolean;
  onSave: ActionRunner;
}) {
  const imagesBySlot = new Map(
    images.map((image) => [Number(image.slot), image]),
  );
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>Fotos del inicio</h2>
          <p>Gestiona las tres imágenes principales de la página.</p>
        </div>
      </div>
      <div className="homepage-image-list">
        {[1, 2, 3].map((slot) => (
          <HomepageImageSlot
            key={slot}
            image={imagesBySlot.get(slot)}
            slot={slot}
            pending={pending}
            onSave={onSave}
          />
        ))}
      </div>
    </div>
  );
}

const informationDays = [
  ["monday", "Lunes"],
  ["tuesday", "Martes"],
  ["wednesday", "Miércoles"],
  ["thursday", "Jueves"],
  ["friday", "Viernes"],
  ["saturday", "Sábado"],
  ["sunday", "Domingo"],
] as const;

function InformationSection({
  settings,
  pending,
  onSave,
}: {
  settings: Record<string, unknown>;
  pending: boolean;
  onSave: ActionRunner;
  copy: ManagerCopy;
}) {
  const hours = Array.isArray(settings.opening_hours)
    ? (settings.opening_hours as Array<Record<string, unknown>>)
    : [];
  const hoursByDay = new Map(hours.map((entry) => [String(entry.day), entry]));
  const mapQuery =
    settings.latitude && settings.longitude
      ? `${settings.latitude},${settings.longitude}`
      : String(settings.address ?? "");
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>Información</h2>
          <p>Gestiona los datos públicos del negocio.</p>
        </div>
      </div>
      <form
        className="admin-editor admin-form business-settings-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(saveBusinessSettings, new FormData(event.currentTarget));
        }}
      >
        <label>
          Dirección
          <input defaultValue={String(settings.address ?? "")} name="address" />
        </label>
        <div className="business-settings-coordinates">
          <label>
            Latitud
            <input
              defaultValue={String(settings.latitude ?? "")}
              max="90"
              min="-90"
              name="latitude"
              step="any"
              type="number"
            />
          </label>
          <label>
            Longitud
            <input
              defaultValue={String(settings.longitude ?? "")}
              max="180"
              min="-180"
              name="longitude"
              step="any"
              type="number"
            />
          </label>
        </div>
        {mapQuery ? (
          <a
            className="text-link"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
            rel="noreferrer"
            target="_blank"
          >
            Abrir en Google Maps ↗
          </a>
        ) : null}
        <label>
          Teléfono
          <input
            defaultValue={String(settings.phone ?? "")}
            name="phone"
            type="tel"
          />
        </label>
        <fieldset className="admin-option-field business-hours-field">
          <legend>Horarios</legend>
          {informationDays.map(([day, label]) => {
            const entry = hoursByDay.get(day) ?? {};
            return (
              <div className="business-hours-row" key={day}>
                <label className="admin-checkbox">
                  <input
                    defaultChecked={entry.enabled === true}
                    name={`hours_${day}_enabled`}
                    type="checkbox"
                  />
                  {label}
                </label>
                <input
                  aria-label={`${label} apertura`}
                  defaultValue={String(entry.open ?? "")}
                  name={`hours_${day}_open`}
                  type="time"
                />
                <span>-</span>
                <input
                  aria-label={`${label} cierre`}
                  defaultValue={String(entry.close ?? "")}
                  name={`hours_${day}_close`}
                  type="time"
                />
                <input
                  aria-label={`${label} segunda apertura`}
                  defaultValue={String(entry.splitOpen ?? "")}
                  name={`hours_${day}_split_open`}
                  type="time"
                />
                <span>-</span>
                <input
                  aria-label={`${label} segunda cierre`}
                  defaultValue={String(entry.splitClose ?? "")}
                  name={`hours_${day}_split_close`}
                  type="time"
                />
              </div>
            );
          })}
        </fieldset>
        <label>
          Instagram
          <input
            defaultValue={String(settings.social_instagram ?? "")}
            name="social_instagram"
            placeholder="https://instagram.com/..."
            type="url"
          />
        </label>
        <label>
          Facebook
          <input
            defaultValue={String(settings.social_facebook ?? "")}
            name="social_facebook"
            placeholder="https://facebook.com/..."
            type="url"
          />
        </label>
        <label>
          TikTok
          <input
            defaultValue={String(settings.social_tiktok ?? "")}
            name="social_tiktok"
            placeholder="https://tiktok.com/@..."
            type="url"
          />
        </label>
        <label>
          WhatsApp
          <input
            defaultValue={String(settings.social_whatsapp ?? "")}
            name="social_whatsapp"
            placeholder="Número o enlace"
          />
        </label>
        <div className="admin-editor-actions">
          <button className="button-primary" disabled={pending} type="submit">
            {pending ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
    </div>
  );
}

function HomepageImageSlot({
  image,
  slot,
  pending,
  onSave,
}: {
  image?: AdminRow;
  slot: number;
  pending: boolean;
  onSave: ActionRunner;
}) {
  return (
    <article className="homepage-image-slot">
      <div className="homepage-image-slot__preview">
        {image?.image_url ? (
          <img alt={`Imagen de inicio ${slot}`} src={String(image.image_url)} />
        ) : (
          <ImagePlaceholder label="Sin imagen" tone="terracotta" />
        )}
      </div>
      <div className="homepage-image-slot__content">
        <strong>Imagen {slot}</strong>
        {image?.image_url ? (
          <div className="admin-row-actions">
            <label className="button-primary">
              {pending ? "Subiendo..." : "Editar"}
              <input
                accept="image/jpeg,image/png,image/webp"
                disabled={pending}
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const data = new FormData();
                  data.set("slot", String(slot));
                  data.set("image_file", file);
                  onSave(saveHomepageImage, data);
                }}
                type="file"
              />
            </label>
            <button
              disabled={pending}
              onClick={() => {
                if (window.confirm("¿Eliminar esta imagen?")) {
                  const data = new FormData();
                  data.set("slot", String(slot));
                  onSave(deleteHomepageImage, data);
                }
              }}
              type="button"
            >
              Eliminar
            </button>
          </div>
        ) : (
          <label className="button-primary">
            {pending ? "Subiendo..." : "Añadir foto"}
            <input
              accept="image/jpeg,image/png,image/webp"
              disabled={pending}
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const data = new FormData();
                data.set("slot", String(slot));
                data.set("image_file", file);
                onSave(saveHomepageImage, data);
              }}
              type="file"
            />
          </label>
        )}
      </div>
    </article>
  );
}

type ManagerCopy = Record<string, string>;
type ActionRunner = (
  action: (formData: FormData) => Promise<void>,
  formData: FormData,
) => void;

function ProductManager({
  products,
  categories,
  sauces,
  productSizes,
  productSauces,
  editingId,
  setEditingId,
  copy,
  pending,
  onSave,
}: {
  products: AdminRow[];
  categories: AdminRow[];
  sauces: AdminRow[];
  productSizes: AdminRow[];
  productSauces: AdminRow[];
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
}) {
  const editing = products.find((product) => product.id === editingId);
  const categoryNames = new Map(
    categories.map((category) => [String(category.id), String(category.name_es)]),
  );
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>{copy.products}</h2>
          <p>
            {products.length
              ? `${products.length} ${copy.products.toLowerCase()}`
              : copy.emptyProducts}
          </p>
        </div>
        <button
          className="button-primary"
          onClick={() => setEditingId("")}
          type="button"
        >
          {copy.addProduct}
        </button>
      </div>
      {editingId !== null ? (
        <ProductEditorModal
          product={editing}
          categories={categories}
          sauces={sauces}
          productSizes={productSizes}
          productSauces={productSauces}
          copy={copy}
          pending={pending}
          onSave={onSave}
          onClose={() => setEditingId(null)}
        />
      ) : null}
      {products.length ? (
        <div className="admin-product-grid">
          {products.map((product) => {
            const sizes = productSizes
              .filter((row) => row.product_id === product.id)
              .map((row) => String(row.size));
            const imageUrl = typeof product.image_url === "string" ? product.image_url : "";
            return (
              <article className="admin-product-card" key={String(product.id)}>
                <div className="admin-product-card__image">
                  {imageUrl ? (
                    <Image
                      alt={String(product.name_es)}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 25vw"
                      src={imageUrl}
                    />
                  ) : (
                    <ImagePlaceholder label="Sin imagen" />
                  )}
                </div>
                <div className="admin-product-card__body">
                  <div className="admin-product-card__topline">
                    <span className={product.available ? "admin-status-pill admin-status-pill--available" : "admin-status-pill"}>
                      {product.available ? copy.available : "No disponible"}
                    </span>
                    {product.featured ? <span className="admin-product-card__featured">Destacado</span> : null}
                  </div>
                  <h3>{String(product.name_es)}</h3>
                  <p className="admin-product-card__category">
                    {categoryNames.get(String(product.category_id)) ?? "Sin categoría"}
                  </p>
                  <div className="admin-product-card__meta">
                    <strong>{product.price_cents == null ? "-" : `${(Number(product.price_cents) / 100).toFixed(2)} €`}</strong>
                    <span>{sizes.length ? `Tamaños: ${sizes.join(" · ")}` : "Sin tamaños"}</span>
                  </div>
                  <div className="admin-row-actions admin-product-card__actions">
                    <button className="button-primary" onClick={() => setEditingId(String(product.id))} type="button">
                      {copy.editProduct}
                    </button>
                    <form action={async (formData) => onSave(deleteProduct, formData)}>
                      <input name="id" type="hidden" value={String(product.id)} />
                      <button
                        aria-label={`${copy.delete} ${String(product.name_es)}`}
                        onClick={(event) => {
                          if (!window.confirm(copy.confirmDelete)) event.preventDefault();
                        }}
                        type="submit"
                      >
                        {copy.delete}
                      </button>
                    </form>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="admin-product-empty">
          <div className="admin-product-empty__icon" aria-hidden="true">+</div>
          <h3>{copy.emptyProducts}</h3>
          <p>Aún no hay productos en tu menú. Crea el primero para empezar.</p>
          <button className="button-primary" onClick={() => setEditingId("")} type="button">
            {copy.addProduct}
          </button>
        </div>
      )}
    </div>
  );
}

function ProductEditorModal({
  product,
  categories,
  sauces,
  productSizes,
  productSauces,
  copy,
  pending,
  onSave,
  onClose,
}: {
  product?: AdminRow;
  categories: AdminRow[];
  sauces: AdminRow[];
  productSizes: AdminRow[];
  productSauces: AdminRow[];
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
  onClose: () => void;
}) {
  const modalRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    modalRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  return (
    <div
      className="admin-modal-backdrop admin-product-modal-backdrop"
      onClick={() => {
        if (!pending) onClose();
      }}
      role="presentation"
    >
      <section
        aria-labelledby="product-editor-title"
        aria-modal="true"
        className="admin-modal admin-product-modal"
        onClick={(event) => event.stopPropagation()}
        ref={modalRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="admin-product-modal__header">
          <h2 id="product-editor-title">
            {product ? copy.editProduct : copy.addProduct}
          </h2>
          <button
            aria-label="Cerrar editor de producto"
            className="admin-product-modal__close"
            disabled={pending}
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>
        <ProductForm
          product={product}
          categories={categories}
          sauces={sauces}
          productSizes={productSizes}
          productSauces={productSauces}
          copy={copy}
          pending={pending}
          onSave={onSave}
          onCancel={onClose}
        />
      </section>
    </div>
  );
}

function ProductForm({
  product,
  categories,
  sauces = [],
  productSizes = [],
  productSauces = [],
  copy,
  pending,
  onSave,
  onCancel,
}: {
  product?: AdminRow;
  categories: AdminRow[];
  sauces?: AdminRow[];
  productSizes?: AdminRow[];
  productSauces?: AdminRow[];
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
  onCancel: () => void;
}) {
  const selectedProductSizes = new Set(
    productSizes
      .filter((row) => row.product_id === product?.id)
      .map((row) => String(row.size)),
  );
  const selectedProductSauces = new Set(
    productSauces
      .filter((row) => row.product_id === product?.id)
      .map((row) => String(row.sauce_id)),
  );
  const sizePriceBySize = new Map(
    productSizes
      .filter((row) => row.product_id === product?.id)
      .map((row) => [
        String(row.size),
        typeof row.price_cents === "number" ? Number(row.price_cents) : null,
      ]),
  );
  const sizeOptions = ["M", "L", "XL"] as const;
  const [enabledSizes, setEnabledSizes] = useState<
    Set<(typeof sizeOptions)[number]>
  >(
    () =>
      new Set(
        [...selectedProductSizes].filter(
          (size): size is (typeof sizeOptions)[number] =>
            sizeOptions.includes(size as (typeof sizeOptions)[number]),
        ),
      ),
  );
  const [preview, setPreview] = useState(String(product?.image_url ?? ""));
  const [fileError, setFileError] = useState("");
  return (
    <form
      className="admin-editor admin-form"
      encType="multipart/form-data"
      onSubmit={(event) => {
        event.preventDefault();
        if (!fileError) onSave(saveProduct, new FormData(event.currentTarget));
      }}
    >
      <input name="id" type="hidden" value={String(product?.id ?? "")} />
      <section className="admin-form-section admin-product-image-section">
        <div className="admin-form-section__heading">
          <div>
            <h3>Imagen del producto</h3>
            <p>Usa una imagen cuadrada para una presentación consistente.</p>
          </div>
          <label className="button-secondary admin-image-upload">
            {product?.image_url ? copy.imageReplace : copy.imageUpload}
            <input
              accept="image/jpeg,image/png,image/webp"
              name="image_file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                setFileError("");
                if (!file) return;
                if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                  setFileError(copy.imageTypeError);
                  return;
                }
                if (file.size > 5 * 1024 * 1024) {
                  setFileError(copy.imageSizeError);
                  return;
                }
                setPreview(URL.createObjectURL(file));
              }}
              type="file"
            />
          </label>
        </div>
        <div className="admin-product-image-editor">
          <div className="admin-product-image-editor__preview">
            {preview ? <img alt={String(product?.name_es ?? copy.imageUpload)} src={preview} /> : <ImagePlaceholder label="Sin imagen" />}
          </div>
          <div className="admin-product-image-editor__details">
            <strong>{preview ? "Vista previa lista" : "Añade una imagen"}</strong>
            <span>JPG, PNG o WebP · máximo 5 MB</span>
            {product?.image_url ? (
              <label className="admin-checkbox">
                <input name="remove_image" type="checkbox" />
                {copy.imageRemove}
              </label>
            ) : null}
            {fileError ? <span className="admin-form-field-error">{fileError}</span> : null}
          </div>
        </div>
      </section>
      <div className="admin-form-section">
        <div className="admin-form-section__heading">
          <div>
            <h3>Información básica</h3>
            <p>Define cómo aparece este producto en el menú.</p>
          </div>
        </div>
      <label>
        {copy.nameEs}
        <input
          defaultValue={String(product?.name_es ?? "")}
          name="name_es"
          required
        />
      </label>
      <label>
        {copy.nameAr}
        <input
          defaultValue={String(product?.name_ar ?? "")}
          name="name_ar"
          required
        />
      </label>
      <label>
        {copy.descriptionEs}
        <textarea
          defaultValue={String(product?.description_es ?? "")}
          name="description_es"
          required
        />
      </label>
      <label>
        {copy.descriptionAr}
        <textarea
          defaultValue={String(product?.description_ar ?? "")}
          name="description_ar"
          required
        />
      </label>
      <label>
        {copy.category}
        <select
          defaultValue={String(product?.category_id ?? categories[0]?.id ?? "")}
          name="category_id"
          required
        >
          {categories.map((category) => (
            <option key={String(category.id)} value={String(category.id)}>
              {String(category.name_es)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {copy.priceEuros}
        <input
          defaultValue={
            product?.price_cents == null
              ? ""
              : (Number(product.price_cents) / 100).toFixed(2)
          }
          min="0"
          name="price_euros"
          step="0.01"
          type="number"
        />
      </label>
      </div>
      <fieldset className="admin-option-field">
        <legend>Tiene tamaños</legend>
        {sizeOptions.map((size) => (
          <label className="admin-checkbox" key={size}>
            <input
              checked={enabledSizes.has(size)}
              name="sizes"
              onChange={(event) => {
                setEnabledSizes((current) => {
                  const next = new Set(current);
                  if (event.target.checked) next.add(size);
                  else next.delete(size);
                  return next;
                });
              }}
              type="checkbox"
              value={size}
            />
            {size}
          </label>
        ))}
        {sizeOptions.map((size) => (
          <label className="admin-size-price" key={`${size}-price`}>
            <span>Precio {size}</span>
            <input
              defaultValue={
                sizePriceBySize.get(size) == null
                  ? ""
                  : (Number(sizePriceBySize.get(size)) / 100).toFixed(2)
              }
              disabled={!enabledSizes.has(size)}
              min="0"
              name={`size_price_${size}`}
              step="0.01"
              type="number"
            />
          </label>
        ))}
      </fieldset>
      <fieldset className="admin-option-field admin-sauce-field">
        <legend>Tiene salsas</legend>
        {sauces.map((sauce) => (
          <label className="admin-checkbox" key={String(sauce.id)}>
            <input
              defaultChecked={selectedProductSauces.has(String(sauce.id))}
              name="sauce_ids"
              type="checkbox"
              value={String(sauce.id)}
            />
            {String(sauce.name_es)}
          </label>
        ))}
      </fieldset>
      <div className="admin-form-section admin-form-section--compact">
        <div className="admin-form-section__heading"><h3>Visibilidad y orden</h3></div>
        <div className="admin-form-toggle-row">
          <label>
            {copy.available}
            <input defaultChecked={product?.available !== false} name="available" type="checkbox" />
          </label>
          <label>
            {copy.featured}
            <input defaultChecked={product?.featured === true} name="featured" type="checkbox" />
          </label>
        </div>
        <label>
          {copy.sortOrder}
          <input defaultValue={String(product?.sort_order ?? 0)} min="0" name="sort_order" type="number" />
        </label>
      </div>
      <div className="admin-editor-actions">
        <button className="button-primary" disabled={pending} type="submit">
          {copy.save}
        </button>
        <button className="button-secondary" onClick={onCancel} type="button">
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}

function ProductFormLegacy({
  product,
  categories,
  copy,
  pending,
  onSave,
  onCancel,
}: {
  product?: AdminRow;
  categories: AdminRow[];
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
  onCancel: () => void;
}) {
  const [preview, setPreview] = useState(String(product?.image_url ?? ""));
  const [fileError, setFileError] = useState("");

  return (
    <form
      className="admin-editor admin-form"
      encType="multipart/form-data"
      onSubmit={(event) => {
        event.preventDefault();
        if (!fileError) onSave(saveProduct, new FormData(event.currentTarget));
      }}
    >
      <input name="id" type="hidden" value={String(product?.id ?? "")} />
      <label>
        {copy.nameEs}
        <input
          defaultValue={String(product?.name_es ?? "")}
          name="name_es"
          required
        />
      </label>
      <label>
        {copy.nameAr}
        <input
          defaultValue={String(product?.name_ar ?? "")}
          name="name_ar"
          required
        />
      </label>
      <label>
        {copy.descriptionEs}
        <textarea
          defaultValue={String(product?.description_es ?? "")}
          name="description_es"
          required
        />
      </label>
      <label>
        {copy.descriptionAr}
        <textarea
          defaultValue={String(product?.description_ar ?? "")}
          name="description_ar"
          required
        />
      </label>
      <label>
        {copy.category}
        <select
          defaultValue={String(product?.category_id ?? categories[0]?.id ?? "")}
          name="category_id"
          required
        >
          {categories.map((category) => (
            <option key={String(category.id)} value={String(category.id)}>
              {String(category.name_es)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {copy.priceEuros}
        <input
          defaultValue={
            product?.price_cents == null
              ? ""
              : (Number(product.price_cents) / 100).toFixed(2)
          }
          min="0"
          name="price_euros"
          step="0.01"
          type="number"
        />
      </label>
      <label>
        {copy.imageUpload}
        <input
          accept="image/jpeg,image/png,image/webp"
          name="image_file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            setFileError("");
            if (!file) {
              setPreview(String(product?.image_url ?? ""));
              return;
            }
            if (
              !["image/jpeg", "image/png", "image/webp"].includes(file.type)
            ) {
              setFileError(copy.imageTypeError);
              setPreview("");
              return;
            }
            if (file.size > 5 * 1024 * 1024) {
              setFileError(copy.imageSizeError);
              setPreview("");
              return;
            }
            setPreview(URL.createObjectURL(file));
          }}
          type="file"
        />
      </label>
      {preview ? (
        <div className="admin-image-preview">
          <span>
            {product?.image_url && !fileError
              ? copy.currentImage
              : copy.imageUpload}
          </span>
          <Image
            alt={copy.imageUpload}
            height={192}
            src={preview}
            unoptimized
            width={256}
          />
        </div>
      ) : null}
      {fileError ? (
        <p className="admin-error" role="alert">
          {fileError}
        </p>
      ) : null}
      {product?.image_url ? (
        <label className="admin-checkbox">
          <input name="remove_image" type="checkbox" />
          {copy.imageRemove}
        </label>
      ) : null}
      <label>
        {copy.sortOrder}
        <input
          defaultValue={String(product?.sort_order ?? 0)}
          min="0"
          name="sort_order"
          type="number"
        />
      </label>
      <label className="admin-checkbox">
        <input
          defaultChecked={product?.available !== false}
          name="available"
          type="checkbox"
        />
        {copy.available}
      </label>
      <label className="admin-checkbox">
        <input
          defaultChecked={Boolean(product?.featured)}
          name="featured"
          type="checkbox"
        />
        {copy.featured}
      </label>
      <div className="admin-editor-actions">
        <button
          className="button-primary"
          disabled={pending || Boolean(fileError)}
          type="submit"
        >
          {copy.save}
        </button>
        <button className="button-secondary" onClick={onCancel} type="button">
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}

void ProductFormLegacy;

function SauceManager({
  sauces,
  editingId,
  setEditingId,
  copy,
  pending,
  onSave,
}: {
  sauces: AdminRow[];
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
}) {
  const editing = sauces.find((sauce) => sauce.id === editingId);
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>Salsas</h2>
          <p>{sauces.length} salsas gestionadas</p>
        </div>
        <button
          className="button-primary"
          onClick={() => setEditingId("")}
          type="button"
        >
          Añadir salsa
        </button>
      </div>
      {editingId !== null ? (
        <form
          className="admin-editor admin-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(saveSauce, new FormData(event.currentTarget));
          }}
        >
          <input name="id" type="hidden" value={String(editing?.id ?? "")} />
          <label>
            Nombre en español
            <input
              defaultValue={String(editing?.name_es ?? "")}
              name="name_es"
              required
            />
          </label>
          <label>
            Nombre en árabe
            <input
              defaultValue={String(editing?.name_ar ?? "")}
              name="name_ar"
              required
            />
          </label>
          <label>
            Disponible
            <input
              defaultChecked={editing?.available !== false}
              name="available"
              type="checkbox"
            />
          </label>
          <div className="admin-editor-actions">
            <button className="button-primary" disabled={pending} type="submit">
              {copy.save}
            </button>
            <button
              className="button-secondary"
              onClick={() => setEditingId(null)}
              type="button"
            >
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : null}
      <div className="admin-list">
        {sauces.map((sauce) => (
          <article className="admin-list-row" key={String(sauce.id)}>
            <div>
              <strong>{String(sauce.name_es)}</strong>
              <span>
                {String(sauce.name_ar)} ·{" "}
                {sauce.available ? "Disponible" : "Inactiva"}
              </span>
            </div>
            <div className="admin-row-actions">
              <button
                onClick={() => setEditingId(String(sauce.id))}
                type="button"
              >
                Editar
              </button>
              {sauce.available ? (
                <form
                  action={async (formData) => onSave(deleteSauce, formData)}
                >
                  <input name="id" type="hidden" value={String(sauce.id)} />
                  <button type="submit">Desactivar</button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function CategoryManager({
  categories,
  editingId,
  setEditingId,
  copy,
  pending,
  onSave,
}: {
  categories: AdminRow[];
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
}) {
  const editing = categories.find((category) => category.id === editingId);
  return (
    <div className="admin-manager">
      <div className="admin-section-heading">
        <div>
          <h2>{copy.categories}</h2>
          <p>
            {categories.length
              ? `${categories.length} ${copy.categories.toLowerCase()}`
              : copy.emptyCategories}
          </p>
        </div>
        <button
          className="button-primary"
          onClick={() => setEditingId("")}
          type="button"
        >
          {copy.addCategory}
        </button>
      </div>
      {editingId !== null ? (
        <CategoryForm
          category={editing}
          copy={copy}
          pending={pending}
          onSave={onSave}
          onCancel={() => setEditingId(null)}
        />
      ) : null}
      <div className="admin-list">
        {categories.map((category) => (
          <article className="admin-list-row" key={String(category.id)}>
            <div>
              <strong>{String(category.name_es)}</strong>
              <span>
                {String(category.name_ar)} · {copy.sortOrder}:{" "}
                {String(category.sort_order)}
              </span>
            </div>
            <div className="admin-row-actions">
              <button
                onClick={() => setEditingId(String(category.id))}
                type="button"
              >
                {copy.editCategory}
              </button>
              <form
                action={async (formData) => onSave(deleteCategory, formData)}
              >
                <input name="id" type="hidden" value={String(category.id)} />
                <button
                  onClick={(event) => {
                    if (!window.confirm(copy.confirmDelete))
                      event.preventDefault();
                  }}
                  type="submit"
                >
                  {copy.delete}
                </button>
              </form>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function CategoryForm({
  category,
  copy,
  pending,
  onSave,
  onCancel,
}: {
  category?: AdminRow;
  copy: ManagerCopy;
  pending: boolean;
  onSave: ActionRunner;
  onCancel: () => void;
}) {
  return (
    <form
      className="admin-editor admin-form"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const slugInput = form.querySelector<HTMLInputElement>('input[name="slug"]');
        const rawName = String(new FormData(form).get("name_es") ?? "");
        const generatedSlug =
          rawName
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 80) || "categoria";
        if (slugInput) {
          slugInput.value = String(category?.slug ?? generatedSlug);
          if (!category?.slug) {
            slugInput.value = generatedSlug;
          }
        }
        onSave(saveCategory, new FormData(form));
      }}
    >
      <input name="id" type="hidden" value={String(category?.id ?? "")} />
      <input
        name="slug"
        type="hidden"
        value={String(category?.slug ?? "")}
      />
      <label>
        {copy.nameEs}
        <input
          defaultValue={String(category?.name_es ?? "")}
          name="name_es"
          required
        />
      </label>
      <label>
        {copy.nameAr}
        <input
          defaultValue={String(category?.name_ar ?? "")}
          name="name_ar"
          required
        />
      </label>
      <label>
        {copy.descriptionEs}
        <textarea
          defaultValue={String(category?.description_es ?? "")}
          name="description_es"
          required
        />
      </label>
      <label>
        {copy.descriptionAr}
        <textarea
          defaultValue={String(category?.description_ar ?? "")}
          name="description_ar"
          required
        />
      </label>
      <label>
        {copy.sortOrder}
        <input
          defaultValue={String(category?.sort_order ?? 0)}
          min="0"
          name="sort_order"
          type="number"
        />
      </label>
      <div className="admin-editor-actions">
        <button className="button-primary" disabled={pending} type="submit">
          {copy.save}
        </button>
        <button className="button-secondary" onClick={onCancel} type="button">
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}
