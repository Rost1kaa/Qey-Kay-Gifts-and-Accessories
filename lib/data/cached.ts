import { unstable_cache, unstable_noStore as noStore } from "next/cache";

import { getRepository } from "@/lib/data/repository";
import type { ProductFilters } from "@/lib/types";

export async function getCachedProductById(productId: string) {
  noStore();
  const repo = getRepository();
  return repo.getProductById(productId);
}

export async function getCachedProductsList(filters: ProductFilters = {}) {
  noStore();
  const repo = getRepository();
  return repo.listProducts(filters);
}

export async function getCachedCategoryTree() {
  const repo = getRepository();
  const cached = unstable_cache(async () => repo.getCategoryTree(), ["categories:tree"], {
    tags: ["products:list", "categories:tree"],
  });

  return cached();
}

export async function getCachedCategoryBySlug(slug: string) {
  const repo = getRepository();
  const cached = unstable_cache(async () => repo.getCategoryBySlug(slug), [`category:${slug}`], {
    tags: [`category:${slug}`],
  });

  return cached();
}

export async function getCachedPublishedReviews(limit?: number) {
  noStore();
  const repo = getRepository();
  return repo.listPublishedReviews(limit);
}
