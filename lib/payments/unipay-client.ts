import { randomUUID } from "node:crypto";

import { env } from "@/lib/env";
import { computeUniPayCheckoutHash, type UniPayCheckoutRequestPayload } from "@/lib/payments/unipay-signature";

export interface CreateUniPayCheckoutSessionInput {
  orderId: string;
  totalGel: number;
  title: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
  merchantUser?: string;
}

export interface UniPayCheckoutProviderPayload {
  endpoint: string;
  request: Record<string, unknown>;
  responseStatus: number;
  response: unknown;
}

export interface UniPayCheckoutSession {
  paymentIntentId: string;
  redirectUrl: string;
  providerPayload: UniPayCheckoutProviderPayload;
  isMock: boolean;
}

interface UniPayCreateOrderResponse {
  errorcode?: number | string;
  message?: string;
  data?: {
    Checkout?: string;
    UnipayOrderHashID?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export class UniPayCheckoutError extends Error {
  endpoint: string;
  requestPayload: Record<string, unknown>;
  responseStatus?: number;
  responsePayload?: unknown;

  constructor(
    message: string,
    options: {
      endpoint: string;
      requestPayload: Record<string, unknown>;
      responseStatus?: number;
      responsePayload?: unknown;
    },
  ) {
    super(message);
    this.name = "UniPayCheckoutError";
    this.endpoint = options.endpoint;
    this.requestPayload = options.requestPayload;
    this.responseStatus = options.responseStatus;
    this.responsePayload = options.responsePayload;
  }
}

function getNotifyUrl() {
  return env.UNIPAY_NOTIFY_URL ?? `${env.NEXT_PUBLIC_SITE_URL}/api/webhooks/unipay`;
}

function getRedirectUrl(successUrl: string) {
  return env.UNIPAY_REDIRECT_URL ?? successUrl;
}

function isMockMode() {
  return env.UNIPAY_MOCK_MODE;
}

function getCreateOrderUrl() {
  const baseUrl = env.UNIPAY_API_BASE_URL.replace(/\/+$/, "");

  if (baseUrl.endsWith("/custom/checkout/v1/createorder")) {
    return baseUrl;
  }

  if (baseUrl.endsWith("/custom/checkout/v1")) {
    return `${baseUrl}/createorder`;
  }

  return `${baseUrl}/custom/checkout/v1/createorder`;
}

function encodeBase64(value: string) {
  return Buffer.from(value, "utf8").toString("base64");
}

function normalizeLanguage(language: string) {
  const normalized = language.trim().toUpperCase();
  return normalized === "KA" ? "GE" : normalized || "GE";
}

function roundAmount(amount: number) {
  return Number(amount.toFixed(2));
}

function redactCheckoutPayload(payload: UniPayCheckoutRequestPayload) {
  return {
    ...payload,
    Hash: payload.Hash ? "[redacted]" : undefined,
  };
}

function assertUniPayConfigured(endpoint: string) {
  if (!env.UNIPAY_MERCHANT_ID || !env.UNIPAY_SECRET_KEY) {
    throw new UniPayCheckoutError("UniPAY Merchant ID and Secret Key are not configured.", {
      endpoint,
      requestPayload: {},
    });
  }
}

function buildCheckoutPayload(input: CreateUniPayCheckoutSessionInput): UniPayCheckoutRequestPayload {
  const payload: UniPayCheckoutRequestPayload = {
    MerchantID: env.UNIPAY_MERCHANT_ID!,
    MerchantUser: input.merchantUser ?? input.orderId,
    MerchantOrderID: input.orderId,
    OrderPrice: roundAmount(input.totalGel),
    OrderCurrency: env.UNIPAY_PRICE_CURRENCY.toUpperCase(),
    SuccessRedirectUrl: encodeBase64(getRedirectUrl(input.successUrl)),
    CancelRedirectUrl: encodeBase64(input.cancelUrl),
    CallBackUrl: encodeBase64(getNotifyUrl()),
    Language: normalizeLanguage(env.UNIPAY_LANG),
    OrderName: input.title,
    OrderDescription: input.description,
  };

  payload.Hash = computeUniPayCheckoutHash(payload, env.UNIPAY_SECRET_KEY!);
  return payload;
}

async function readUniPayResponse(response: Response) {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as UniPayCreateOrderResponse;
  } catch {
    return text;
  }
}

export async function createUniPayCheckoutSession(
  input: CreateUniPayCheckoutSessionInput,
): Promise<UniPayCheckoutSession> {
  if (isMockMode()) {
    const paymentIntentId = `mock_${randomUUID()}`;
    return {
      paymentIntentId,
      redirectUrl: `${env.NEXT_PUBLIC_SITE_URL}/checkout/success?invoice_id=${paymentIntentId}&order_id=${input.orderId}&source=mock`,
      providerPayload: {
        endpoint: "mock",
        request: {
          mock: true,
          order_id: input.orderId,
          price_amount: input.totalGel,
          cancel_url: input.cancelUrl,
        },
        responseStatus: 200,
        response: {
          mock: true,
          Checkout: `${env.NEXT_PUBLIC_SITE_URL}/checkout/success?invoice_id=${paymentIntentId}&order_id=${input.orderId}&source=mock`,
          UnipayOrderHashID: paymentIntentId,
        },
      },
      isMock: true,
    };
  }

  const endpoint = getCreateOrderUrl();
  assertUniPayConfigured(endpoint);

  const requestPayload = buildCheckoutPayload(input);
  const redactedRequestPayload = redactCheckoutPayload(requestPayload);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: env.UNIPAY_SECRET_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    });
  } catch (error) {
    throw new UniPayCheckoutError(
      `UniPAY checkout request failed: ${error instanceof Error ? error.message : "Network error"}`,
      {
        endpoint,
        requestPayload: redactedRequestPayload,
      },
    );
  }

  const responsePayload = await readUniPayResponse(response);

  if (!response.ok) {
    throw new UniPayCheckoutError(`UniPAY checkout request failed with status ${response.status}.`, {
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      responsePayload,
    });
  }

  if (!responsePayload || typeof responsePayload === "string") {
    throw new UniPayCheckoutError("UniPAY checkout response was not valid JSON.", {
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      responsePayload,
    });
  }

  const errorCode = Number(responsePayload.errorcode ?? 0);
  if (!Number.isNaN(errorCode) && errorCode !== 0) {
    const message =
      typeof responsePayload.message === "string" && responsePayload.message
        ? responsePayload.message
        : "UniPAY rejected the checkout request.";

    throw new UniPayCheckoutError(message, {
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      responsePayload,
    });
  }

  const paymentIntentId = responsePayload.data?.UnipayOrderHashID;
  const redirectUrl = responsePayload.data?.Checkout;

  if (!paymentIntentId || !redirectUrl) {
    throw new UniPayCheckoutError("UniPAY checkout response missing Checkout or UnipayOrderHashID.", {
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      responsePayload,
    });
  }

  return {
    paymentIntentId,
    redirectUrl,
    providerPayload: {
      endpoint,
      request: redactedRequestPayload,
      responseStatus: response.status,
      response: responsePayload,
    },
    isMock: false,
  };
}
