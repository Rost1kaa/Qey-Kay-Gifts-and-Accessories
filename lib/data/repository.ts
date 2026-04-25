import { env, getSupabaseConfigErrorMessage, isSupabaseConfigured } from "@/lib/env";
import type { Repository } from "@/lib/data/repository-types";
import { supabaseRepository } from "@/lib/data/supabase-repository";

export function getRepository(): Repository {
  if (!isSupabaseConfigured) {
    throw new Error(getSupabaseConfigErrorMessage());
  }

  if (env.DATA_PROVIDER === "supabase") {
    return supabaseRepository;
  }

  if (isSupabaseConfigured) {
    return supabaseRepository;
  }

  throw new Error(getSupabaseConfigErrorMessage());
}
