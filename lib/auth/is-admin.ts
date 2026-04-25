import type { CurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { isSupabaseConfigured } from "@/lib/env";

export async function getIsAdmin(user: CurrentUser | null) {
  if (!isSupabaseConfigured || !user) {
    return false;
  }

  const profile = await getRepository().getProfileByUserId(user.id);
  return profile?.role === "admin";
}
