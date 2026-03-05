import { unstable_cache } from "next/cache";

import { getRepository } from "@/lib/data/repository";
import type { ProductFilters } from "@/lib/types";

function stableStringify(value: unknown) {
  return JSON.stringify(value, Object.keys(value as object).sort());
}

export async function getCachedProductById(productId: string) {
  const repo = getRepository();
  const cached = unstable_cache(
    async () => repo.getProductById(productId),
    [`product:${productId}`],
    {
      tags: [`product:${productId}`],
    },
  );

  return cached();
}

export async function getCachedProductsList(filters: ProductFilters = {}) {
  const repo = getRepository();
  const key = stableStringify(filters);
  const tags = ["products:list"];

  if (filters.categorySlug) {
    tags.push(`category:${filters.categorySlug}`);
  }

  const cached = unstable_cache(
    async () => repo.listProducts(filters),
    [`products:list:${key}`],
    {
      tags,
    },
  );

  return cached();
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
  const repo = getRepository();
  const cacheKey = limit === undefined ? "all" : String(limit);
  const cached = unstable_cache(async () => repo.listPublishedReviews(limit), [`reviews:published:${cacheKey}`], {
    tags: ["reviews:published"],
  });

  return cached();
}
