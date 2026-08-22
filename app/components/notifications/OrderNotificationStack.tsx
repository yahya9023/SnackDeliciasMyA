"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type {
  RealtimePostgresInsertPayload,
  RealtimeChannel,
} from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";
import { getAdminUser } from "../../lib/supabase/client-auth";

type AdminOrderRealtime = {
  id?: string;
  order_reference?: string;
  customer_name?: string;
  total_cents?: number;
  payment_status?: string;
  source?: string;
};

type OrderNotification = {
  id: string;
  orderReference: string;
  customerName: string;
  totalCents: number;
  paymentStatus: "paid" | "pending";
  createdAt: number;
  read: boolean;
};

const DEBUG = process.env.NODE_ENV === "development";
const STORAGE_KEY = "snack-delicias-admin-order-notifications";
const MAX_NOTIFICATIONS = 10;

function retainNotifications(notifications: OrderNotification[]) {
  const uniqueNotifications = notifications.filter(
    (notification, index, items) =>
      items.findIndex((item) => item.id === notification.id) === index
  );
  const unreadNotifications = uniqueNotifications.filter((notification) => !notification.read);
  const readNotifications = uniqueNotifications
    .filter((notification) => notification.read)
    .slice(0, MAX_NOTIFICATIONS);

  return [...unreadNotifications, ...readNotifications].sort(
    (left, right) => right.createdAt - left.createdAt
  );
}

