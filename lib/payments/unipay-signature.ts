import crypto from "node:crypto";

export interface UniPayWebhookPayload {
  app_id?: string;
  invoice_id?: string;
  order_id?: string;
  status?: string;
  price_amount?: number | string;
  price_currency?: string;
  signature?: string;
  ipn_id?: string;
  [key: string]: unknown;
}

export function buildUniPaySignaturePayload(payload: UniPayWebhookPayload) {
  const keys = Object.keys(payload)
    .filter((key) => key !== "signature")
    .sort();

  return keys
    .map((key) => {
      const value = payload[key];
      if (value === null || value === undefined) {
        return "";
      }
      if (typeof value === "object") {
        return JSON.stringify(value);
      }
      return String(value);
    })
    .join("&");
}

export function computeUniPaySignature(payload: UniPayWebhookPayload, secret: string) {
  const data = buildUniPaySignaturePayload(payload);
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

export function verifyUniPaySignature(options: {
  payload: UniPayWebhookPayload;
  providedSignature?: string | null;
  secret: string;
}) {
  const provided = (options.providedSignature ?? options.payload.signature ?? "").trim().toLowerCase();
  if (!provided) {
    return false;
  }

  const expected = computeUniPaySignature(options.payload, options.secret).toLowerCase();

  const providedBuffer = Buffer.from(provided, "utf-8");
  const expectedBuffer = Buffer.from(expected, "utf-8");

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

export function mapUniPayStatus(status: string | undefined) {
  const normalized = (status ?? "").toLowerCase();

  if (["paid", "confirmed", "complete", "completed"].includes(normalized)) {
    return "paid" as const;
  }

  if (["canceled", "cancelled", "voided"].includes(normalized)) {
    return "canceled" as const;
  }

  if (["expired", "failed", "error", "invalid"].includes(normalized)) {
    return "failed" as const;
  }

  return "pending_payment" as const;
}

export function getUniPayEventId(payload: UniPayWebhookPayload) {
  return (
    (typeof payload.ipn_id === "string" && payload.ipn_id) ||
    (typeof payload.invoice_id === "string" && `${payload.invoice_id}:${payload.status ?? "unknown"}`) ||
    crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex")
  );
}
