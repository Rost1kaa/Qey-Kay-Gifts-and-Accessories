import { getCachedProductById, getCachedProductsList } from "@/lib/data/cached";
import type { ProductFilters } from "@/lib/types";

export async function getCatalogProducts(filters: ProductFilters = {}) {
  return getCachedProductsList(filters);
}

export async function getCatalogProductById(productId: string) {
  return getCachedProductById(productId);
}
