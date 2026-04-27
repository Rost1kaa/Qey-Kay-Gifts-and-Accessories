import { isSupabaseConfigured } from "@/lib/env";
import { getRepository } from "@/lib/data/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string | null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? null,
  };
}

export async function getCurrentUserRole(): Promise<"customer" | "admin"> {
  const user = await getCurrentUser();

  if (!user) {
    return "customer";
  }

  const profile = await getRepository().getProfileByUserId(user.id);
  return profile?.role === "admin" ? "admin" : "customer";
}

export async function isAdminRequest(): Promise<boolean> {
  if (!isSupabaseConfigured) {
    return false;
  }

  const user = await getCurrentUser();
  if (!user) {
    return false;
  }

  const profile = await getRepository().getProfileByUserId(user.id);
  return profile?.role === "admin";
}
