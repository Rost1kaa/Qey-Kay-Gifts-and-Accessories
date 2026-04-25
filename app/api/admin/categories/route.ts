import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { isAdminRequest } from "@/lib/auth/session";
import { HANDMADE_CATEGORY_SLUG } from "@/lib/category-order";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { slugifyKa, uniqueSlug } from "@/lib/slugifyKa";

const createSchema = z.object({
  name_ka: z.string().min(2),
  parent_id: z.string().uuid().nullable().optional(),
});

export const runtime = "nodejs";

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

export async function GET() {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const categories = await getRepository().getCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-categories:get] failed", error);
    return jsonError(500, "კატეგორიების ჩატვირთვა ვერ შესრულდა.", detail);
  }
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი მონაცემები.");
    }

    const payload = parsed.data;
    const repository = getRepository();
    const categories = await repository.getCategories();

    if (payload.parent_id) {
      const parent = categories.find((entry) => entry.id === payload.parent_id);

      if (!parent || parent.parent_id) {
        return jsonError(400, "ქვექატეგორიის მშობელი უნდა იყოს ზედა კატეგორია.");
      }

      if (parent.slug === HANDMADE_CATEGORY_SLUG) {
        return jsonError(400, "ამ კატეგორიას ქვექატეგორიები არ აქვს.");
      }
    }

    const category = await repository.createCategory({
      name_ka: payload.name_ka,
      slug: uniqueSlug(slugifyKa(payload.name_ka), categories.map((entry) => entry.slug)),
      parent_id: payload.parent_id ?? null,
    });

    applyRevalidation({
      categorySlug: category.slug,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-categories:create] failed", error);
    return jsonError(500, "კატეგორიის დამატება ვერ შესრულდა.", detail);
  }
}
