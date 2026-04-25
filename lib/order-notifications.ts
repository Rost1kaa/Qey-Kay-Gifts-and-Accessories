import "server-only";

import type { Repository } from "@/lib/data/repository-types";
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from "@/lib/email";
import { toAbsoluteInvoiceUrl } from "@/lib/invoices";
import type { FulfillmentStatus, OrderWithItems } from "@/lib/types";

function buildOrderEmailItems(order: OrderWithItems) {
  return order.items.map((item) => ({
    name: item.product.name_ka,
    quantity: Number(item.qty),
    unitPriceGel: Number(item.unit_price_gel),
  }));
}

async function safeLog(
  repository: Repository,
  level: "info" | "warn" | "error",
  message: string,
  context: Record<string, unknown>,
) {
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

export async function sendOrderConfirmationNotification(repository: Repository, order: OrderWithItems) {
  if (!order.invoice_number || !order.invoice_url) {
    await safeLog(repository, "warn", "order_confirmation_email_invoice_missing", {
      orderId: order.id,
      invoiceNumber: order.invoice_number,
      invoiceUrl: order.invoice_url,
    });
    return;
  }

  const emailReservation = await repository.beginOrderConfirmationEmail(order.id);
  if (!emailReservation.reserved) {
    await safeLog(repository, "info", "order_confirmation_email_already_handled", {
      orderId: order.id,
      emailStatus: emailReservation.order?.email_status,
      emailSentAt: emailReservation.order?.email_sent_at,
    });
    return;
  }

  const reservedOrder = emailReservation.order ?? order;
  if (!reservedOrder.invoice_number || !reservedOrder.invoice_url) {
    await safeLog(repository, "warn", "order_confirmation_email_invoice_missing_after_reserve", {
      orderId: reservedOrder.id,
      invoiceNumber: reservedOrder.invoice_number,
      invoiceUrl: reservedOrder.invoice_url,
    });
    await repository.markOrderConfirmationEmailSkipped(reservedOrder.id, "missing_invoice");
    return;
  }

  const recipientEmail = await resolveOrderRecipientEmail(repository, reservedOrder);

  if (!recipientEmail) {
    await safeLog(repository, "warn", "order_confirmation_email_recipient_missing", {
      orderId: reservedOrder.id,
      userId: reservedOrder.user_id,
    });
    await repository.markOrderConfirmationEmailSkipped(reservedOrder.id, "missing_recipient");
    return;
  }

  try {
    const result = await sendOrderConfirmationEmail({
      to: recipientEmail,
      orderId: reservedOrder.id,
      items: buildOrderEmailItems(reservedOrder),
      totalGel: Number(reservedOrder.total_gel),
      invoiceNumber: reservedOrder.invoice_number,
      invoiceUrl: toAbsoluteInvoiceUrl(reservedOrder.invoice_url),
    });

    if (!result.sent) {
      await safeLog(repository, "warn", "order_confirmation_email_skipped", {
        orderId: reservedOrder.id,
        reason: result.reason,
      });
      await repository.markOrderConfirmationEmailSkipped(reservedOrder.id, result.reason ?? "not_sent");
      return;
    }

    await repository.markOrderConfirmationEmailSent(reservedOrder.id, result.messageId);
    await safeLog(repository, "info", "order_confirmation_email_sent", {
      orderId: reservedOrder.id,
      messageId: result.messageId,
      invoiceNumber: reservedOrder.invoice_number,
    });
  } catch (error) {
    await safeLog(repository, "error", "order_confirmation_email_failed", {
      orderId: reservedOrder.id,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    await repository.markOrderConfirmationEmailFailed(
      reservedOrder.id,
      error instanceof Error ? error.message : "Unknown error",
    );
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
