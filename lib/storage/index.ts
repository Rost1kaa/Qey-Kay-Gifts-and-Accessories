import { env } from "@/lib/env";
import { SupabaseStorageAdapter } from "@/lib/storage/supabase-storage";

const supabaseStorageAdapter = new SupabaseStorageAdapter();

export function getStorageAdapter() {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Supabase Storage კონფიგურაცია აკლია. საჭიროა NEXT_PUBLIC_SUPABASE_URL და SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return supabaseStorageAdapter;
}
