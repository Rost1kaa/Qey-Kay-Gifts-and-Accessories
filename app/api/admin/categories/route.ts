import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { isAdminRequest } from "@/lib/auth/session";
import { HANDMADE_CATEGORY_SLUG } from "@/lib/category-order";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { toSlug } from "@/lib/utils";

const createSchema = z.object({
  name_ka: z.string().min(2),
  slug: z.string().optional(),
  parent_id: z.string().uuid().nullable().optional(),
});

export const runtime = "nodejs";

export async function GET() {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const categories = await getRepository().getCategories();
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "არასწორი მონაცემები." }, { status: 400 });
  }

  const payload = parsed.data;
  const repository = getRepository();

  if (payload.parent_id) {
    const categories = await repository.getCategories();
    const parent = categories.find((entry) => entry.id === payload.parent_id);

    if (!parent || parent.parent_id) {
      return NextResponse.json({ error: "ქვექატეგორიის მშობელი უნდა იყოს ზედა კატეგორია." }, { status: 400 });
    }

    if (parent.slug === HANDMADE_CATEGORY_SLUG) {
      return NextResponse.json({ error: "ამ კატეგორიას ქვექატეგორიები არ აქვს." }, { status: 400 });
    }
  }

  const category = await repository.createCategory({
    name_ka: payload.name_ka,
    slug: payload.slug || toSlug(payload.name_ka),
    parent_id: payload.parent_id ?? null,
  });

  applyRevalidation({
    categorySlug: category.slug,
  });

  return NextResponse.json({ category }, { status: 201 });
}
