import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "./server";

export async function getActiveAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("id, email, display_name, role, active, created_at, updated_at")
    .eq("id", user.id)
    .eq("active", true)
    .maybeSingle();

  if (error || !admin) {
    await supabase.auth.signOut();
    return null;
  }

  return { user, admin };
}

export async function requireActiveAdmin() {
  const activeAdmin = await getActiveAdmin();

  if (!activeAdmin) {
    redirect("/admin/login");
  }

  return activeAdmin;
}