export function OrderNotificationStack() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<OrderNotification[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [notificationAnimationKey, setNotificationAnimationKey] = useState(0);

  const centerRef = useRef<HTMLDivElement | null>(null);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const notificationSoundRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    void getAdminUser().then((admin) => {
      if (!mounted) return;

      if (DEBUG) {
        console.log("[OrderNotification] admin:", admin);
      }

      if (admin) {
        try {
          const stored = JSON.parse(
            window.localStorage.getItem(STORAGE_KEY) ?? "[]"
          ) as OrderNotification[];
          const storedNotifications = retainNotifications(stored.filter(
            (notification) => notification && typeof notification.id === "string"
          ));
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(storedNotifications)
          );
          seenOrderIdsRef.current = new Set(
            storedNotifications.map((notification) => notification.id)
          );
          setNotifications(storedNotifications);
        } catch {
          seenOrderIdsRef.current = new Set();
        }
      }

      setIsAdmin(admin !== null);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      const audio = notificationSoundRef.current;
      audio?.pause();
      if (audio) audio.src = "";
      notificationSoundRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    const unlockAudio = () => {
      if (audioUnlockedRef.current) return;

      const audio = notificationSoundRef.current ?? new Audio("/sounds/new-order.wav");
      audio.preload = "auto";
      notificationSoundRef.current = audio;
      audio.load();
      audioUnlockedRef.current = true;

      if (DEBUG) console.log("[OrderNotification] audio initialized");
      if (DEBUG) console.log("[OrderNotification] audio unlocked");

      document.removeEventListener("pointerdown", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
      document.removeEventListener("touchstart", unlockAudio);
    };

    document.addEventListener("pointerdown", unlockAudio, { once: true });
    document.addEventListener("keydown", unlockAudio, { once: true });
    document.addEventListener("touchstart", unlockAudio, { once: true });

    return () => {
      document.removeEventListener("pointerdown", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
      document.removeEventListener("touchstart", unlockAudio);
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;

    const supabase = createSupabaseBrowserClient();

    const channel: RealtimeChannel = supabase
      .channel("home-new-order-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        (
          payload: RealtimePostgresInsertPayload<Record<string, unknown>>
        ) => {
          const order = payload.new as Partial<AdminOrderRealtime>;

          const orderId = String(order.id ?? "");

          if (!orderId) {
            if (DEBUG) {
              console.log("[OrderNotification] ignored: no order id");
            }
            return;
          }

          if (String(order.source ?? "") !== "website") {
            if (DEBUG) {
              console.log(
                "[OrderNotification] ignored: source is not website, got:",
                order.source
              );
            }
            return;
          }

          if (seenOrderIdsRef.current.has(orderId)) {
            if (DEBUG) {
              console.log(
                "[OrderNotification] ignored: duplicate:",
                orderId
              );
            }
            return;
          }

          const paymentStatus =
            String(order.payment_status ?? "pending") === "paid"
              ? "paid"
              : "pending";

          const notification: OrderNotification = {
            id: orderId,
            orderReference: String(
              order.order_reference ?? orderId
            ),
            customerName: String(
              order.customer_name ?? "Cliente"
            ),
            totalCents: Number(order.total_cents ?? 0),
            paymentStatus,
            createdAt: Date.now(),
            read: false,
          };

          seenOrderIdsRef.current.add(orderId);
          const notificationSound = notificationSoundRef.current;
          if (notificationSound) {
            notificationSound.currentTime = 0;
            void notificationSound.play().catch(() => undefined);
          }

          if (DEBUG) {
            console.log(
              "[OrderNotification] 🔔 NEW WEBSITE ORDER:",
              notification
            );
          }

          setNotifications((current) =>
            retainNotifications([notification, ...current])
          );
          setNotificationAnimationKey((current) => current + 1);

          const audio = notificationSoundRef.current ?? new Audio("/sounds/new-order.wav");
          if (!notificationSoundRef.current && DEBUG) {
            console.log("[OrderNotification] audio initialized");
          }
          audio.preload = "auto";
          notificationSoundRef.current = audio;
          audio.currentTime = 0;
          if (DEBUG) console.log("[OrderNotification] 🔊 playing notification sound");
          void audio.play().catch((error: unknown) => {
            if (DEBUG) {
              const message = error instanceof Error ? error.message : String(error);
              console.log("[OrderNotification] audio play blocked:", message);
            }
          });
        }
      );

    if (DEBUG) {
      console.log(
        "[OrderNotification] subscribing to Supabase Realtime..."
      );
    }

    void channel.subscribe((status) => {
      if (DEBUG) {
        console.log(
          "[OrderNotification] realtime status:",
          status
        );
      }

      if (status === "SUBSCRIBED") {
        if (DEBUG) console.log("[OrderNotification] ✅ REALTIME SUBSCRIBED");
      }

      if (status === "CHANNEL_ERROR") {
        if (DEBUG) console.error("[OrderNotification] ❌ REALTIME CHANNEL_ERROR");
      }

      if (status === "TIMED_OUT") {
        if (DEBUG) console.error("[OrderNotification] ❌ REALTIME TIMED_OUT");
      }
    });

    return () => {
      if (DEBUG) {
        console.log(
          "[OrderNotification] removing realtime channel"
        );
      }

      void supabase.removeChannel(channel);
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || isLoading) return;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(retainNotifications(notifications))
    );
  }, [isAdmin, isLoading, notifications]);

  useEffect(() => {
    if (!isPanelOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!centerRef.current?.contains(event.target as Node)) {
        setIsPanelOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsPanelOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPanelOpen]);

  if (!isAdmin || isLoading ) {
    return null;
  }

  const markNotificationRead = (id: string) => {
    setNotifications((current) => retainNotifications(
      current.map((item) => item.id === id ? { ...item, read: true } : item)
    ));
  };

  const openOrder = (id: string) => {
    markNotificationRead(id);
    router.push("/admin?section=pedidos");
  };

  const formatAmount = (cents: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
    }).format(cents / 100);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  return (
    <div className="order-notification-center" ref={centerRef}>
      <button
        key={notificationAnimationKey}
        type="button"
        className={`order-notification-bell${unreadCount > 0 ? " order-notification-bell--unread" : ""}${notificationAnimationKey > 0 ? " order-notification-bell--attention" : ""}`}
        aria-label={`Notificaciones de pedidos${unreadCount > 0 ? `, ${unreadCount} sin leer` : ""}`}
        aria-expanded={isPanelOpen}
        aria-controls="order-notification-panel"
        onClick={() => setIsPanelOpen((open) => !open)}
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 ? <b>{unreadCount > 99 ? "99+" : unreadCount}</b> : null}
      </button>

      {isPanelOpen ? (
        <section className="order-notification-panel" id="order-notification-panel" aria-label="Pedidos nuevos">
          <div className="order-notification-panel__header">
            <div>
              <p className="eyebrow">Centro de avisos</p>
              <h2>Pedidos nuevos</h2>
            </div>
            <span>{unreadCount} sin leer</span>
          </div>
          {notifications.length > 0 ? (
            <div className="order-notification-list" aria-live="polite">
              {notifications.slice(0, MAX_NOTIFICATIONS).map((notification) => (
                <article
                  key={notification.id}
                  className={`order-notification order-notification--${notification.paymentStatus}${notification.read ? " order-notification--read" : ""}`}
                  onClick={() => openOrder(notification.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openOrder(notification.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
          <div className="order-notification__header">
            <span className="order-notification__icon">
              🔔
            </span>

            <div>
              <strong>Nuevo pedido</strong>
              <small>Snack Delicias</small>
            </div>

            <button
              type="button"
              className="order-notification__close"
              onClick={(event) => {
                event.stopPropagation();
                markNotificationRead(notification.id);
              }}
              aria-label="Marcar como leída"
            >
              {notification.read ? "✓" : "•"}
            </button>
          </div>

          <div className="order-notification__body">
            <strong>
              #{notification.orderReference}
            </strong>

            <p>
              {notification.customerName}
            </p>

            <div className="order-notification__meta">
              <span>
                {notification.paymentStatus === "paid"
                  ? "✓ Pagado"
                  : "⏳ Pendiente"}
              </span>

              <strong>
                {formatAmount(notification.totalCents)}
              </strong>
            </div>
          </div>

          <button
            type="button"
            className="order-notification__action"
            onClick={(event) => {
              event.stopPropagation();
              openOrder(notification.id);
            }}
          >
            Ver pedido →
          </button>
                </article>
              ))}
            </div>
          ) : (
            <p className="order-notification-panel__empty">No hay pedidos nuevos.</p>
          )}
          {unreadCount > 0 ? (
            <button
              type="button"
              className="order-notification-panel__mark-all"
              onClick={() => setNotifications((current) =>
                current
                  .map((item) => ({ ...item, read: true }))
                  .filter((item) => !item.read)
              )}
            >
              Marcar todas como leídas
            </button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}