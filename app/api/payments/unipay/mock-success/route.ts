import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { env } from "@/lib/env";
import { ensureOrderInvoice } from "@/lib/invoices";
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

  const finalized = await repository.finalizePaidOrder(order.id, {
    paymentMetadata: {
      provider: "unipay",
      mock: true,
      order_id: order.id,
      user_id: user.id,
      status: "paid",
    },
  });
  if (!finalized.ok) {
    await repository.log("warn", "mock_paid_stock_unavailable", {
      orderId: order.id,
      reason: finalized.reason,
      productName: finalized.productName,
    });

    return NextResponse.json(
      {
        error: finalized.reason === "sold_out" ? "პროდუქტი აღარ არის ხელმისაწვდომი" : "მარაგი აღარ არის საკმარისი",
      },
      { status: 409 },
    );
  }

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

  if (finalized.order) {
    try {
      const invoiceResult = await ensureOrderInvoice(repository, finalized.order);
      if (invoiceResult.invoiceReady) {
        await sendOrderConfirmationNotification(repository, invoiceResult.order);
      }
    } catch (error) {
      await repository.log("error", "mock_paid_side_effects_failed", {
        orderId: order.id,
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    redirectUrl: `/checkout/success?orderId=${order.id}&source=mock`,
  });
}
