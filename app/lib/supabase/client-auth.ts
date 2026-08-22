import { createSupabaseBrowserClient } from "./client";

export async function getAdminUser() {
  const supabase = createSupabaseBrowserClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: admin } = await supabase
    .from("admin_users")
    .select("id, email, display_name, role, active")
    .eq("id", user.id)
    .eq("active", true)
    .maybeSingle();

  return admin || null;
}
