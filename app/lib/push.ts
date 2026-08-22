import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";

const DEFAULT_NOTIFICATION_URL = "/admin?section=pedidos";

type AdminSubscriptionRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

function formatCurrency(cents: number) {
  return `${(Math.max(0, cents) / 100).toFixed(2)} €`;
}

function formatPaymentStatus(status: string) {
  if (status === "paid") return "Pagado";
  if (status === "pending") return "Pendiente de pago";
  if (status === "failed") return "Pago fallido";
  if (status === "cancelled") return "Cancelado";
  if (status === "refunded") return "Reembolsado";
  return "Pendiente de pago";
}

function getPushRuntimeConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    return null;
  }

  return { publicKey, privateKey, subject };
}

export async function sendAdminNewOrderPushNotification(options: {
  orderReference: string;
  customerName: string;
  totalCents: number;
  paymentStatus?: "paid" | "pending" | "failed" | "cancelled" | "refunded";
}) {
  const runtimeConfig = getPushRuntimeConfig();
  if (!runtimeConfig) {
    console.warn("VAPID push configuration is missing; skipping browser push notification.");
    return { sent: 0 };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return { sent: 0 };
  }

  webpush.setVapidDetails(runtimeConfig.subject, runtimeConfig.publicKey, runtimeConfig.privateKey);

  const supabase = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: subscriptions, error } = await supabase
    .from("admin_push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .limit(200);

  if (error) {
    console.error("Admin push subscriptions lookup failed", { code: error.code, message: error.message });
    return { sent: 0 };
  }

  const resolvedStatus = options.paymentStatus ?? "pending";
  const payload = JSON.stringify({
    title: "🔔 Nuevo pedido online",
    body: `${options.orderReference}\n${options.customerName} · ${formatCurrency(options.totalCents)}\nPago: ${formatPaymentStatus(resolvedStatus)}`,
    url: DEFAULT_NOTIFICATION_URL,
    tag: `new-order-${options.orderReference}`,
  });

  let sent = 0;

  for (const subscription of subscriptions ?? []) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh,
            auth: subscription.auth,
          },
        },
        payload,
      );
      sent += 1;
    } catch (error) {
      const details = error as { statusCode?: number; message?: string };
      const shouldDelete = details.statusCode === 404 || details.statusCode === 410;

      if (shouldDelete) {
        await supabase.from("admin_push_subscriptions").delete().eq("id", subscription.id);
      }
    }
  }

  return { sent };
}

export function getPushPublicKey() {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
}

export function formatPushNotificationBody(orderReference: string, customerName: string, totalCents: number, paymentStatus: string) {
  return `${orderReference}\n${customerName} · ${formatCurrency(totalCents)}\nPago: ${formatPaymentStatus(paymentStatus)}`;
}

export type { AdminSubscriptionRow };
