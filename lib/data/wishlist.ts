import type { SupabaseClient } from "@supabase/supabase-js";

import { getRepository } from "@/lib/data/repository";
import { withPrimaryImages, type ProductWithPrimaryImage } from "@/lib/data/products";
import { WISHLIST_LOCAL_STORAGE_KEY } from "@/lib/wishlist/constants";

const WISHLIST_TABLE = "wishlist_items";

function uniqIds(ids: string[]) {
  return Array.from(new Set(ids.filter(Boolean)));
}

export async function getWishlistProductIds(client: SupabaseClient, userId: string): Promise<string[]> {
  const result = await client
    .from(WISHLIST_TABLE)
    .select("product_id,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (result.error) {
    throw result.error;
  }

  return uniqIds((result.data ?? []).map((entry: { product_id: string }) => entry.product_id));
}

export async function getWishlist(userId: string, client: SupabaseClient): Promise<ProductWithPrimaryImage[]> {
  const productIds = await getWishlistProductIds(client, userId);
  return getWishlistProductsByIds(productIds);
}

export async function getWishlistProductsByIds(productIds: string[]): Promise<ProductWithPrimaryImage[]> {
  const uniqueIds = uniqIds(productIds);
  if (uniqueIds.length === 0) {
    return [];
  }

  const repository = getRepository();
  const products = await repository.listProductsByIds(uniqueIds.map((productId) => ({ productId, qty: 1 })));
  const withPrimary = withPrimaryImages(products);

  const byId = new Map(withPrimary.map((product) => [product.id, product]));
  return uniqueIds.map((id) => byId.get(id)).filter((product): product is ProductWithPrimaryImage => Boolean(product));
}

export async function addToWishlist(client: SupabaseClient, userId: string, productId: string): Promise<void> {
  const result = await client.from(WISHLIST_TABLE).upsert(
    {
      user_id: userId,
      product_id: productId,
    },
    {
      onConflict: "user_id,product_id",
      ignoreDuplicates: true,
    },
  );

  if (result.error) {
    throw result.error;
  }
}

export async function removeFromWishlist(client: SupabaseClient, userId: string, productId: string): Promise<void> {
  const result = await client.from(WISHLIST_TABLE).delete().eq("user_id", userId).eq("product_id", productId);

  if (result.error) {
    throw result.error;
  }
}

export async function isInWishlist(client: SupabaseClient, userId: string, productId: string): Promise<boolean> {
  const result = await client
    .from(WISHLIST_TABLE)
    .select("id")
    .eq("user_id", userId)
    .eq("product_id", productId)
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  return Boolean(result.data?.id);
}

export { WISHLIST_LOCAL_STORAGE_KEY };
