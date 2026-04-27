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

async function safeLog(repository: Repository, level: "warn" | "error", message: string, context: Record<string, unknown>) {
  try {
    await repository.log(level, message, context);
  } catch (logError) {
    console.error(`Failed to write app log for ${message}`, logError);
  }
}

async function resolveOrderRecipientEmail(repository: Repository, order: OrderWithItems) {
  if (!order.user_id) {
    return null;
  }

  const profile = await repository.getProfileByUserId(order.user_id);
  return profile?.email?.trim() || null;
}

export interface OrderConfirmationNotificationResult {
  sent: boolean;
  skipped: boolean;
  failed: boolean;
  reason?: string;
  error?: string;
}

export async function sendOrderConfirmationNotification(
  repository: Repository,
  order: OrderWithItems,
): Promise<OrderConfirmationNotificationResult> {
  const recipientEmail = await resolveOrderRecipientEmail(repository, order);

  if (!recipientEmail) {
    await safeLog(repository, "warn", "order_confirmation_email_recipient_missing", {
      orderId: order.id,
      userId: order.user_id,
    });
    return { sent: false, skipped: true, failed: false, reason: "missing_recipient" };
  }

  try {
    const result = await sendOrderConfirmationEmail({
      to: recipientEmail,
      orderId: order.id,
      items: buildOrderEmailItems(order),
      totalGel: Number(order.total_gel),
      invoiceUrl: order.invoice_url ?? undefined,
    });

    if (!result.sent) {
      await safeLog(repository, "warn", "order_confirmation_email_skipped", {
        orderId: order.id,
        reason: result.reason,
      });
      return { sent: false, skipped: true, failed: false, reason: result.reason };
    }

    return { sent: true, skipped: false, failed: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await safeLog(repository, "error", "order_confirmation_email_failed", {
      orderId: order.id,
      message,
    });
    return { sent: false, skipped: false, failed: true, error: message };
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
