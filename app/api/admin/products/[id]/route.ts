import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { HANDMADE_CATEGORY_SLUG } from "@/lib/category-order";
import { getRepository } from "@/lib/data/repository";
import { normalizeAdminMediaInput } from "@/lib/media";
import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
import { applyRevalidation } from "@/lib/revalidation";
import { slugifyKa, uniqueSlug } from "@/lib/slugifyKa";
import { productUpdateSchema } from "@/lib/validation";
import {
  FEATURED_PRODUCTS_LIMIT_ERROR,
  HOMEPAGE_PRODUCTS_LIMIT,
  NEW_PRODUCTS_LIMIT_ERROR,
} from "@/lib/homepage-product-limits";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

async function validateHomepageLimits(options: {
  productId: string;
  featured: boolean;
  isNew: boolean;
}) {
  const repository = getRepository();

  if (options.featured) {
    const featuredCount = await repository.countProductsByFlag("featured", {
      excludeId: options.productId,
    });
    if (featuredCount >= HOMEPAGE_PRODUCTS_LIMIT) {
      return FEATURED_PRODUCTS_LIMIT_ERROR;
    }
  }

  if (options.isNew) {
    const newCount = await repository.countProductsByFlag("is_new", {
      excludeId: options.productId,
    });
    if (newCount >= HOMEPAGE_PRODUCTS_LIMIT) {
      return NEW_PRODUCTS_LIMIT_ERROR;
    }
  }

  return null;
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const { id } = await context.params;
    const parsed = productUpdateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი მონაცემები.");
    }

    const payload = parsed.data;
    const repository = getRepository();
    const existing = await repository.getProductById(id);

    if (!existing) {
      return jsonError(404, "პროდუქტი ვერ მოიძებნა.");
    }

    const nextCategoryId = payload.category_id ?? existing.category_id;
    const nextSubcategoryId = payload.subcategory_id === undefined ? existing.subcategory_id : payload.subcategory_id;
    const categories = await repository.getCategories();
    const parentCategory = categories.find((entry) => entry.id === nextCategoryId && !entry.parent_id);

    if (!parentCategory) {
      return jsonError(400, "კატეგორია არასწორია.");
    }

    if (nextSubcategoryId) {
      const subcategory = categories.find((entry) => entry.id === nextSubcategoryId);
      if (!subcategory || subcategory.parent_id !== nextCategoryId) {
        return jsonError(400, "ქვექატეგორია არასწორია.");
      }
    }

    if (parentCategory.slug === HANDMADE_CATEGORY_SLUG && nextSubcategoryId) {
      return jsonError(400, "ამ კატეგორიას ქვექატეგორიები არ აქვს.");
    }

    const nextFeatured = payload.featured ?? existing.featured;
    const nextIsNew = payload.is_new ?? existing.is_new;
    const limitError = await validateHomepageLimits({
      productId: existing.id,
      featured: nextFeatured,
      isNew: nextIsNew,
    });
    if (limitError) {
      return jsonError(400, limitError);
    }

    const updates: Parameters<typeof repository.updateProduct>[1] = {
      ...payload,
      sale_percent:
        payload.is_sale === false ? null : payload.is_sale === true ? payload.sale_percent ?? null : payload.sale_percent,
    };

    if (payload.image_url !== undefined) {
      const normalized = payload.image_url.trim() ? normalizeImageUrl(payload.image_url) : null;
      if (payload.image_url.trim() && !normalized) {
        return jsonError(400, "სურათის ბმული არასწორია. გამოიყენეთ პირდაპირი სურათის URL (jpg/png/webp).");
      }
      updates.image_url = normalized ?? undefined;
    }

    if (payload.media !== undefined) {
      const normalizedMedia = normalizeAdminMediaInput(payload.media);
      if (normalizedMedia.length !== payload.media.length) {
        return jsonError(400, "მედიის ბმული არასწორია.");
      }
      updates.media = normalizedMedia;
    }

    if (payload.name_ka !== undefined || payload.slug !== undefined) {
      const productSlugs = await repository.listProductSlugs();
      const base = slugifyKa(payload.slug || payload.name_ka || existing.slug);
      updates.slug = uniqueSlug(base, productSlugs.map((entry) => entry.slug), existing.slug);
    }

    const updated = await repository.updateProduct(id, updates);
    if (!updated) {
      return jsonError(404, "პროდუქტი ვერ მოიძებნა.");
    }

    applyRevalidation({
      productId: updated.id,
      productSlug: updated.slug,
      categorySlug: updated.category?.slug,
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-products:update] failed", error);
    return jsonError(500, "პროდუქტის განახლება ვერ შესრულდა.", detail);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const { id } = await context.params;
    const repository = getRepository();
    const product = await repository.getProductById(id);

    await repository.deleteProduct(id);

    applyRevalidation({
      productId: id,
      productSlug: product?.slug,
      categorySlug: product?.category?.slug,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-products:delete] failed", error);
    return jsonError(500, "პროდუქტის წაშლა ვერ შესრულდა.", detail);
  }
}
