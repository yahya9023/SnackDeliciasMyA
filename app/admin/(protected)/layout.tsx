import { requireActiveAdmin } from "../../lib/supabase/auth";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  await requireActiveAdmin();
  return children;
}
