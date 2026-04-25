import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { HANDMADE_CATEGORY_SLUG } from "@/lib/category-order";
import { getRepository } from "@/lib/data/repository";
import { normalizeAdminMediaInput } from "@/lib/media";
import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
import { applyRevalidation } from "@/lib/revalidation";
import { slugifyKa, uniqueSlug } from "@/lib/slugifyKa";
import { productCreateSchema } from "@/lib/validation";
import {
  FEATURED_PRODUCTS_LIMIT_ERROR,
  HOMEPAGE_PRODUCTS_LIMIT,
  NEW_PRODUCTS_LIMIT_ERROR,
} from "@/lib/homepage-product-limits";

export const runtime = "nodejs";

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

async function validateHomepageLimits(options: {
  featured: boolean;
  isNew: boolean;
}) {
  const repository = getRepository();

  if (options.featured) {
    const featuredCount = await repository.countProductsByFlag("featured");
    if (featuredCount >= HOMEPAGE_PRODUCTS_LIMIT) {
      return FEATURED_PRODUCTS_LIMIT_ERROR;
    }
  }

  if (options.isNew) {
    const newCount = await repository.countProductsByFlag("is_new");
    if (newCount >= HOMEPAGE_PRODUCTS_LIMIT) {
      return NEW_PRODUCTS_LIMIT_ERROR;
    }
  }

  return null;
}

export async function GET() {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const products = await getRepository().listProducts({ sort: "newest" });
    return NextResponse.json({ products });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-products:get] failed", error);
    return jsonError(500, "პროდუქტების ჩატვირთვა ვერ შესრულდა.", detail);
  }
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const parsed = productCreateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი მონაცემები.");
    }

    const payload = parsed.data;
    const limitError = await validateHomepageLimits({
      featured: payload.featured,
      isNew: payload.is_new,
    });
    if (limitError) {
      return jsonError(400, limitError);
    }

    const repository = getRepository();
    const categories = await repository.getCategories();
    const parentCategory = categories.find((entry) => entry.id === payload.category_id && !entry.parent_id);
    if (!parentCategory) {
      return jsonError(400, "კატეგორია არასწორია.");
    }

    if (payload.subcategory_id) {
      const subcategory = categories.find((entry) => entry.id === payload.subcategory_id);
      if (!subcategory || subcategory.parent_id !== payload.category_id) {
        return jsonError(400, "ქვექატეგორია არასწორია.");
      }
    }

    if (parentCategory.slug === HANDMADE_CATEGORY_SLUG && payload.subcategory_id) {
      return jsonError(400, "ამ კატეგორიას ქვექატეგორიები არ აქვს.");
    }

    const productSlugs = await repository.listProductSlugs();
    const slugBase = slugifyKa(payload.slug || payload.name_ka);
    const slug = uniqueSlug(slugBase, productSlugs.map((entry) => entry.slug));
    const imageUrl = payload.image_url?.trim() ? normalizeImageUrl(payload.image_url) : null;
    const media = payload.media ? normalizeAdminMediaInput(payload.media) : [];

    if (payload.media && media.length !== payload.media.length) {
      return jsonError(400, "მედიის ბმული არასწორია.");
    }

    if (payload.image_url?.trim() && !imageUrl) {
      return jsonError(400, "სურათის ბმული არასწორია. გამოიყენეთ პირდაპირი სურათის URL (jpg/png/webp).");
    }

    const created = await repository.createProduct({
      ...payload,
      slug,
      subcategory_id: payload.subcategory_id ?? null,
      image_url: imageUrl ?? undefined,
      sale_percent: payload.is_sale ? payload.sale_percent ?? null : null,
      media: media.length > 0 ? media : undefined,
    });

    applyRevalidation({
      productId: created.id,
      productSlug: created.slug,
      categorySlug: created.category?.slug,
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-products:create] failed", error);
    return jsonError(500, "პროდუქტის დამატება ვერ შესრულდა.", detail);
  }
}
