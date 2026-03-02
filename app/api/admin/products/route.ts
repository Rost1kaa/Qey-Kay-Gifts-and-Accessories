import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { productCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const products = await getRepository().listProducts({ sort: "newest" });
  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const payload = productCreateSchema.parse(await request.json());
  const created = await getRepository().createProduct({
    ...payload,
    subcategory_id: payload.subcategory_id ?? null,
  });

  applyRevalidation({
    productId: created.id,
    productSlug: created.slug,
    categorySlug: created.category?.slug,
  });

  return NextResponse.json({ product: created }, { status: 201 });
}
