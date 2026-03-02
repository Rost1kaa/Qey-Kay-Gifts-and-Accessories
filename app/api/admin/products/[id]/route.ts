import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { productUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: Context) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const { id } = await context.params;
  const payload = productUpdateSchema.parse(await request.json());
  const updated = await getRepository().updateProduct(id, payload);

  if (!updated) {
    return NextResponse.json({ error: "პროდუქტი ვერ მოიძებნა" }, { status: 404 });
  }

  applyRevalidation({
    productId: updated.id,
    productSlug: updated.slug,
    categorySlug: updated.category?.slug,
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(request: NextRequest, context: Context) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const { id } = await context.params;
  const product = await getRepository().getProductById(id);

  await getRepository().deleteProduct(id);

  applyRevalidation({
    productId: id,
    productSlug: product?.slug,
    categorySlug: product?.category?.slug,
  });

  return NextResponse.json({ ok: true });
}
