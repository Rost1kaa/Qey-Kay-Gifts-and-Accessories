import { getCachedProductById, getCachedProductsList } from "@/lib/data/cached";
import type { ProductFilters, ProductWithImages } from "@/lib/types";

export type ProductWithPrimaryImage = ProductWithImages & {
  primary_image_url: string | null;
};

export function withPrimaryImage(product: ProductWithImages): ProductWithPrimaryImage {
  const primary = [...product.images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null;

  return {
    ...product,
    primary_image_url: primary,
  };
}

export function withPrimaryImages(products: ProductWithImages[]): ProductWithPrimaryImage[] {
  return products.map(withPrimaryImage);
}

export async function getCatalogProducts(filters: ProductFilters = {}): Promise<ProductWithPrimaryImage[]> {
  const products = await getCachedProductsList(filters);
  return withPrimaryImages(products);
}

export async function getCatalogProductById(productId: string): Promise<ProductWithPrimaryImage | null> {
  const product = await getCachedProductById(productId);
  return product ? withPrimaryImage(product) : null;
}
