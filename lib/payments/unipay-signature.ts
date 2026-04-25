import crypto from "node:crypto";

import type { OrderStatus } from "@/lib/types";

export interface UniPayCheckoutRequestPayload {
  Hash?: string;
  MerchantID: string;
  MerchantUser?: string;
  MerchantOrderID: string;
  OrderPrice: number | string;
  OrderCurrency: string;
  SuccessRedirectUrl: string;
  CancelRedirectUrl: string;
  CallBackUrl: string;
  Language?: string;
  OrderName?: string;
  OrderDescription?: string;
  [key: string]: unknown;
}

export interface UniPayWebhookPayload {
  MerchantOrderID?: string | number;
  Status?: string | number;
  Hash?: string;
  Amount?: number | string;
  Currency?: string;
  OrderCurrency?: string;
  UnipayOrderID?: string | number;
  UnipayOrderHashID?: string | number;
  ErrorCode?: number | string;
  ErrorMessage?: string;
  Reason?: string;
  [key: string]: unknown;
}

function createSha256(value: string) {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function computeUniPayCheckoutHash(payload: UniPayCheckoutRequestPayload, secret: string) {
  const scalarParts = Object.entries(payload)
    .filter(([key, value]) => key !== "Hash" && value !== null && value !== undefined && !Array.isArray(value) && typeof value !== "object")
    .map(([, value]) => String(value));

  return createSha256([secret, ...scalarParts].join("|"));
}

export function computeUniPaySignature(payload: UniPayWebhookPayload, secret: string) {
  const rawUnipayOrderId = payload.UnipayOrderID ?? payload.UnipayOrderHashID;
  const unipayOrderId =
    typeof rawUnipayOrderId === "string" || typeof rawUnipayOrderId === "number" ? String(rawUnipayOrderId) : "";
  const merchantOrderId =
    typeof payload.MerchantOrderID === "string" || typeof payload.MerchantOrderID === "number"
      ? String(payload.MerchantOrderID)
      : "";
  const status = typeof payload.Status === "string" || typeof payload.Status === "number" ? String(payload.Status) : "";

  return createSha256([unipayOrderId, merchantOrderId, status, secret].join("|"));
}

export function verifyUniPaySignature(options: {
  payload: UniPayWebhookPayload;
  providedSignature?: string | null;
  secret: string;
}) {
  const provided = (options.providedSignature ?? options.payload.Hash ?? "").trim().toLowerCase();
  if (!provided) {
    return false;
  }

  const expected = computeUniPaySignature(options.payload, options.secret).toLowerCase();
  const providedBuffer = Buffer.from(provided, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

export function mapUniPayStatus(status: string | number | undefined): OrderStatus {
  const normalized =
    typeof status === "number"
      ? String(status)
      : typeof status === "string"
        ? status.trim().toLowerCase()
        : "";

  if (["3", "success", "paid", "confirmed", "complete", "completed", "refunded", "partial_refunded"].includes(normalized)) {
    return "paid";
  }

  if (["13", "22", "23", "failed", "error", "invalid", "declined", "canceled", "cancelled", "incomplete", "incomplete_bank"].includes(normalized)) {
    return "failed";
  }

  return "pending_payment";
}

export function getUniPayEventId(payload: UniPayWebhookPayload) {
  const rawUnipayOrderId = payload.UnipayOrderID ?? payload.UnipayOrderHashID;
  const unipayOrderId =
    typeof rawUnipayOrderId === "string" || typeof rawUnipayOrderId === "number" ? String(rawUnipayOrderId) : "";
  const merchantOrderId =
    typeof payload.MerchantOrderID === "string" || typeof payload.MerchantOrderID === "number"
      ? String(payload.MerchantOrderID)
      : "";
  const status = typeof payload.Status === "string" || typeof payload.Status === "number" ? String(payload.Status) : "";
  const errorCode =
    typeof payload.ErrorCode === "string" || typeof payload.ErrorCode === "number"
      ? String(payload.ErrorCode)
      : "";

  return (
    (unipayOrderId && `${unipayOrderId}:${status || errorCode || "unknown"}`) ||
    (merchantOrderId && `${merchantOrderId}:${status || errorCode || "unknown"}`) ||
    createSha256(JSON.stringify(payload))
  );
}
