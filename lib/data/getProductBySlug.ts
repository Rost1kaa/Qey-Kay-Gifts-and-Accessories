import { getRepository } from "@/lib/data/repository";
import type { ProductWithImages } from "@/lib/types";

interface GetProductBySlugResult {
  product: ProductWithImages | null;
  error: string | null;
}

export async function getProductBySlugSafe(slug: string): Promise<GetProductBySlugResult> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) {
    return { product: null, error: null };
  }

  try {
    const product = await getRepository().getProductBySlug(normalizedSlug);
    return { product, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[product-page] getProductBySlug failed", {
      slug: normalizedSlug,
      message,
    });
    return {
      product: null,
      error: "პროდუქტის ჩატვირთვა ვერ მოხერხდა.",
    };
  }
}
