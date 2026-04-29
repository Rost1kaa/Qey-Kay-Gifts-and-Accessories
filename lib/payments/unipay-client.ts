import { randomUUID } from "node:crypto";

import { computeUniPayCheckoutHash, type UniPayCheckoutRequestPayload } from "@/lib/payments/unipay-signature";

const OFFICIAL_UNIPAY_API_BASE_URL = "https://apiv2.unipay.com";
const LEGACY_UNIPAY_API_BASE_URL = "https://api.unipayment.io";

export interface UniPayCheckoutConfig {
  baseUrl: string;
  merchantId: string;
  secretKey: string;
  notifyUrl: string;
  redirectUrl: string;
  currency: string;
  language: string;
  isMock: boolean;
}

export interface CreateUniPayCheckoutSessionInput {
  orderId: string;
  totalGel: number;
  title: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
  merchantUser?: string;
  config: UniPayCheckoutConfig;
}

export interface UniPayCheckoutProviderPayload {
  baseUrl: string;
  endpoint: string;
  request: Record<string, unknown>;
  responseStatus: number;
  rawResponseText: string | null;
  parsedResponse: unknown;
}

export interface UniPayCheckoutSession {
  paymentIntentId: string;
  redirectUrl: string;
  checkoutUrl: string;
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
  baseUrl: string;
  endpoint: string;
  requestPayload: Record<string, unknown>;
  responseStatus?: number;
  rawResponseText?: string | null;
  responsePayload?: unknown;

  constructor(
    message: string,
    options: {
      baseUrl: string;
      endpoint: string;
      requestPayload: Record<string, unknown>;
      responseStatus?: number;
      rawResponseText?: string | null;
      responsePayload?: unknown;
    },
  ) {
    super(message);
    this.name = "UniPayCheckoutError";
    this.baseUrl = options.baseUrl;
    this.endpoint = options.endpoint;
    this.requestPayload = options.requestPayload;
    this.responseStatus = options.responseStatus;
    this.rawResponseText = options.rawResponseText;
    this.responsePayload = options.responsePayload;
  }
}

function sanitizeBaseUrl(baseUrl: string) {
  return baseUrl.trim().replace(/\/+$/, "");
}

export function resolveUniPayCreateOrderEndpoint(baseUrl: string) {
  const normalizedBaseUrl = sanitizeBaseUrl(baseUrl);

  if (!normalizedBaseUrl) {
    return `${OFFICIAL_UNIPAY_API_BASE_URL}/custom/checkout/v1/createorder`;
  }

  if (normalizedBaseUrl.startsWith(LEGACY_UNIPAY_API_BASE_URL)) {
    return `${OFFICIAL_UNIPAY_API_BASE_URL}/custom/checkout/v1/createorder`;
  }

  if (normalizedBaseUrl.endsWith("/custom/checkout/v1/createorder")) {
    return normalizedBaseUrl;
  }

  if (normalizedBaseUrl.endsWith("/custom/checkout/v1")) {
    return `${normalizedBaseUrl}/createorder`;
  }

  return `${normalizedBaseUrl}/custom/checkout/v1/createorder`;
}

export function buildUniPaySuccessUrl(redirectUrl: string, orderId: string) {
  const url = new URL(redirectUrl);
  url.searchParams.set("orderId", orderId);
  return url.toString();
}

export function buildUniPayCancelUrl(redirectUrl: string, orderId: string) {
  const successUrl = new URL(redirectUrl);
  const cancelUrl = new URL("/checkout/cancel", successUrl.origin);
  cancelUrl.searchParams.set("orderId", orderId);
  return cancelUrl.toString();
}

function encodeBase64(value: string) {
  return Buffer.from(value, "utf8").toString("base64");
}

