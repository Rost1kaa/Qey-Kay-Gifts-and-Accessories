import { randomUUID } from "node:crypto";

import { env } from "@/lib/env";

export interface CreateUniPayCheckoutSessionInput {
  orderId: string;
  totalGel: number;
  title: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
}

export interface UniPayCheckoutSession {
  invoiceId: string;
  redirectUrl: string;
  providerPayload: Record<string, unknown>;
  isMock: boolean;
}

interface UniPayTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface UniPayInvoiceCreateResponse {
  code?: string;
  msg?: string;
  data?: {
    invoice_id?: string;
    invoice_url?: string;
    order_id?: string;
    status?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

function getNotifyUrl() {
  return env.UNIPAY_NOTIFY_URL ?? `${env.NEXT_PUBLIC_SITE_URL}/api/webhooks/unipay`;
}

function getRedirectUrl(successUrl: string) {
  return env.UNIPAY_REDIRECT_URL ?? successUrl;
}

function isMockMode() {
  if (env.UNIPAY_MOCK_MODE) {
    return true;
  }

  return !env.UNIPAY_CLIENT_ID || !env.UNIPAY_CLIENT_SECRET || !env.UNIPAY_APP_ID;
}

async function getAccessToken() {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: env.UNIPAY_CLIENT_ID!,
    client_secret: env.UNIPAY_CLIENT_SECRET!,
  });

  const response = await fetch(`${env.UNIPAY_API_BASE_URL}/connect/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`UniPAY token request failed with status ${response.status}`);
  }

  const json = (await response.json()) as UniPayTokenResponse;

  if (!json.access_token) {
    throw new Error("UniPAY token response missing access token");
  }

  return json.access_token;
}

export async function createUniPayCheckoutSession(
  input: CreateUniPayCheckoutSessionInput,
): Promise<UniPayCheckoutSession> {
  if (isMockMode()) {
    const invoiceId = `mock_${randomUUID()}`;
    return {
      invoiceId,
      redirectUrl: `${env.NEXT_PUBLIC_SITE_URL}/checkout/success?invoice_id=${invoiceId}&order_id=${input.orderId}&source=mock`,
      providerPayload: {
        mock: true,
        order_id: input.orderId,
        price_amount: input.totalGel,
        cancel_url: input.cancelUrl,
      },
      isMock: true,
    };
  }

  const accessToken = await getAccessToken();

  const payload = {
    app_id: env.UNIPAY_APP_ID,
    title: input.title,
    description: input.description,
    lang: env.UNIPAY_LANG,
    price_amount: input.totalGel,
    price_currency: env.UNIPAY_PRICE_CURRENCY,
    order_id: input.orderId,
    notify_url: getNotifyUrl(),
    redirect_url: getRedirectUrl(input.successUrl),
    ext_args: JSON.stringify({
      cancel_url: input.cancelUrl,
    }),
  };

  const response = await fetch(`${env.UNIPAY_API_BASE_URL}/v1.0/invoices`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`UniPAY invoice request failed (${response.status}): ${text}`);
  }

  const json = (await response.json()) as UniPayInvoiceCreateResponse;
  const invoiceId = json.data?.invoice_id;
  const redirectUrl = json.data?.invoice_url;

  if (!invoiceId || !redirectUrl) {
    throw new Error("UniPAY invoice response missing invoice_id or invoice_url");
  }

  return {
    invoiceId,
    redirectUrl,
    providerPayload: json,
    isMock: false,
  };
}
