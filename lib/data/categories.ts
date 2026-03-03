import { getCachedCategoryBySlug, getCachedCategoryTree } from "@/lib/data/cached";

export async function getCatalogCategories() {
  return getCachedCategoryTree();
}

export async function getCatalogCategoryBySlug(slug: string) {
  return getCachedCategoryBySlug(slug);
}
