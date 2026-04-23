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

  if (notifyUrl !== "https://qey.ge/api/webhooks/unipay") {
    errors.push("UNIPAY_NOTIFY_URL must be https://qey.ge/api/webhooks/unipay");
  }

  if (redirectUrl !== "https://qey.ge/checkout/success") {
    errors.push("UNIPAY_REDIRECT_URL must be https://qey.ge/checkout/success");
  }

  return errors;
}

export async function POST(request: Request) {
  const repository = getRepository();
  let orderId: string | null = null;

  try {
    const missingEnvKeys = getMissingUniPayEnvKeys();
    if (missingEnvKeys.length > 0) {
      console.error("unipay_checkout_missing_env", { missingEnvKeys });
      await repository.log("error", "unipay_checkout_missing_env", { missingEnvKeys });

      return NextResponse.json(
        {
          error: "Missing UniPay environment variables",
          missing: missingEnvKeys,
        },
        { status: 500 },
      );
    }

    const checkoutConfig = getCheckoutConfig();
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

      return NextResponse.json(
        {
          error: "Invalid UniPay production URL configuration",
          details: productionUrlErrors,
        },
        { status: 500 },
      );
    }

    const parsed = checkoutCreateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Please fill in the required checkout fields." }, { status: 400 });
    }

    const payload = parsed.data;
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json({ error: "Authentication is required to continue to payment." }, { status: 401 });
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
      return NextResponse.json({ error: "One or more products in the cart could not be found." }, { status: 400 });
    }

    const productMap = new Map(products.map((product) => [product.id, product]));

    let totalGel = 0;
    const orderItems: Array<{ productId: string; qty: number; unitPrice: number }> = [];

    for (const item of normalizedItems) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json({ error: "A cart product could not be found." }, { status: 400 });
      }

      const stockMessage = getStockValidationMessage(product.stock, item.qty);
      if (stockMessage) {
        return NextResponse.json({ error: stockMessage }, { status: 400 });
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
    });

    await repository.updateOrderPaymentIntent(order.id, session.paymentIntentId);

    return NextResponse.json({
      orderId: order.id,
      paymentIntentId: session.paymentIntentId,
      redirectUrl: session.redirectUrl,
      checkoutUrl: session.checkoutUrl,
      isMock: session.isMock,
    });
  } catch (error) {
    const details =
      error instanceof UniPayCheckoutError
        ? error.responsePayload ?? error.rawResponseText ?? error.message
        : error instanceof Error
          ? error.message
          : "Unknown error";

    console.error("checkout_create_failed", {
      orderId,
      error: error instanceof Error ? error.message : "Unknown error",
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

    await repository.log("error", "checkout_create_failed", {
      orderId,
      message: error instanceof Error ? error.message : "Unknown error",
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
      return NextResponse.json(
        {
          error: "Payment session creation failed",
          details,
        },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        error: "Payment session creation failed",
        details,
      },
      { status: 500 },
    );
  }
}
