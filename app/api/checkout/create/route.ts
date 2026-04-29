import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import {
  buildUniPayCancelUrl,
  buildUniPaySuccessUrl,
  createUniPayCheckoutSession,
  UniPayCheckoutError,
} from "@/lib/payments/unipay-client";
import { getStockValidationMessage } from "@/lib/stock";
import { checkoutCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";

const REQUIRED_UNIPAY_ENV_KEYS = [
  "UNIPAY_API_BASE_URL",
  "UNIPAY_MERCHANT_ID",
  "UNIPAY_SECRET_KEY",
  "UNIPAY_NOTIFY_URL",
  "UNIPAY_REDIRECT_URL",
] as const;

function getMissingUniPayEnvKeys() {
  return REQUIRED_UNIPAY_ENV_KEYS.filter((key) => !process.env[key]?.trim());
}

function getCheckoutConfig() {
  return {
    baseUrl: process.env.UNIPAY_API_BASE_URL!.trim(),
    merchantId: process.env.UNIPAY_MERCHANT_ID!.trim(),
    secretKey: process.env.UNIPAY_SECRET_KEY!.trim(),
    notifyUrl: process.env.UNIPAY_NOTIFY_URL!.trim(),
    redirectUrl: process.env.UNIPAY_REDIRECT_URL!.trim(),
    currency: (process.env.UNIPAY_PRICE_CURRENCY || "GEL").trim().toUpperCase(),
    language: (process.env.UNIPAY_LANG || "ka").trim(),
    isMock: process.env.UNIPAY_MOCK_MODE === "true",
  };
}

function getProductionUniPayUrlErrors(request: Request, notifyUrl: string, redirectUrl: string) {
  const hostname = new URL(request.url).hostname.toLowerCase();
  const isProductionRequest = hostname === "qey.ge" || hostname === "www.qey.ge";
  if (!isProductionRequest) {
    return [] as string[];
  }

  const errors: string[] = [];

  const validNotifyUrls = [
    "https://www.qey.ge/api/webhooks/unipay",
    "https://qey.ge/api/webhooks/unipay",
  ];
  if (!validNotifyUrls.includes(notifyUrl)) {
    errors.push("UNIPAY_NOTIFY_URL must be https://www.qey.ge/api/webhooks/unipay");
  }

  const validRedirectUrls = [
    "https://www.qey.ge/checkout/success",
    "https://qey.ge/checkout/success",
  ];
  if (!validRedirectUrls.includes(redirectUrl)) {
    errors.push("UNIPAY_REDIRECT_URL must be https://www.qey.ge/checkout/success");
  }

  return errors;
}

function jsonError(error: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json(
    {
      ok: false,
      error,
      ...(extra ?? {}),
    },
    { status },
  );
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Unknown error";
}

function isValidCheckoutUrl(value: string) {
  try {
    const url = new URL(value);

    if (url.protocol === "https:") {
      return true;
    }

    if (
      process.env.NODE_ENV !== "production" &&
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const repository = getRepository();
  let orderId: string | null = null;

  try {
    const missingEnvKeys = getMissingUniPayEnvKeys();
    if (missingEnvKeys.length > 0) {
      console.error("unipay_checkout_missing_env", { missingEnvKeys });
      await repository.log("error", "unipay_checkout_missing_env", { missingEnvKeys });

      return jsonError("UniPay კონფიგურაცია არასრულია.", 500, {
        missing: missingEnvKeys,
      });
    }

    const checkoutConfig = getCheckoutConfig();

    console.log("CHECKOUT_CREATE_ENV", {
      UNIPAY_API_BASE_URL: process.env.UNIPAY_API_BASE_URL,
      UNIPAY_MERCHANT_ID: process.env.UNIPAY_MERCHANT_ID ? "SET" : "MISSING",
      UNIPAY_SECRET_KEY: process.env.UNIPAY_SECRET_KEY ? "SET" : "MISSING",
      UNIPAY_NOTIFY_URL: process.env.UNIPAY_NOTIFY_URL,
      UNIPAY_REDIRECT_URL: process.env.UNIPAY_REDIRECT_URL,
    });

    const productionUrlErrors = getProductionUniPayUrlErrors(
      request,
      checkoutConfig.notifyUrl,
      checkoutConfig.redirectUrl,
    );

    if (productionUrlErrors.length > 0) {
      console.error("unipay_checkout_invalid_production_urls", {
        productionUrlErrors,
        notifyUrl: checkoutConfig.notifyUrl,
        redirectUrl: checkoutConfig.redirectUrl,
      });
      await repository.log("error", "unipay_checkout_invalid_production_urls", {
        productionUrlErrors,
        notifyUrl: checkoutConfig.notifyUrl,
        redirectUrl: checkoutConfig.redirectUrl,
      });

      return jsonError("UniPay მისამართების კონფიგურაცია არასწორია.", 500, {
        details: productionUrlErrors,
      });
    }

    const parsed = checkoutCreateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError("გთხოვ, შეავსე გადახდისთვის აუცილებელი ველები.", 400);
    }

    const payload = parsed.data;
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return jsonError("გადახდის გასაგრძელებლად ავტორიზაცია აუცილებელია.", 401);
    }

    const deduped = payload.items.reduce<Record<string, number>>((acc, item) => {
      acc[item.productId] = (acc[item.productId] ?? 0) + item.qty;
      return acc;
    }, {});

    const normalizedItems = Object.entries(deduped).map(([productId, qty]) => ({
      productId,
      qty,
    }));

    const products = await repository.listProductsByIds(normalizedItems);
    if (products.length !== normalizedItems.length) {
      return jsonError("კალათაში არსებული ზოგი პროდუქტი ვერ მოიძებნა.", 400);
    }

    const productMap = new Map(products.map((product) => [product.id, product]));

    let totalGel = 0;
    const orderItems: Array<{ productId: string; qty: number; unitPrice: number }> = [];

    for (const item of normalizedItems) {
      const product = productMap.get(item.productId);
      if (!product) {
        return jsonError("კალათაში არსებული პროდუქტი ვერ მოიძებნა.", 400);
      }

      const stockMessage = getStockValidationMessage(product.stock, item.qty);
      if (stockMessage) {
        return jsonError(stockMessage, 400);
      }

      totalGel += item.qty * Number(product.price_gel);
      orderItems.push({
        productId: product.id,
        qty: item.qty,
        unitPrice: Number(product.price_gel),
      });
    }

    const order = await repository.createOrder({
      userId: currentUser.id,
      items: orderItems,
      totalGel,
      paymentProvider: "unipay",
      status: "pending_payment",
      customer: {
        full_name: payload.customer.full_name,
        phone: payload.customer.phone,
        country: "საქართველო",
        city: payload.customer.city,
        address_line1: payload.customer.address_line1,
        address_line2: payload.customer.address_line2?.trim() || null,
        notes: payload.customer.notes?.trim() || null,
      },
    });
    orderId = order.id;

    await repository.addOrderItems(order.id, orderItems);

    const successUrl = buildUniPaySuccessUrl(checkoutConfig.redirectUrl, order.id);
    const cancelUrl = buildUniPayCancelUrl(checkoutConfig.redirectUrl, order.id);

    const session = await createUniPayCheckoutSession({
      orderId: order.id,
      totalGel,
      title: `Qey Order ${order.id.slice(0, 8)}`,
      description: `Order ${order.id}`,
      successUrl,
      cancelUrl,
      merchantUser: currentUser.email ?? currentUser.id,
      config: checkoutConfig,
    });

    const checkoutUrl = typeof session.checkoutUrl === "string" ? session.checkoutUrl.trim() : "";

    if (!session.isMock && !isValidCheckoutUrl(checkoutUrl)) {
      console.error("unipay_checkout_invalid_url", {
        orderId: order.id,
        checkoutUrl,
        providerPayload: session.providerPayload,
      });

      await repository.log("error", "unipay_checkout_invalid_url", {
        orderId: order.id,
        checkoutUrl,
        providerPayload: session.providerPayload,
      });

      return jsonError("გადახდის ბმული ვერ შეიქმნა", 502);
    }

    await repository.log("info", "unipay_checkout_request", {
      orderId: order.id,
      baseUrl: session.providerPayload.baseUrl,
      endpoint: session.providerPayload.endpoint,
      merchantId: checkoutConfig.merchantId,
      amount: totalGel,
      currency: checkoutConfig.currency,
      notifyUrl: checkoutConfig.notifyUrl,
      redirectUrl: successUrl,
      payload: session.providerPayload.request,
    });

    await repository.log("info", "unipay_checkout_response", {
      orderId: order.id,
      baseUrl: session.providerPayload.baseUrl,
      endpoint: session.providerPayload.endpoint,
      responseStatus: session.providerPayload.responseStatus,
      rawResponseText: session.providerPayload.rawResponseText,
      parsedResponse: session.providerPayload.parsedResponse,
      checkoutUrl,
    });

    await repository.updateOrderPaymentIntent(order.id, session.paymentIntentId);

    return NextResponse.json({
      ok: true,
      checkoutUrl,
      orderId: order.id,
      ...(session.isMock ? { isMock: true } : {}),
    });
  } catch (error) {
    const details =
      error instanceof UniPayCheckoutError
        ? error.responsePayload ?? error.rawResponseText ?? error.message
        : extractErrorMessage(error);

    console.error("checkout_create_failed", {
      orderId,
      error: extractErrorMessage(error),
      details,
      ...(error instanceof UniPayCheckoutError
        ? {
            baseUrl: error.baseUrl,
            endpoint: error.endpoint,
            requestPayload: error.requestPayload,
            responseStatus: error.responseStatus,
            rawResponseText: error.rawResponseText,
            responsePayload: error.responsePayload,
          }
        : { rawError: error }),
    });

    await repository.log("error", "checkout_create_failed", {
      orderId,
      message: extractErrorMessage(error),
      details,
      ...(error instanceof UniPayCheckoutError
        ? {
            baseUrl: error.baseUrl,
            endpoint: error.endpoint,
            requestPayload: error.requestPayload,
            responseStatus: error.responseStatus,
            rawResponseText: error.rawResponseText,
            responsePayload: error.responsePayload,
          }
        : {}),
    });

    if (error instanceof UniPayCheckoutError) {
      return jsonError("გადახდის ბმული ვერ შეიქმნა", 502, { details });
    }

    return jsonError("გადახდის სესიის შექმნა ვერ მოხერხდა", 500, { details });
  }
}
