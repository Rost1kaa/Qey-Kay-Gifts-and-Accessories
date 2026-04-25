import { isSupabaseAdminConfigured } from "@/lib/env";
import { getCurrentUserRole } from "@/lib/auth/session";

export async function canAccessAdminPage() {
  if (!isSupabaseAdminConfigured) {
    return false;
  }

  return (await getCurrentUserRole()) === "admin";
}
