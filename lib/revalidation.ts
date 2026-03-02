import { revalidatePath, revalidateTag } from "next/cache";

export interface RevalidatePayload {
  productId?: string;
  productSlug?: string;
  categorySlug?: string;
  path?: string;
}

export function applyRevalidation(payload: RevalidatePayload) {
  revalidateTag("products:list", "max");

  if (payload.productId) {
    revalidateTag(`product:${payload.productId}`, "max");
  }

  if (payload.categorySlug) {
    revalidateTag(`category:${payload.categorySlug}`, "max");
    revalidatePath(`/category/${payload.categorySlug}`);
  }

  if (payload.productSlug) {
    revalidatePath(`/products/${payload.productSlug}`);
  }

  if (payload.path) {
    revalidatePath(payload.path);
  }

  revalidatePath("/");
  revalidatePath("/products");
}
