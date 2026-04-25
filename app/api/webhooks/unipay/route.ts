import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import type { Repository } from "@/lib/data/repository-types";
import { env } from "@/lib/env";
import { sendOrderConfirmationNotification } from "@/lib/order-notifications";
import { getUniPayEventId, mapUniPayStatus, verifyUniPaySignature, type UniPayWebhookPayload } from "@/lib/payments/unipay-signature";

export const runtime = "nodejs";

function summarizeHeaders(headers: Headers) {
  const summary: Record<string, string> = {};

  headers.forEach((value, key) => {
    summary[key] = value;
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
  const rawValue = payload.UnipayOrderID ?? payload.UnipayOrderHashID;
  return typeof rawValue === "string" || typeof rawValue === "number" ? String(rawValue) : "";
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

  console.log("UNIPAY WEBHOOK BODY:", rawBody);
  console.log("UNIPAY WEBHOOK HEADERS:", headersSummary);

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
    rawBody: truncateText(trimmedBody),
    parsedBody: payload,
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
        parsedBody: payload,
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

    if (!inserted.inserted) {
      await safeRepositoryLog(repository, "info", "unipay_webhook_duplicate_event_processing_idempotently", {
        eventId,
        parsedBody: payload,
      });
    }

    const unipayOrderId = getUnipayOrderId(payload);
    const merchantOrderId = getMerchantOrderId(payload);

    if (!unipayOrderId && !merchantOrderId) {
      await safeRepositoryLog(repository, "warn", "unipay_webhook_missing_order_identifiers", {
        eventId,
        parsedBody: payload,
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
        parsedBody: payload,
      });
      return ok({ ignored: true, eventId, reason: "order_not_found" });
    }

    if (merchantOrderId && order.id !== merchantOrderId) {
      await safeRepositoryLog(repository, "error", "unipay_webhook_order_mismatch", {
        eventId,
        orderId: order.id,
        merchantOrderId,
        unipayOrderId,
        parsedBody: payload,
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
        parsedBody: payload,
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
        parsedBody: payload,
      });

      return ok({ ignored: true, eventId, orderId: order.id, reason: "currency_mismatch" });
    }

    const nextStatus = mapUniPayStatus(payload.Status);
    await repository.saveOrderPaymentMetadata(order.id, nextStatus === "paid" ? "paid" : nextStatus, payload);

    if (nextStatus === "paid") {
      const finalized = await repository.finalizePaidOrder(order.id);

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
        const invoiceResult = await repository.ensureOrderInvoice(order.id);

        if (!invoiceResult.ok) {
          await repository.updateOrderEmailStatus(order.id, {
            status: "failed",
            error: `invoice_generation_failed: ${invoiceResult.error ?? "unknown"}`,
          });
          await safeRepositoryLog(repository, "error", "unipay_invoice_generation_failed", {
            orderId: order.id,
            eventId,
            reason: invoiceResult.error,
          });
        } else {
          await safeRepositoryLog(repository, "info", "unipay_invoice_ready", {
            orderId: order.id,
            eventId,
            generated: invoiceResult.generated,
            invoiceNumber: invoiceResult.order?.invoice_number,
            invoiceUrl: invoiceResult.order?.invoice_url,
          });

          const orderForEmail = invoiceResult.order ?? finalized.order;

          if (orderForEmail.email_status === "sent") {
            await safeRepositoryLog(repository, "info", "unipay_confirmation_email_already_sent", {
              orderId: order.id,
              eventId,
            });
          } else {
            await sendOrderConfirmationNotification(repository, orderForEmail);
          }
        }
      }
    } else if (nextStatus === "failed" && order.status !== "paid" && !order.paid_at) {
      await repository.updateOrderStatus(order.id, "failed");
      await repository.saveOrderPaymentMetadata(order.id, "failed", payload);
    }

    return ok({ orderId: order.id, status: nextStatus, eventId });
  } catch (error) {
    await safeRepositoryLog(repository, "error", "unipay_webhook_processing_failed", {
      headers: headersSummary,
      rawBody: truncateText(trimmedBody),
      parsedBody: payload,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    console.error("unipay_webhook_processing_failed", error);

    return ok({ logged: true, ignored: true, reason: "processing_failed" });
  }
}
