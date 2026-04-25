import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import type { Repository } from "@/lib/data/repository-types";
import { env } from "@/lib/env";
import { ensureOrderInvoice } from "@/lib/invoices";
import { sendOrderConfirmationNotification } from "@/lib/order-notifications";
import { getUniPayEventId, mapUniPayStatus, verifyUniPaySignature, type UniPayWebhookPayload } from "@/lib/payments/unipay-signature";

export const runtime = "nodejs";

function summarizeHeaders(headers: Headers) {
  const summary: Record<string, string> = {};
  const redactedHeaders = new Set(["authorization", "cookie", "set-cookie"]);

  headers.forEach((value, key) => {
    summary[key] = redactedHeaders.has(key.toLowerCase()) ? "[redacted]" : value;
  });

  return summary;
}

function truncateText(value: string, maxLength = 4000) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength)}...[truncated]`;
}

function getMerchantOrderId(payload: UniPayWebhookPayload) {
  return typeof payload.MerchantOrderID === "string" || typeof payload.MerchantOrderID === "number"
    ? String(payload.MerchantOrderID)
    : "";
}

function getUnipayOrderId(payload: UniPayWebhookPayload) {
  return typeof payload.UnipayOrderID === "string" || typeof payload.UnipayOrderID === "number"
    ? String(payload.UnipayOrderID)
    : "";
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

function sanitizePayload(payload: UniPayWebhookPayload) {
  const safePayload = { ...payload };
  delete safePayload.Hash;
  return safePayload;
}

function getSafePaymentMetadata(payload: UniPayWebhookPayload, eventId: string) {
  const amount = getPayloadAmount(payload);
  const metadata: Record<string, unknown> = {
    provider: "unipay",
    event_id: eventId,
    merchant_order_id: getMerchantOrderId(payload) || null,
    unipay_order_id: getUnipayOrderId(payload) || null,
    status: typeof payload.Status === "string" || typeof payload.Status === "number" ? String(payload.Status) : null,
    amount: Number.isFinite(amount) ? amount : null,
    currency: getPayloadCurrency(payload) || null,
    error_code:
      typeof payload.ErrorCode === "string" || typeof payload.ErrorCode === "number" ? String(payload.ErrorCode) : null,
    error_message: typeof payload.ErrorMessage === "string" ? payload.ErrorMessage.slice(0, 500) : null,
    reason: typeof payload.Reason === "string" ? payload.Reason.slice(0, 500) : null,
  };

  return Object.fromEntries(Object.entries(metadata).filter(([, value]) => value !== null && value !== ""));
}

async function runPaidOrderSideEffects(repository: Repository, orderId: string, eventId: string) {
  try {
    const order = await repository.getOrderById(orderId);
    if (!order) {
      return;
    }

    const invoiceResult = await ensureOrderInvoice(repository, order);
    if (!invoiceResult.invoiceReady) {
      await safeRepositoryLog(repository, "warn", "paid_order_invoice_not_ready", {
        orderId,
        eventId,
      });
      return;
    }

    await sendOrderConfirmationNotification(repository, invoiceResult.order);
  } catch (error) {
    await safeRepositoryLog(repository, "error", "paid_order_side_effects_failed", {
      orderId,
      eventId,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

async function safeRepositoryLog(
  repository: Repository,
  level: "info" | "warn" | "error",
  message: string,
  context: Record<string, unknown>,
) {
  try {
    await repository.log(level, message, context);
  } catch (error) {
    console.error("unipay_webhook_log_failed", {
      level,
      message,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

function ok(body: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: true, ...body });
}

export async function POST(request: Request) {
  const repository = getRepository();
  const headersSummary = summarizeHeaders(request.headers);
  const rawBody = await request.text();
  const trimmedBody = rawBody.trim();

  console.info("unipay_webhook_received", {
    headers: headersSummary,
    rawBodyLength: trimmedBody.length,
  });

  let payload: UniPayWebhookPayload = {};

  if (trimmedBody) {
    try {
      payload = JSON.parse(trimmedBody) as UniPayWebhookPayload;
    } catch (error) {
      await safeRepositoryLog(repository, "warn", "unipay_webhook_invalid_json", {
        headers: headersSummary,
        rawBody: truncateText(trimmedBody),
        error: error instanceof Error ? error.message : "Unknown error",
      });

      return ok({ logged: true, ignored: true, reason: "invalid_json" });
    }
  }

  await safeRepositoryLog(repository, "info", "unipay_webhook_received", {
    headers: headersSummary,
    rawBodyLength: trimmedBody.length,
    parsedBody: sanitizePayload(payload),
  });

  const webhookSecret = env.UNIPAY_WEBHOOK_SECRET;
  if (webhookSecret && trimmedBody) {
    const isValid = verifyUniPaySignature({
      payload,
      providedSignature: payload.Hash ?? null,
      secret: webhookSecret,
    });

    if (!isValid) {
      console.warn("unipay_webhook_invalid_signature", { headers: headersSummary });
      await safeRepositoryLog(repository, "warn", "unipay_webhook_invalid_signature", {
        headers: headersSummary,
        parsedBody: sanitizePayload(payload),
      });
      return ok({ ignored: true, reason: "invalid_signature" });
    }
  }

  try {
    const eventId = getUniPayEventId(payload);
    const inserted = await repository.insertPaymentEvent({
      provider: "unipay",
      event_id: eventId,
      payload_json: payload,
    });

    const duplicateEvent = !inserted.inserted;
    if (duplicateEvent) {
      await safeRepositoryLog(repository, "info", "unipay_webhook_duplicate_event", {
        eventId,
        parsedBody: sanitizePayload(payload),
      });
    }

    const unipayOrderId = getUnipayOrderId(payload);
    const merchantOrderId = getMerchantOrderId(payload);

    if (!unipayOrderId && !merchantOrderId) {
      await safeRepositoryLog(repository, "warn", "unipay_webhook_missing_order_identifiers", {
        eventId,
        parsedBody: sanitizePayload(payload),
      });
      return ok({ ignored: true, eventId, reason: "missing_order_identifiers" });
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
      await safeRepositoryLog(repository, "warn", "unipay_webhook_order_not_found", {
        eventId,
        unipayOrderId,
        merchantOrderId,
        parsedBody: sanitizePayload(payload),
      });
      return ok({ ignored: true, eventId, reason: "order_not_found" });
    }

    if (merchantOrderId && order.id !== merchantOrderId) {
      await safeRepositoryLog(repository, "error", "unipay_webhook_order_mismatch", {
        eventId,
        orderId: order.id,
        merchantOrderId,
        unipayOrderId,
        parsedBody: sanitizePayload(payload),
      });

      return ok({ ignored: true, eventId, orderId: order.id, reason: "order_mismatch" });
    }

    const amount = getPayloadAmount(payload);
    const currency = getPayloadCurrency(payload);

    if (Number.isFinite(amount) && Math.abs(amount - Number(order.total_gel)) > 0.01) {
      await safeRepositoryLog(repository, "error", "unipay_amount_mismatch", {
        orderId: order.id,
        unipayOrderId,
        eventId,
        receivedAmount: amount,
        expectedAmount: Number(order.total_gel),
        parsedBody: sanitizePayload(payload),
      });

      return ok({ ignored: true, eventId, orderId: order.id, reason: "amount_mismatch" });
    }

    if (currency && currency !== env.UNIPAY_PRICE_CURRENCY.toUpperCase()) {
      await safeRepositoryLog(repository, "error", "unipay_currency_mismatch", {
        orderId: order.id,
        unipayOrderId,
        eventId,
        receivedCurrency: currency,
        expectedCurrency: env.UNIPAY_PRICE_CURRENCY.toUpperCase(),
        parsedBody: sanitizePayload(payload),
      });

      return ok({ ignored: true, eventId, orderId: order.id, reason: "currency_mismatch" });
    }

    const nextStatus = mapUniPayStatus(payload.Status);

    if (nextStatus === "paid") {
      const finalized = await repository.finalizePaidOrder(order.id, {
        paymentMetadata: getSafePaymentMetadata(payload, eventId),
      });

      if (!finalized.ok) {
        await safeRepositoryLog(repository, "warn", "unipay_paid_stock_unavailable", {
          orderId: order.id,
          unipayOrderId,
          eventId,
          reason: finalized.reason,
          productName: finalized.productName,
        });

        return ok({ ignored: true, eventId, orderId: order.id, reason: finalized.reason ?? "stock_unavailable" });
      }

      if (finalized.order) {
        await runPaidOrderSideEffects(repository, finalized.order.id, eventId);
      }
    } else if (nextStatus === "failed" && order.status !== "paid" && !order.paid_at) {
      await repository.updateOrderStatus(order.id, "failed");
    }

    return ok({ orderId: order.id, status: nextStatus, eventId, duplicate: duplicateEvent });
  } catch (error) {
    await safeRepositoryLog(repository, "error", "unipay_webhook_processing_failed", {
      headers: headersSummary,
      rawBodyLength: trimmedBody.length,
      parsedBody: sanitizePayload(payload),
      error: error instanceof Error ? error.message : "Unknown error",
    });

    console.error("unipay_webhook_processing_failed", error);

    return ok({ logged: true, ignored: true, reason: "processing_failed" });
  }
}
