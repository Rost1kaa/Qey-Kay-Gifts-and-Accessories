import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { env } from "@/lib/env";
import { sendOrderConfirmationNotification } from "@/lib/order-notifications";

export const runtime = "nodejs";

const mockSuccessSchema = z.object({
  orderId: z.string().uuid(),
});

export async function POST(request: Request) {
  if (!env.UNIPAY_MOCK_MODE) {
    return NextResponse.json({ error: "მოქ რეჟიმი გამორთულია." }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "ავტორიზაცია სავალდებულოა." }, { status: 401 });
  }

  const parsed = mockSuccessSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "არასწორი მოთხოვნა." }, { status: 400 });
  }

  const repository = getRepository();
  const order = await repository.getOrderById(parsed.data.orderId);
  if (!order) {
    return NextResponse.json({ error: "შეკვეთა ვერ მოიძებნა." }, { status: 404 });
  }

  const profile = await repository.getProfileByUserId(user.id);
  const isOwner = order.user_id === user.id;
  const isAdmin = profile?.role === "admin";

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const shouldSendConfirmation = order.status !== "paid" && !order.paid_at;

  await repository.markOrderPaid(order.id);
  await repository.insertPaymentEvent({
    provider: "unipay",
    event_id: `mock_success:${order.id}`,
    payload_json: {
      mock: true,
      type: "payment.succeeded",
      order_id: order.id,
      user_id: user.id,
      status: "paid",
    },
  });

  if (shouldSendConfirmation) {
    await sendOrderConfirmationNotification(repository, order);
  }

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    redirectUrl: `/checkout/success?orderId=${order.id}&source=mock`,
  });
}
