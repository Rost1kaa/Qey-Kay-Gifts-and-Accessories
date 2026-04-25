import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUserRole } from "@/lib/auth/session";

export async function canAccessAdminPage() {
  if (!isSupabaseConfigured) {
    return false;
  }

  return (await getCurrentUserRole()) === "admin";
}
