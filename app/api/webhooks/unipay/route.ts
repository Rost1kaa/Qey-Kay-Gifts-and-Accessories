import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import type { Repository } from "@/lib/data/repository-types";
import { env } from "@/lib/env";
import { generateAndStoreInvoice } from "@/lib/invoice";
import { sendOrderConfirmationNotification } from "@/lib/order-notifications";
import { getUniPayEventId, mapUniPayStatus, verifyUniPaySignature, type UniPayWebhookPayload } from "@/lib/payments/unipay-signature";

export const runtime = "nodejs";

// ─── Utilities ────────────────────────────────────────────────────────────────

function summarizeHeaders(headers: Headers) {
  const summary: Record<string, string> = {};
  headers.forEach((value, key) => { summary[key] = value; });
  return summary;
}

function truncateText(value: string, maxLength = 4000) {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength)}...[truncated]`;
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
  return typeof payload.Amount === "number" ? payload.Amount : Number(payload.Amount);
}

function getPayloadCurrency(payload: UniPayWebhookPayload) {
  if (typeof payload.OrderCurrency === "string") return payload.OrderCurrency.toUpperCase();
  if (typeof payload.Currency === "string") return payload.Currency.toUpperCase();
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

// ─── POST Handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  // ── DIAGNOSTIC: always the very first log line — proves webhook arrived ───
  console.log("WEBHOOK_RECEIVED", new Date().toISOString(), request.url)

  const repository = getRepository();
  const headersSummary = summarizeHeaders(request.headers);
  const rawBody = await request.text();
  const trimmedBody = rawBody.trim();

  // ── STEP 1: Log raw incoming body ──────────────────────────────────────────
  console.log("[unipay_webhook] RECEIVED — raw body:", rawBody);
  console.log("[unipay_webhook] RECEIVED — headers:", JSON.stringify(headersSummary));

  // ── STEP 2: Parse JSON ─────────────────────────────────────────────────────
  let payload: UniPayWebhookPayload = {};

  if (trimmedBody) {
    try {
      payload = JSON.parse(trimmedBody) as UniPayWebhookPayload;
      console.log("[unipay_webhook] Parsed payload:", JSON.stringify(payload));
    } catch (error) {
      await safeRepositoryLog(repository, "warn", "unipay_webhook_invalid_json", {
        headers: headersSummary,
        rawBody: truncateText(trimmedBody),
        error: error instanceof Error ? error.message : "Unknown error",
      });
      console.warn("[unipay_webhook] Invalid JSON body, ignoring.");
      return ok({ logged: true, ignored: true, reason: "invalid_json" });
    }
  }

  await safeRepositoryLog(repository, "info", "unipay_webhook_received", {
    headers: headersSummary,
    rawBody: truncateText(trimmedBody),
    parsedBody: payload,
  });

  // ── Signature verification ─────────────────────────────────────────────────
  const webhookSecret = env.UNIPAY_WEBHOOK_SECRET;
  if (webhookSecret && trimmedBody) {
    const isValid = verifyUniPaySignature({
      payload,
      providedSignature: payload.Hash ?? null,
      secret: webhookSecret,
    });

    if (!isValid) {
      const providedHash = String(payload.Hash ?? "").slice(0, 16);
      console.warn(`[unipay_webhook] INVALID_SIGNATURE: providedHash(first16)=${providedHash} MerchantOrderID=${payload.MerchantOrderID} UnipayOrderID=${payload.UnipayOrderID} Status=${payload.Status}`);
      await safeRepositoryLog(repository, "warn", "unipay_webhook_invalid_signature", {
        headers: headersSummary,
        parsedBody: payload,
      });
      return ok({ ignored: true, reason: "invalid_signature" });
    }
    console.log("[unipay_webhook] Signature verified OK.");
  } else {
    console.log("[unipay_webhook] Signature check skipped (no secret configured or empty body).");
  }

  try {
    // ── Idempotency: deduplicate by event ID ──────────────────────────────────
    const eventId = getUniPayEventId(payload);
    console.log(`[unipay_webhook] Event ID: ${eventId}`);

    const inserted = await repository.insertPaymentEvent({
      provider: "unipay",
      event_id: eventId,
      payload_json: payload,
    });

    if (!inserted.inserted) {
      console.log(`[unipay_webhook] Duplicate event ${eventId}, returning 200.`);
      return ok({ duplicate: true, eventId });
    }

    // ── STEP 2 (continued): Identify the order ────────────────────────────────
    const unipayOrderId = getUnipayOrderId(payload);
    const merchantOrderId = getMerchantOrderId(payload);

    console.log(`[unipay_webhook] unipayOrderId=${unipayOrderId} merchantOrderId=${merchantOrderId}`);

    if (!unipayOrderId && !merchantOrderId) {
      await safeRepositoryLog(repository, "warn", "unipay_webhook_missing_order_identifiers", {
        eventId,
        parsedBody: payload,
      });
      console.warn("[unipay_webhook] No order identifiers found in payload.");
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
        eventId, unipayOrderId, merchantOrderId, parsedBody: payload,
      });
      console.warn(`[unipay_webhook] Order not found (unipayOrderId=${unipayOrderId}, merchantOrderId=${merchantOrderId}).`);
      return ok({ ignored: true, eventId, reason: "order_not_found" });
    }

    console.log(`[unipay_webhook] Found order: ${order.id}, status=${order.status}, payment_status=${order.payment_status}`);

    if (merchantOrderId && order.id !== merchantOrderId) {
      await safeRepositoryLog(repository, "error", "unipay_webhook_order_mismatch", {
        eventId, orderId: order.id, merchantOrderId, unipayOrderId, parsedBody: payload,
      });
      return ok({ ignored: true, eventId, orderId: order.id, reason: "order_mismatch" });
    }

    // ── STEP 3: Verify payment is successful ───────────────────────────────────
    const nextStatus = mapUniPayStatus(payload.Status);
    console.log(`[unipay_webhook] Mapped UniPay status "${payload.Status}" → "${nextStatus}"`);

    // ── Amount / currency sanity checks ───────────────────────────────────────
    const amount = getPayloadAmount(payload);
    const currency = getPayloadCurrency(payload);

    if (Number.isFinite(amount) && Math.abs(amount - Number(order.total_gel)) > 0.01) {
      await safeRepositoryLog(repository, "warn", "unipay_amount_mismatch", {
        orderId: order.id, unipayOrderId, eventId,
        receivedAmount: amount, expectedAmount: Number(order.total_gel), parsedBody: payload,
      });
      // Non-fatal: UniPay may send amounts in tetri or with rounding differences — log and continue.
      console.warn(`[unipay_webhook] AMOUNT_MISMATCH (non-fatal): received=${amount} expected=${order.total_gel} — continuing`);
    }

    if (currency && currency !== env.UNIPAY_PRICE_CURRENCY.toUpperCase()) {
      await safeRepositoryLog(repository, "warn", "unipay_currency_mismatch", {
        orderId: order.id, unipayOrderId, eventId,
        receivedCurrency: currency, expectedCurrency: env.UNIPAY_PRICE_CURRENCY.toUpperCase(),
        parsedBody: payload,
      });
      // Non-fatal: log and continue rather than silently drop a confirmed payment.
      console.warn(`[unipay_webhook] CURRENCY_MISMATCH (non-fatal): received=${currency} expected=${env.UNIPAY_PRICE_CURRENCY} — continuing`);
    }

    // ── STEP 4: Early idempotency guard — inventory already deducted ───────────
    if (nextStatus === "paid" && order.inventory_deducted_at) {
      console.log(`[unipay_webhook] Order ${order.id} already finalized (inventory_deducted_at=${order.inventory_deducted_at}), returning 200.`);
      await safeRepositoryLog(repository, "info", "unipay_webhook_already_finalized", {
        orderId: order.id, eventId, inventoryDeductedAt: order.inventory_deducted_at,
      });
      return ok({ orderId: order.id, status: nextStatus, eventId, alreadyFinalized: true });
    }

    if (nextStatus === "paid") {
      // ── STEPS 5 & 6: Finalize order (status→paid, inventory deducted, inventory_deducted_at set) ──
      console.log(`[unipay_webhook] Calling finalizePaidOrder for order ${order.id}`);
      const finalized = await repository.finalizePaidOrder(order.id);

      let alreadyFinalized = false;

      if (!finalized.ok) {
        const isStockRelated = ["sold_out", "insufficient_stock", "concurrency_conflict"].includes(finalized.reason ?? "");

        if (!isStockRelated) {
          // Truly unrecoverable (e.g. missing_order).
          await safeRepositoryLog(repository, "warn", "unipay_paid_finalize_failed", {
            orderId: order.id, unipayOrderId, eventId, reason: finalized.reason, productName: finalized.productName,
          });
          console.warn(`[unipay_webhook] finalizePaidOrder unrecoverable: reason=${finalized.reason}, product=${finalized.productName}`);
          return ok({ ignored: true, eventId, orderId: order.id, reason: finalized.reason ?? "finalize_failed" });
        }

        // UniPay confirmed payment but stock check failed — force-mark order as paid and continue.
        // Stock deduction (Step 6 below) will clamp to 0.
        console.warn(`[unipay_webhook] STOCK_ISSUE_FORCE_PAID: reason=${finalized.reason} product=${finalized.productName ?? "?"} order=${order.id}`);
        await safeRepositoryLog(repository, "warn", "unipay_stock_issue_force_paid", {
          orderId: order.id, unipayOrderId, eventId, reason: finalized.reason, productName: finalized.productName,
        });
        try {
          await repository.markOrderPaid(order.id);
          console.log(`[unipay_webhook] markOrderPaid (force) succeeded for ${order.id}`);
        } catch (forceErr) {
          console.error("[unipay_webhook] markOrderPaid (force) failed:", forceErr);
        }
        // alreadyFinalized stays false → email will be sent below
      } else {
        alreadyFinalized = finalized.alreadyFinalized;
        if (alreadyFinalized) {
          console.log(`[unipay_webhook] Order ${order.id} was already finalized (detected by finalizePaidOrder).`);
        } else {
          console.log(`[unipay_webhook] Order ${order.id} finalized: status=paid, inventory deducted.`);
        }
      }

      // ── STEP 5 (cont.): Save payment_metadata ────────────────────────────────
      console.log(`[unipay_webhook] Saving payment_metadata for order ${order.id}`);
      try {
        await repository.saveOrderPaymentMetadata(order.id, payload as Record<string, unknown>);
        console.log(`[unipay_webhook] payment_metadata saved.`);
      } catch (metaError) {
        console.error("[unipay_webhook] Failed to save payment_metadata (non-fatal):", metaError);
        await safeRepositoryLog(repository, "warn", "unipay_webhook_payment_metadata_save_failed", {
          orderId: order.id, error: metaError instanceof Error ? metaError.message : "Unknown",
        });
      }

      const finalizedOrder = (finalized.ok ? finalized.order : null) ?? await repository.getOrderById(order.id);
      if (!finalizedOrder) {
        console.error(`[unipay_webhook] Could not reload order ${order.id} after finalization.`);
        return ok({ orderId: order.id, status: nextStatus, eventId });
      }

      // ── STEP 6: Deduct inventory (idempotent — guard on inventory_deducted_at) ─
      if (finalizedOrder.inventory_deducted_at) {
        console.log("STOCK_ALREADY_DEDUCTED", {
          orderId: order.id,
          inventory_deducted_at: finalizedOrder.inventory_deducted_at,
        });
      } else {
        const itemsForLog = finalizedOrder.items.map((i) => ({
          productId: i.product_id,
          qty: Number(i.qty),
        }));
        console.log("STOCK_DEDUCT_START", { orderId: order.id, items: itemsForLog });

        try {
          const deducted = await repository.deductInventoryForOrder(order.id);
          console.log("STOCK_DEDUCT_RESULT", { orderId: order.id, deducted });
          await safeRepositoryLog(repository, "info", "unipay_webhook_inventory_deducted", {
            orderId: order.id,
            deducted,
          });
        } catch (stockError) {
          const stockErrMsg = stockError instanceof Error ? stockError.message : String(stockError);
          console.error("STOCK_DEDUCT_ERROR", { orderId: order.id, error: stockErrMsg });
          await safeRepositoryLog(repository, "error", "unipay_webhook_inventory_deduct_failed", {
            orderId: order.id,
            error: stockErrMsg,
          });
          // Non-fatal: order is paid, stock deduction failure must not block the response
        }
      }

      // ── STEP 7: Generate invoice (idempotent — skip if already exists) ────────
      let orderWithInvoice = finalizedOrder;

      if (!finalizedOrder.invoice_number) {
        console.log(`[unipay_webhook] Generating invoice for order ${order.id}`);
        try {
          const invoiceResult = await generateAndStoreInvoice(finalizedOrder);

          await repository.saveOrderInvoice(order.id, {
            invoice_number: invoiceResult.invoiceNumber,
            invoice_url: invoiceResult.invoiceUrl,
            invoice_generated_at: invoiceResult.invoiceGeneratedAt,
          });

          console.log(`[unipay_webhook] Invoice saved: ${invoiceResult.invoiceNumber} → ${invoiceResult.invoiceUrl}`);
          // Rebuild order object in memory with invoice fields so the email gets the URL
          orderWithInvoice = {
            ...finalizedOrder,
            invoice_number: invoiceResult.invoiceNumber,
            invoice_url: invoiceResult.invoiceUrl,
            invoice_generated_at: invoiceResult.invoiceGeneratedAt,
          };
        } catch (invoiceError) {
          console.error("[unipay_webhook] Invoice generation failed (non-fatal, email will proceed without link):", invoiceError);
          await safeRepositoryLog(repository, "error", "unipay_webhook_invoice_failed", {
            orderId: order.id,
            error: invoiceError instanceof Error ? invoiceError.message : "Unknown",
          });
        }
      } else {
        console.log(`[unipay_webhook] Invoice already exists: ${finalizedOrder.invoice_number} — skipping.`);
        orderWithInvoice = finalizedOrder;
      }

      // ── STEP 8: Send confirmation email ──────────────────────────────────────
      if (!alreadyFinalized) {
        console.log(`[unipay_webhook] Sending order confirmation email for order ${order.id}`);

        try {
          await repository.updateOrderEmailStatus(order.id, { email_status: "sending" });
        } catch { /* non-fatal */ }

        try {
          const emailResult = await sendOrderConfirmationNotification(repository, orderWithInvoice);
          console.log(`[unipay_webhook] Email result:`, emailResult);

          if (emailResult.sent) {
            await repository.updateOrderEmailStatus(order.id, {
              email_status: "sent",
              email_sent_at: new Date().toISOString(),
              email_error: null,
            });
            console.log(`[unipay_webhook] Email sent successfully.`);
          } else if (emailResult.skipped) {
            await repository.updateOrderEmailStatus(order.id, {
              email_status: "skipped",
              email_error: emailResult.reason ?? null,
            });
            console.log(`[unipay_webhook] Email skipped: reason=${emailResult.reason}`);
          } else if (emailResult.failed) {
            await repository.updateOrderEmailStatus(order.id, {
              email_status: "failed",
              email_error: emailResult.error ?? "Unknown error",
            });
            console.error(`[unipay_webhook] Email failed: ${emailResult.error}`);
          }
        } catch (emailError) {
          const errorMessage = emailError instanceof Error ? emailError.message : "Unknown error";
          console.error("[unipay_webhook] Email send threw exception (non-fatal):", emailError);
          try {
            await repository.updateOrderEmailStatus(order.id, {
              email_status: "failed",
              email_error: errorMessage,
            });
          } catch { /* non-fatal */ }
        }
      } else {
        console.log(`[unipay_webhook] Skipping email — order was already finalized before this event (alreadyFinalized=true).`);
      }

    } else if (nextStatus === "failed" && order.status !== "paid" && !order.paid_at) {
      console.log(`[unipay_webhook] Marking order ${order.id} as failed.`);
      await repository.updateOrderStatus(order.id, "failed");
      try {
        await repository.saveOrderPaymentMetadata(order.id, payload as Record<string, unknown>);
      } catch { /* non-fatal */ }
    } else {
      console.log(`[unipay_webhook] No action taken: nextStatus=${nextStatus}, order.status=${order.status}`);
    }

    // ── STEP 9: Always return 200 ─────────────────────────────────────────────
    console.log(`[unipay_webhook] Done. Returning 200 for order ${order.id}.`);
    return ok({ orderId: order.id, status: nextStatus, eventId });

  } catch (error) {
    await safeRepositoryLog(repository, "error", "unipay_webhook_processing_failed", {
      headers: headersSummary,
      rawBody: truncateText(trimmedBody),
      parsedBody: payload,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    console.error("[unipay_webhook] Unhandled error (returning 200 to prevent UniPay retries):", error);
    return ok({ logged: true, ignored: true, reason: "processing_failed" });
  }
}
