import type { CurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { isSupabaseConfigured } from "@/lib/env";

export async function getIsAdmin(user: CurrentUser | null) {
  if (!isSupabaseConfigured || !user) {
    return false;
  }

  const role = await getRepository().getUserRole(user.id, user.email);
  return role === "admin";
}
