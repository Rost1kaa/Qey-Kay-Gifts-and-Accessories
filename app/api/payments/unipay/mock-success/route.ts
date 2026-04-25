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

  const finalized = await repository.finalizePaidOrder(order.id);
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
    await repository.saveOrderPaymentMetadata(order.id, "paid", {
      mock: true,
      type: "payment.succeeded",
      order_id: order.id,
      user_id: user.id,
      status: "paid",
    });

    const invoiceResult = await repository.ensureOrderInvoice(order.id);
    if (!invoiceResult.ok) {
      await repository.updateOrderEmailStatus(order.id, {
        status: "failed",
        error: `invoice_generation_failed: ${invoiceResult.error ?? "unknown"}`,
      });
      await repository.log("error", "mock_invoice_generation_failed", {
        orderId: order.id,
        reason: invoiceResult.error,
      });
    } else if ((invoiceResult.order ?? finalized.order).email_status !== "sent") {
      const orderForEmail = invoiceResult.order ?? finalized.order;
      await sendOrderConfirmationNotification(repository, orderForEmail);
    }
  }

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    redirectUrl: `/checkout/success?orderId=${order.id}&source=mock`,
  });
}
