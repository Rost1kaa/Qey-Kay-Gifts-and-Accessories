import type { CurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { isSupabaseAdminConfigured } from "@/lib/env";

export async function getIsAdmin(user: CurrentUser | null) {
  if (!isSupabaseAdminConfigured || !user) {
    return false;
  }

  const profile = await getRepository().getProfileByUserId(user.id);
  return profile?.role === "admin";
}