function normalizeLanguage(language: string) {
  const normalized = language.trim().toLowerCase();

  if (normalized === "ka" || normalized === "ge") {
    return "GE";
  }

  if (normalized === "en") {
    return "EN";
  }

  return normalized.toUpperCase() || "GE";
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

function buildCheckoutPayload(
  input: CreateUniPayCheckoutSessionInput,
  config: UniPayCheckoutConfig,
): UniPayCheckoutRequestPayload {
  const payload: UniPayCheckoutRequestPayload = {
    MerchantID: config.merchantId,
    MerchantUser: input.merchantUser ?? input.orderId,
    MerchantOrderID: input.orderId,
    OrderPrice: roundAmount(input.totalGel),
    OrderCurrency: config.currency,
    SuccessRedirectUrl: encodeBase64(input.successUrl),
    CancelRedirectUrl: encodeBase64(input.cancelUrl),
    CallBackUrl: encodeBase64(config.notifyUrl),
    Language: normalizeLanguage(config.language),
    OrderName: input.title,
    OrderDescription: input.description,
  };

  payload.Hash = computeUniPayCheckoutHash(payload, config.secretKey);

  console.log("CHECKOUT_CREATE_PAYLOAD", JSON.stringify({
    ...payload,
    Hash: payload.Hash ? "[redacted]" : undefined,
    _decoded: {
      CallBackUrl: payload.CallBackUrl ? Buffer.from(payload.CallBackUrl, "base64").toString("utf8") : "(missing)",
      SuccessRedirectUrl: payload.SuccessRedirectUrl ? Buffer.from(payload.SuccessRedirectUrl, "base64").toString("utf8") : "(missing)",
      CancelRedirectUrl: payload.CancelRedirectUrl ? Buffer.from(payload.CancelRedirectUrl, "base64").toString("utf8") : "(missing)",
    },
  }, null, 2));

  return payload;
}

function parseResponseText(rawResponseText: string | null) {
  if (!rawResponseText) {
    return null;
  }

  try {
    return JSON.parse(rawResponseText) as UniPayCreateOrderResponse;
  } catch {
    return null;
  }
}

export async function createUniPayCheckoutSession(
  input: CreateUniPayCheckoutSessionInput,
): Promise<UniPayCheckoutSession> {
  const config = input.config;

  if (config.isMock) {
    const paymentIntentId = `mock_${randomUUID()}`;
    const checkoutUrl = buildUniPaySuccessUrl(config.redirectUrl, input.orderId);

    return {
      paymentIntentId,
      redirectUrl: checkoutUrl,
      checkoutUrl,
      providerPayload: {
        baseUrl: "mock",
        endpoint: "mock",
        request: {
          mock: true,
          orderId: input.orderId,
          amount: input.totalGel,
        },
        responseStatus: 200,
        rawResponseText: JSON.stringify({
          mock: true,
          Checkout: checkoutUrl,
          UnipayOrderHashID: paymentIntentId,
        }),
        parsedResponse: {
          mock: true,
          data: {
            Checkout: checkoutUrl,
            UnipayOrderHashID: paymentIntentId,
          },
        },
      },
      isMock: true,
    };
  }

  const endpoint = resolveUniPayCreateOrderEndpoint(config.baseUrl);
  const requestPayload = buildCheckoutPayload(input, config);
  const redactedRequestPayload = redactCheckoutPayload(requestPayload);

  console.info("unipay_checkout_request", {
    baseUrl: config.baseUrl,
    endpoint,
    merchantId: config.merchantId,
    orderId: input.orderId,
    amount: input.totalGel,
    currency: config.currency,
    notifyUrl: config.notifyUrl,
    redirectUrl: input.successUrl,
    payload: redactedRequestPayload,
  });

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: config.secretKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    });
  } catch (error) {
    console.error("unipay_checkout_network_error", {
      baseUrl: config.baseUrl,
      endpoint,
      orderId: input.orderId,
      error: error instanceof Error ? error.message : "Unknown network error",
    });

    throw new UniPayCheckoutError(
      `UniPay checkout request failed: ${error instanceof Error ? error.message : "Network error"}`,
      {
        baseUrl: config.baseUrl,
        endpoint,
        requestPayload: redactedRequestPayload,
      },
    );
  }

  const rawResponseText = await response.text();
  const parsedResponse = parseResponseText(rawResponseText);

  console.log("UNIPAY_RESPONSE_STATUS", response.status);
  console.log("UNIPAY_RESPONSE_BODY", JSON.stringify(parsedResponse ?? rawResponseText, null, 2));

  console.info("unipay_checkout_response", {
    baseUrl: config.baseUrl,
    endpoint,
    orderId: input.orderId,
    responseStatus: response.status,
    rawResponseText,
    parsedResponse,
  });

  if (!response.ok) {
    throw new UniPayCheckoutError("UniPay checkout request returned a non-2xx response.", {
      baseUrl: config.baseUrl,
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      rawResponseText,
      responsePayload: parsedResponse,
    });
  }

  if (!parsedResponse) {
    throw new UniPayCheckoutError("UniPay checkout response was not valid JSON.", {
      baseUrl: config.baseUrl,
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      rawResponseText,
    });
  }

  const errorCode = Number(parsedResponse.errorcode ?? 0);
  if (!Number.isNaN(errorCode) && errorCode !== 0) {
    const message =
      typeof parsedResponse.message === "string" && parsedResponse.message
        ? parsedResponse.message
        : "UniPay rejected the checkout request.";

    throw new UniPayCheckoutError(message, {
      baseUrl: config.baseUrl,
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      rawResponseText,
      responsePayload: parsedResponse,
    });
  }

  const paymentIntentId = parsedResponse.data?.UnipayOrderHashID;
  const redirectUrl = parsedResponse.data?.Checkout;

  if (!paymentIntentId || !redirectUrl) {
    throw new UniPayCheckoutError("UniPay checkout response missing Checkout or UnipayOrderHashID.", {
      baseUrl: config.baseUrl,
      endpoint,
      requestPayload: redactedRequestPayload,
      responseStatus: response.status,
      rawResponseText,
      responsePayload: parsedResponse,
    });
  }

  return {
    paymentIntentId,
    redirectUrl,
    checkoutUrl: redirectUrl,
    providerPayload: {
      baseUrl: config.baseUrl,
      endpoint,
      request: redactedRequestPayload,
      responseStatus: response.status,
      rawResponseText,
      parsedResponse,
    },
    isMock: false,
  };
}
