import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  apiVersion: "2025-08-27.basil",
});

function getSupabaseServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVER_CONFIG_MISSING");
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function logSupabaseError(operation: string, error: { message: string; code: string; details: string; hint: string }) {
  console.error(`[Stripe webhook] ${operation} failed`, {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });
}

// This helper accepts the concrete Supabase client returned by the service-role factory.
// The client is not a public browser client, and the runtime contract is intentionally strict.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getOrderBySessionId(client: any, sessionId: string) {
  const { data, error } = await client
    .from("payments")
    .select("order_id")
    .eq("provider", "stripe")
    .eq("provider_payment_id", sessionId)
    .limit(1);

  if (error) {
    logSupabaseError("order lookup", error);
    throw error;
  }

  const orderId = (data as Array<{ order_id?: string }> | null | undefined)?.[0]?.order_id;
  return orderId ?? null;
}

// Supabase is used without generated database types in this project.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function writePayment(client: any, payment: {
  order_id: string;
  provider: string;
  provider_payment_id: string;
  status: "paid" | "failed" | "cancelled";
  amount_cents: number;
}) {
  const { data: existingPayment, error: lookupError } = await client
    .from("payments")
    .select("id")
    .eq("provider", payment.provider)
    .eq("provider_payment_id", payment.provider_payment_id)
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    logSupabaseError("payment lookup", lookupError);
    throw lookupError;
  }

  if (existingPayment?.id) {
    const { error: updateError } = await client
      .from("payments")
      .update({ status: payment.status, amount_cents: payment.amount_cents })
      .eq("id", existingPayment.id);

    if (updateError) {
      logSupabaseError("payment update", updateError);
      throw updateError;
    }

    return;
  }

  const { error: insertError } = await client.from("payments").insert(payment);
  if (!insertError) {
    return;
  }

  if (insertError.code !== "23505") {
    logSupabaseError("payment insert", insertError);
    throw insertError;
  }

  const { data: racedPayment, error: retryLookupError } = await client
    .from("payments")
    .select("id")
    .eq("provider", payment.provider)
    .eq("provider_payment_id", payment.provider_payment_id)
    .limit(1)
    .maybeSingle();

  if (retryLookupError) {
    logSupabaseError("payment lookup after duplicate", retryLookupError);
    throw retryLookupError;
  }

  if (!racedPayment?.id) {
    logSupabaseError("payment insert duplicate recovery", insertError);
    throw insertError;
  }

  const { error: retryUpdateError } = await client
    .from("payments")
    .update({ status: payment.status, amount_cents: payment.amount_cents })
    .eq("id", racedPayment.id);

  if (retryUpdateError) {
    logSupabaseError("payment update after duplicate", retryUpdateError);
    throw retryUpdateError;
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature) {
    return Response.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  if (!webhookSecret) {
    return Response.json({ error: "Webhook secret is not configured" }, { status: 500 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return Response.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const sessionId = session.id;
    const orderIdFromMetadata = session.metadata?.order_id;

    try {
      const client = getSupabaseServiceClient();
      const resolvedOrderId = orderIdFromMetadata
        ? orderIdFromMetadata
        : await getOrderBySessionId(client, sessionId);

      if (!resolvedOrderId) {
        return Response.json({ received: true, ignored: true }, { status: 200 });
      }

      await writePayment(client, {
        order_id: resolvedOrderId,
        provider: "stripe",
        provider_payment_id: sessionId,
        status: "paid",
        amount_cents: session.amount_total ?? 0,
      });

      const { error: orderUpdateError } = await client
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", resolvedOrderId);

      if (orderUpdateError) {
        logSupabaseError("order payment_status update", orderUpdateError);
        return Response.json({ error: "Order update failed" }, { status: 500 });
      }

      return Response.json({ received: true, status: "paid" }, { status: 200 });
    } catch {
      return Response.json({ error: "Unable to process Stripe payment" }, { status: 500 });
    }
  }

  if (event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const sessionId = session.id;
    const orderIdFromMetadata = session.metadata?.order_id;

    try {
      const client = getSupabaseServiceClient();
      const resolvedOrderId = orderIdFromMetadata
        ? orderIdFromMetadata
        : await getOrderBySessionId(client, sessionId);

      if (!resolvedOrderId) {
        return Response.json({ received: true, ignored: true }, { status: 200 });
      }

      await writePayment(client, {
        order_id: resolvedOrderId,
        provider: "stripe",
        provider_payment_id: sessionId,
        status: "failed",
        amount_cents: session.amount_total ?? 0,
      });

      const { error: orderUpdateError } = await client
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", resolvedOrderId);

      if (orderUpdateError) {
        return Response.json({ error: "Failed order update failed" }, { status: 500 });
      }

      return Response.json({ received: true, status: "failed" }, { status: 200 });
    } catch (error) {
      console.error("Stripe async payment failed processing failed", error);
      return Response.json({ error: "Unable to process failed Stripe payment" }, { status: 500 });
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    const sessionId = session.id;
    const orderIdFromMetadata = session.metadata?.order_id;

    try {
      const client = getSupabaseServiceClient();
      const resolvedOrderId = orderIdFromMetadata
        ? orderIdFromMetadata
        : await getOrderBySessionId(client, sessionId);

      if (!resolvedOrderId) {
        return Response.json({ received: true, ignored: true }, { status: 200 });
      }

      await writePayment(client, {
        order_id: resolvedOrderId,
        provider: "stripe",
        provider_payment_id: sessionId,
        status: "cancelled",
        amount_cents: session.amount_total ?? 0,
      });

      const { error: orderUpdateError } = await client
        .from("orders")
        .update({ payment_status: "cancelled" })
        .eq("id", resolvedOrderId);

      if (orderUpdateError) {
        return Response.json({ error: "Cancelled order update failed" }, { status: 500 });
      }

      return Response.json({ received: true, status: "cancelled" }, { status: 200 });
    } catch (error) {
      console.error("Stripe expired session processing failed", error);
      return Response.json({ error: "Unable to process expired Stripe session" }, { status: 500 });
    }
  }

  return Response.json({ received: true, ignored: true }, { status: 200 });
}
