import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { reviewModerationSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const parsed = reviewModerationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "მოდერაციის მონაცემები არასწორია." }, { status: 400 });
  }

  const { id } = await params;
  const repository = getRepository();

  const updated = await repository.updateReviewModeration(id, {
    is_published: parsed.data.is_published,
    admin_note: parsed.data.admin_note,
    body: parsed.data.body,
    rating: parsed.data.rating,
  });

  if (!updated) {
    return NextResponse.json({ error: "შეფასება ვერ მოიძებნა." }, { status: 404 });
  }

  const hydrated = (await repository.listRecentReviews(300)).find((entry) => entry.id === id) ?? null;
  revalidateTag("reviews:published", "max");

  return NextResponse.json({ review: hydrated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const { id } = await params;
  await getRepository().deleteReview(id);
  revalidateTag("reviews:published", "max");

  return NextResponse.json({ ok: true });
}
