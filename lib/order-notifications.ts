import "server-only";

import type { Repository } from "@/lib/data/repository-types";
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from "@/lib/email";
import type { FulfillmentStatus, OrderWithItems } from "@/lib/types";

function buildOrderEmailItems(order: OrderWithItems) {
  return order.items.map((item) => ({
    name: item.product.name_ka,
    quantity: Number(item.qty),
    unitPriceGel: Number(item.unit_price_gel),
  }));
}

async function safeLog(repository: Repository, level: "info" | "warn" | "error", message: string, context: Record<string, unknown>) {
  try {
    await repository.log(level, message, context);
  } catch (logError) {
    console.error(`Failed to write app log for ${message}`, logError);
  }
}

async function safeUpdateEmailStatus(
  repository: Repository,
  orderId: string,
  input: Parameters<Repository["updateOrderEmailStatus"]>[1],
) {
  try {
    await repository.updateOrderEmailStatus(orderId, input);
  } catch (error) {
    await safeLog(repository, "error", "order_email_status_update_failed", {
      orderId,
      status: input.status,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

async function resolveOrderRecipientEmail(repository: Repository, order: OrderWithItems) {
  if (!order.user_id) {
    return null;
  }

  const profile = await repository.getProfileByUserId(order.user_id);
  return profile?.email?.trim() || null;
}

export async function sendOrderConfirmationNotification(repository: Repository, order: OrderWithItems) {
  const recipientEmail = await resolveOrderRecipientEmail(repository, order);

  if (!recipientEmail) {
    await safeUpdateEmailStatus(repository, order.id, {
      status: "failed",
      error: "missing_recipient",
    });
    await safeLog(repository, "warn", "order_confirmation_email_recipient_missing", {
      orderId: order.id,
      userId: order.user_id,
    });
    return;
  }

  try {
    const result = await sendOrderConfirmationEmail({
      to: recipientEmail,
      orderId: order.id,
      items: buildOrderEmailItems(order),
      totalGel: Number(order.total_gel),
      invoiceNumber: order.invoice_number,
      invoiceUrl: order.invoice_url,
    });

    if (!result.sent) {
      await safeUpdateEmailStatus(repository, order.id, {
        status: result.skipped ? "skipped" : "failed",
        error: result.reason ?? "email_not_sent",
      });
      await safeLog(repository, "warn", "order_confirmation_email_skipped", {
        orderId: order.id,
        reason: result.reason,
        invoiceNumber: order.invoice_number,
        invoiceUrl: order.invoice_url,
      });
      return;
    }

    await safeUpdateEmailStatus(repository, order.id, {
      status: "sent",
      sentAt: new Date().toISOString(),
      error: null,
    });

    await safeLog(repository, "info", "order_confirmation_email_sent", {
      orderId: order.id,
      messageId: result.messageId,
      invoiceNumber: order.invoice_number,
    });
  } catch (error) {
    await safeUpdateEmailStatus(repository, order.id, {
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    await safeLog(repository, "error", "order_confirmation_email_failed", {
      orderId: order.id,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function sendOrderStatusNotification(
  repository: Repository,
  order: OrderWithItems,
  fulfillmentStatus: FulfillmentStatus,
) {
  const recipientEmail = await resolveOrderRecipientEmail(repository, order);

  if (!recipientEmail) {
    await safeLog(repository, "warn", "order_status_email_recipient_missing", {
      orderId: order.id,
      userId: order.user_id,
      fulfillmentStatus,
    });
    return;
  }

  try {
    const result = await sendOrderStatusEmail({
      to: recipientEmail,
      orderId: order.id,
      items: buildOrderEmailItems(order),
      totalGel: Number(order.total_gel),
      fulfillmentStatus,
    });

    if (!result.sent) {
      await safeLog(repository, "warn", "order_status_email_skipped", {
        orderId: order.id,
        fulfillmentStatus,
        reason: result.reason,
      });
    }
  } catch (error) {
    await safeLog(repository, "error", "order_status_email_failed", {
      orderId: order.id,
      fulfillmentStatus,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
