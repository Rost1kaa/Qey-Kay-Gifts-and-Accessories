import { getSupabaseConfigErrorMessage, isSupabaseConfigured } from "@/lib/env";
import { SupabaseStorageAdapter } from "@/lib/storage/supabase-storage";

const supabaseStorageAdapter = new SupabaseStorageAdapter();

export function getStorageAdapter() {
  if (!isSupabaseConfigured) {
    throw new Error(getSupabaseConfigErrorMessage());
  }

  return supabaseStorageAdapter;
}
