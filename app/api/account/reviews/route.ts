import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import { isFulfillmentDelivered } from "@/lib/fulfillment-status";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reviewCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";

async function requireUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "ავტორიზაცია სავალდებულოა." }, { status: 401 });
  }

  const parsed = reviewCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "არასწორი შეფასების მონაცემები." }, { status: 400 });
  }

  const repository = getRepository();
  const { orderId, rating, body } = parsed.data;

  const order = await repository.getOrderById(orderId);
  if (!order || order.user_id !== user.id) {
    return NextResponse.json({ error: "შეკვეთა ვერ მოიძებნა." }, { status: 404 });
  }

  if (!isFulfillmentDelivered(order.fulfillment)) {
    return NextResponse.json({ error: "შეფასება შესაძლებელია მხოლოდ მიტანილი შეკვეთისთვის." }, { status: 400 });
  }

  const existing = await repository.getReviewByOrderId(orderId);
  if (existing) {
    return NextResponse.json({ error: "ამ შეკვეთაზე შეფასება უკვე არსებობს." }, { status: 409 });
  }

  let review;
  try {
    review = await repository.createReview({
      orderId,
      userId: user.id,
      rating,
      body,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      return NextResponse.json({ error: "ამ შეკვეთაზე შეფასება უკვე არსებობს." }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ review }, { status: 201 });
}
