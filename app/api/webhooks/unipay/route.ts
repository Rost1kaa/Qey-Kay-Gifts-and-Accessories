import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import { env } from "@/lib/env";
import { sendOrderConfirmationNotification } from "@/lib/order-notifications";
import {
  getUniPayEventId,
  mapUniPayStatus,
  type UniPayWebhookPayload,
  verifyUniPaySignature,
} from "@/lib/payments/unipay-signature";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() ?? "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

function getMerchantOrderId(payload: UniPayWebhookPayload) {
  return typeof payload.MerchantOrderID === "string" || typeof payload.MerchantOrderID === "number"
    ? String(payload.MerchantOrderID)
    : "";
}

function getUnipayOrderId(payload: UniPayWebhookPayload) {
  return typeof payload.UnipayOrderID === "string" ? payload.UnipayOrderID : "";
}

function getPayloadAmount(payload: UniPayWebhookPayload) {
  if (typeof payload.Amount === "number") {
    return payload.Amount;
  }

  return Number(payload.Amount);
}

function getPayloadCurrency(payload: UniPayWebhookPayload) {
  if (typeof payload.OrderCurrency === "string") {
    return payload.OrderCurrency.toUpperCase();
  }

  if (typeof payload.Currency === "string") {
    return payload.Currency.toUpperCase();
  }

  return "";
}

export async function POST(request: Request) {
  const repository = getRepository();

  const ip = getClientIp(request);
  const limit = checkRateLimit(`webhook:${ip}`, { windowMs: 60_000, maxRequests: 120 });

  if (!limit.allowed) {
    return NextResponse.json({ error: "ზედმეტად ბევრი მოთხოვნაა" }, { status: 429 });
  }

  let payload: UniPayWebhookPayload;
  try {
    payload = (await request.json()) as UniPayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "არასწორი JSON ფორმატია" }, { status: 400 });
  }

  const providedSignature =
    request.headers.get("x-unipayment-signature") ||
    request.headers.get("hmac_signature") ||
    (typeof payload.Hash === "string"
      ? payload.Hash
      : typeof payload.hash === "string"
        ? payload.hash
        : typeof payload.signature === "string"
          ? payload.signature
          : null);

  const validSignature = env.UNIPAY_MOCK_MODE
    ? true
    : verifyUniPaySignature({
        payload,
        providedSignature,
        secret: env.UNIPAY_SECRET_KEY ?? "",
      });

  if (!validSignature) {
    await repository.log("warn", "unipay_webhook_signature_invalid", {
      ip,
      providedSignature,
      payload,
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

  const unipayOrderId = getUnipayOrderId(payload);
  const merchantOrderId = getMerchantOrderId(payload);

  if (!unipayOrderId && !merchantOrderId) {
    await repository.log("warn", "unipay_webhook_missing_order_identifiers", { payload, eventId });
    return NextResponse.json({ ok: true, ignored: true });
  }

  let order = unipayOrderId ? await repository.getOrderByPaymentIntent(unipayOrderId) : null;

  if (!order && merchantOrderId) {
    order = await repository.getOrderById(merchantOrderId);

    if (order && unipayOrderId && order.payment_intent_id !== unipayOrderId) {
      await repository.updateOrderPaymentIntent(order.id, unipayOrderId);
      order = await repository.getOrderById(order.id);
    }
  }

  if (!order) {
    await repository.log("warn", "unipay_webhook_order_not_found", {
      eventId,
      unipayOrderId,
      merchantOrderId,
    });
    return NextResponse.json({ ok: true, ignored: true });
  }

  if (merchantOrderId && order.id !== merchantOrderId) {
    await repository.log("error", "unipay_webhook_order_mismatch", {
      eventId,
      orderId: order.id,
      merchantOrderId,
      unipayOrderId,
    });

    return NextResponse.json({ error: "შეკვეთის იდენტიფიკატორი არ ემთხვევა" }, { status: 400 });
  }

  const amount = getPayloadAmount(payload);
  const currency = getPayloadCurrency(payload);

  if (Number.isFinite(amount) && Math.abs(amount - Number(order.total_gel)) > 0.01) {
    await repository.log("error", "unipay_amount_mismatch", {
      orderId: order.id,
      unipayOrderId,
      eventId,
      receivedAmount: amount,
      expectedAmount: Number(order.total_gel),
    });

    return NextResponse.json({ error: "თანხა არ ემთხვევა" }, { status: 400 });
  }

  if (currency && currency !== env.UNIPAY_PRICE_CURRENCY.toUpperCase()) {
    await repository.log("error", "unipay_currency_mismatch", {
      orderId: order.id,
      unipayOrderId,
      eventId,
      receivedCurrency: currency,
      expectedCurrency: env.UNIPAY_PRICE_CURRENCY.toUpperCase(),
    });

    return NextResponse.json({ error: "ვალუტა არ ემთხვევა" }, { status: 400 });
  }

  const nextStatus = mapUniPayStatus(payload.Status);

  if (nextStatus === "paid") {
    const finalized = await repository.finalizePaidOrder(order.id);

    if (!finalized.ok) {
      await repository.log("warn", "unipay_paid_stock_unavailable", {
        orderId: order.id,
        unipayOrderId,
        eventId,
        reason: finalized.reason,
        productName: finalized.productName,
      });

      return NextResponse.json(
        {
          error:
            finalized.reason === "sold_out"
              ? "პროდუქტი აღარ არის ხელმისაწვდომი"
              : "მარაგი აღარ არის საკმარისი",
        },
        { status: 409 },
      );
    }

    if (!finalized.alreadyFinalized && finalized.order) {
      await sendOrderConfirmationNotification(repository, finalized.order);
    }
  } else if (nextStatus === "failed" && order.status !== "paid" && !order.paid_at) {
    await repository.updateOrderStatus(order.id, "failed");
  }

  return NextResponse.json({ ok: true, orderId: order.id, status: nextStatus });
}
