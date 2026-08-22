import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { getActiveAdmin } from "../../../lib/supabase/auth";

function getServiceClient() {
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

export async function POST(request: NextRequest) {
  try {
    const activeAdmin = await getActiveAdmin();
    if (!activeAdmin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
    const p256dh = typeof body?.keys?.p256dh === "string" ? body.keys.p256dh.trim() : "";
    const auth = typeof body?.keys?.auth === "string" ? body.keys.auth.trim() : "";

    if (!endpoint || !p256dh || !auth) {
      return Response.json({ error: "Invalid push subscription payload" }, { status: 400 });
    }

    const supabase = getServiceClient();
    const { error } = await supabase
      .from("admin_push_subscriptions")
      .upsert(
        {
          admin_id: activeAdmin.admin.id,
          endpoint,
          p256dh,
          auth,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" },
      );

    if (error) {
      console.error("Push subscription save failed", { code: error.code, message: error.message });
      return Response.json({ error: "Could not save push subscription" }, { status: 500 });
    }

    return Response.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Push subscription route failed", error);
    return Response.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const activeAdmin = await getActiveAdmin();
    if (!activeAdmin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";

    if (!endpoint) {
      return Response.json({ error: "Missing endpoint" }, { status: 400 });
    }

    const supabase = getServiceClient();
    const { error } = await supabase
      .from("admin_push_subscriptions")
      .delete()
      .eq("admin_id", activeAdmin.admin.id)
      .eq("endpoint", endpoint);

    if (error) {
      console.error("Push subscription delete failed", { code: error.code, message: error.message });
      return Response.json({ error: "Could not delete push subscription" }, { status: 500 });
    }

    return Response.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Push subscription delete route failed", error);
    return Response.json({ error: "Unexpected error" }, { status: 500 });
  }
}
