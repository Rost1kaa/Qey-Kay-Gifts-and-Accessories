import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { isAdminRequest } from "@/lib/auth/session";
import { HANDMADE_CATEGORY_SLUG } from "@/lib/category-order";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { toSlug } from "@/lib/utils";

const updateSchema = z.object({
  name_ka: z.string().min(2).optional(),
  slug: z.string().optional(),
  parent_id: z.string().uuid().nullable().optional(),
});

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: Context) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "არასწორი მონაცემები." }, { status: 400 });
  }

  const { id } = await context.params;
  const payload = parsed.data;
  const repository = getRepository();

  if (payload.parent_id !== undefined && payload.parent_id !== null) {
    const categories = await repository.getCategories();
    const parent = categories.find((entry) => entry.id === payload.parent_id);

    if (!parent || parent.parent_id) {
      return NextResponse.json({ error: "ქვექატეგორიის მშობელი უნდა იყოს ზედა კატეგორია." }, { status: 400 });
    }

    if (parent.id === id) {
      return NextResponse.json({ error: "კატეგორია საკუთარ თავზე ვერ მიუთითებს." }, { status: 400 });
    }

    if (parent.slug === HANDMADE_CATEGORY_SLUG) {
      return NextResponse.json({ error: "ამ კატეგორიას ქვექატეგორიები არ აქვს." }, { status: 400 });
    }
  }

  const updated = await repository.updateCategory(id, {
    name_ka: payload.name_ka,
    slug: payload.slug ?? (payload.name_ka ? toSlug(payload.name_ka) : undefined),
    parent_id: payload.parent_id,
  });

  if (!updated) {
    return NextResponse.json({ error: "კატეგორია ვერ მოიძებნა." }, { status: 404 });
  }

  applyRevalidation({
    categorySlug: updated.slug,
  });

  return NextResponse.json({ category: updated });
}

export async function DELETE(_request: NextRequest, context: Context) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const { id } = await context.params;
  await getRepository().deleteCategory(id);

  applyRevalidation({});

  return NextResponse.json({ ok: true });
}
