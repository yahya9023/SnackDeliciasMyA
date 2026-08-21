import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const orderReference = searchParams.get("order_reference");

  if (!orderReference) {
    return Response.json({ error: "Missing order_reference" }, { status: 400 });
  }

  try {
    const client = getSupabaseServiceClient();

    const { data, error } = await client
      .from("orders")
      .select("payment_status, order_reference")
      .eq("order_reference", orderReference)
      .limit(1)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return Response.json({ error: "Order not found" }, { status: 404 });
      }

      throw error;
    }

    return Response.json({
      order: {
        orderReference: data.order_reference,
        paymentStatus: data.payment_status,
      },
    });
  } catch (error) {
    console.error("Checkout status lookup failed", error);
    return Response.json({ error: "Unable to lookup order status" }, { status: 500 });
  }
}
