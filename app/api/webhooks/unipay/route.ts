import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import { env } from "@/lib/env";
import { sendOrderConfirmationNotification } from "@/lib/order-notifications";
import { getUniPayEventId, mapUniPayStatus, verifyUniPaySignature } from "@/lib/payments/unipay-signature";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() ?? "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const repository = getRepository();

  const ip = getClientIp(request);
  const limit = checkRateLimit(`webhook:${ip}`, { windowMs: 60_000, maxRequests: 120 });

  if (!limit.allowed) {
    return NextResponse.json({ error: "ზედმეტად ბევრი მოთხოვნაა" }, { status: 429 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "არასწორი JSON ფორმატია" }, { status: 400 });
  }

  const providedSignature =
    request.headers.get("hmac_signature") ||
    request.headers.get("x-unipayment-signature") ||
    (typeof payload.signature === "string" ? payload.signature : null);

  const validSignature = env.UNIPAY_MOCK_MODE
    ? true
    : verifyUniPaySignature({
        payload,
        providedSignature,
        secret: env.UNIPAY_WEBHOOK_SECRET,
      });

  if (!validSignature) {
    await repository.log("warn", "unipay_webhook_signature_invalid", {
      ip,
      providedSignature,
    });

    return NextResponse.json({ error: "არასწორი ხელმოწერაა" }, { status: 401 });
  }

  const eventId = getUniPayEventId(payload);
  const inserted = await repository.insertPaymentEvent({
    provider: "unipay",
    event_id: eventId,
    payload_json: payload,
  });

  if (!inserted.inserted) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const invoiceId = typeof payload.invoice_id === "string" ? payload.invoice_id : "";
  if (!invoiceId) {
    await repository.log("warn", "unipay_webhook_missing_invoice", { payload });
    return NextResponse.json({ ok: true, ignored: true });
  }

  const order = await repository.getOrderByPaymentIntent(invoiceId);
  if (!order) {
    await repository.log("warn", "unipay_webhook_order_not_found", {
      invoiceId,
      eventId,
    });
    return NextResponse.json({ ok: true, ignored: true });
  }

  const currency = typeof payload.price_currency === "string" ? payload.price_currency : env.UNIPAY_PRICE_CURRENCY;
  const amount = typeof payload.price_amount === "number" ? payload.price_amount : Number(payload.price_amount);

  if (Number.isFinite(amount) && (Math.abs(amount - Number(order.total_gel)) > 0.01 || currency !== env.UNIPAY_PRICE_CURRENCY)) {
    await repository.log("error", "unipay_amount_or_currency_mismatch", {
      orderId: order.id,
      invoiceId,
      receivedAmount: amount,
      expectedAmount: Number(order.total_gel),
      receivedCurrency: currency,
      expectedCurrency: env.UNIPAY_PRICE_CURRENCY,
    });

    return NextResponse.json({ error: "თანხა ან ვალუტა არ ემთხვევა" }, { status: 400 });
  }

  const eventType =
    typeof payload.type === "string"
      ? payload.type.toLowerCase()
      : typeof payload.event === "string"
        ? payload.event.toLowerCase()
        : undefined;

  const nextStatus =
    eventType === "payment.succeeded"
      ? "paid"
      : eventType === "payment.failed"
        ? "failed"
        : mapUniPayStatus(typeof payload.status === "string" ? payload.status : undefined);

  if (nextStatus === "paid") {
    const finalized = await repository.finalizePaidOrder(order.id);

    if (!finalized.ok) {
      await repository.log("warn", "unipay_paid_stock_unavailable", {
        orderId: order.id,
        invoiceId,
        eventId,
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

    if (!finalized.alreadyFinalized && finalized.order) {
      await sendOrderConfirmationNotification(repository, finalized.order);
    }
  } else if (nextStatus === "canceled") {
    await repository.updateOrderStatus(order.id, "canceled");
    await repository.updateOrderForAdmin(order.id, { fulfillment: "canceled" });
  } else if (nextStatus === "failed") {
    await repository.updateOrderStatus(order.id, "failed");
  }

  return NextResponse.json({ ok: true, orderId: order.id, status: nextStatus });
}
