import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { isAdminRequest } from "@/lib/auth/session";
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
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const categories = await getRepository().getCategories();
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const payload = createSchema.parse(await request.json());

  const category = await getRepository().createCategory({
    name_ka: payload.name_ka,
    slug: payload.slug || toSlug(payload.name_ka),
    parent_id: payload.parent_id ?? null,
  });

  applyRevalidation({
    categorySlug: category.slug,
  });

  return NextResponse.json({ category }, { status: 201 });
}
