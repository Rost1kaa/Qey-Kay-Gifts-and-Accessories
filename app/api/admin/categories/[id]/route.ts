import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { isAdminRequest } from "@/lib/auth/session";
import { HANDMADE_CATEGORY_SLUG } from "@/lib/category-order";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { slugifyKa, uniqueSlug } from "@/lib/slugifyKa";

const updateSchema = z.object({
  name_ka: z.string().min(2).optional(),
  parent_id: z.string().uuid().nullable().optional(),
});

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი მონაცემები.");
    }

    const { id } = await context.params;
    const payload = parsed.data;
    const repository = getRepository();
    const categories = await repository.getCategories();
    const current = categories.find((entry) => entry.id === id);

    if (!current) {
      return jsonError(404, "კატეგორია ვერ მოიძებნა.");
    }

    if (payload.parent_id !== undefined && payload.parent_id !== null) {
      const parent = categories.find((entry) => entry.id === payload.parent_id);

      if (!parent || parent.parent_id) {
        return jsonError(400, "ქვექატეგორიის მშობელი უნდა იყოს ზედა კატეგორია.");
      }

      if (parent.id === id) {
        return jsonError(400, "კატეგორია საკუთარ თავზე ვერ მიუთითებს.");
      }

      if (parent.slug === HANDMADE_CATEGORY_SLUG) {
        return jsonError(400, "ამ კატეგორიას ქვექატეგორიები არ აქვს.");
      }
    }

    const updated = await repository.updateCategory(id, {
      name_ka: payload.name_ka,
      slug: payload.name_ka
        ? uniqueSlug(slugifyKa(payload.name_ka), categories.map((entry) => entry.slug), current.slug)
        : undefined,
      parent_id: payload.parent_id,
    });

    if (!updated) {
      return jsonError(404, "კატეგორია ვერ მოიძებნა.");
    }

    applyRevalidation({
      categorySlug: updated.slug,
    });

    return NextResponse.json({ category: updated });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-categories:update] failed", error);
    return jsonError(500, "კატეგორიის განახლება ვერ შესრულდა.", detail);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const { id } = await context.params;
    await getRepository().deleteCategory(id);

    applyRevalidation({});

    return NextResponse.json({ ok: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-categories:delete] failed", error);
    return jsonError(500, "კატეგორიის წაშლა ვერ შესრულდა.", detail);
  }
}
