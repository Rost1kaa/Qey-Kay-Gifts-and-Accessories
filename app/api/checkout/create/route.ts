import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import type { Repository } from "@/lib/data/repository-types";
import { getErrorDiagnostics } from "@/lib/error-diagnostics";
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

async function safeCheckoutLog(
  repository: Repository,
  level: "info" | "warn" | "error",
  message: string,
  context: Record<string, unknown>,
) {
  try {
    await repository.log(level, message, context);
  } catch (logError) {
    console.error("checkout_create_log_failed", {
      message,
      logError: getErrorDiagnostics(logError),
    });
  }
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
      await safeCheckoutLog(repository, "error", "unipay_checkout_missing_env", { missingEnvKeys });

      return jsonError("UniPay კონფიგურაცია არასრულია.", 500, {
        missing: missingEnvKeys,
      });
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
      await safeCheckoutLog(repository, "error", "unipay_checkout_invalid_production_urls", {
        productionUrlErrors,
        notifyUrl: checkoutConfig.notifyUrl,
        redirectUrl: checkoutConfig.redirectUrl,
      });

      return jsonError("UniPay მისამართების კონფიგურაცია არასწორია.", 500, {
        details: productionUrlErrors,
      });
    }

    const incomingPayload = await request.json().catch((parseError) => {
      console.warn("checkout_create_invalid_json", {
        error: getErrorDiagnostics(parseError),
      });
      return null;
    });

    console.info("checkout_create_payload_received", {
      payload: incomingPayload,
    });
    await safeCheckoutLog(repository, "info", "checkout_create_payload_received", {
      payload: incomingPayload,
    });

    const parsed = checkoutCreateSchema.safeParse(incomingPayload);
    if (!parsed.success) {
      console.warn("checkout_create_payload_validation_failed", {
        validationErrors: parsed.error.flatten(),
      });
      await safeCheckoutLog(repository, "warn", "checkout_create_payload_validation_failed", {
        validationErrors: parsed.error.flatten(),
      });

      return jsonError("გთხოვ, შეავსე გადახდისთვის აუცილებელი ველები.", 400);
    }

    const payload = parsed.data;
    const currentUser = await getCurrentUser();
    console.info("checkout_create_user_session", {
      authenticated: Boolean(currentUser),
      userId: currentUser?.id ?? null,
      email: currentUser?.email ?? null,
    });
    await safeCheckoutLog(repository, "info", "checkout_create_user_session", {
      authenticated: Boolean(currentUser),
      userId: currentUser?.id ?? null,
      email: currentUser?.email ?? null,
    });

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

    console.info("checkout_create_items_normalized", {
      itemCount: normalizedItems.length,
      items: normalizedItems,
    });
    await safeCheckoutLog(repository, "info", "checkout_create_items_normalized", {
      itemCount: normalizedItems.length,
      items: normalizedItems,
    });

    const products = await repository.listProductsByIds(normalizedItems);
    console.info("checkout_create_products_loaded", {
      requestedCount: normalizedItems.length,
      foundCount: products.length,
      productIds: products.map((product) => product.id),
    });
    await safeCheckoutLog(repository, "info", "checkout_create_products_loaded", {
      requestedCount: normalizedItems.length,
      foundCount: products.length,
      productIds: products.map((product) => product.id),
    });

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

    const orderCreateInput = {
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
    } as const;

    const expectedOrderInsertPayload = {
      user_id: orderCreateInput.userId,
      total_gel: orderCreateInput.totalGel,
      status: orderCreateInput.status,
      payment_status: "pending_payment",
      payment_metadata: {},
      payment_provider: orderCreateInput.paymentProvider,
      customer_name: orderCreateInput.customer.full_name,
      customer_phone: orderCreateInput.customer.phone,
      ship_country: orderCreateInput.customer.country,
      ship_city: orderCreateInput.customer.city,
      ship_address1: orderCreateInput.customer.address_line1,
      ship_address2: orderCreateInput.customer.address_line2,
      ship_notes: orderCreateInput.customer.notes,
      fulfillment: "new",
      paid_at: null,
      inventory_deducted_at: null,
      invoice_number: null,
      invoice_url: null,
      invoice_generated_at: null,
      email_status: "pending",
      email_sent_at: null,
      email_error: null,
    };

    console.info("checkout_order_create_start", {
      orderInput: orderCreateInput,
      insertPayload: expectedOrderInsertPayload,
    });
    await safeCheckoutLog(repository, "info", "checkout_order_create_start", {
      orderInput: orderCreateInput,
      insertPayload: expectedOrderInsertPayload,
    });

    const order = await repository.createOrder(orderCreateInput);
    orderId = order.id;

    console.info("checkout_order_create_succeeded", {
      orderId: order.id,
      status: order.status,
      paymentStatus: order.payment_status,
      emailStatus: order.email_status,
    });
    await safeCheckoutLog(repository, "info", "checkout_order_create_succeeded", {
      orderId: order.id,
      status: order.status,
      paymentStatus: order.payment_status,
      emailStatus: order.email_status,
    });

    console.info("checkout_order_items_create_start", {
      orderId: order.id,
      items: orderItems,
    });
    await safeCheckoutLog(repository, "info", "checkout_order_items_create_start", {
      orderId: order.id,
      items: orderItems,
    });

    await repository.addOrderItems(order.id, orderItems);

    console.info("checkout_order_items_create_succeeded", {
      orderId: order.id,
      itemCount: orderItems.length,
    });
    await safeCheckoutLog(repository, "info", "checkout_order_items_create_succeeded", {
      orderId: order.id,
      itemCount: orderItems.length,
    });

    const successUrl = buildUniPaySuccessUrl(checkoutConfig.redirectUrl, order.id);
    const cancelUrl = buildUniPayCancelUrl(checkoutConfig.redirectUrl, order.id);
    const uniPaySessionInput = {
      orderId: order.id,
      totalGel,
      title: `Qey Order ${order.id.slice(0, 8)}`,
      description: `Order ${order.id}`,
      successUrl,
      cancelUrl,
      merchantUser: currentUser.email ?? currentUser.id,
      config: {
        baseUrl: checkoutConfig.baseUrl,
        merchantId: checkoutConfig.merchantId,
        notifyUrl: checkoutConfig.notifyUrl,
        redirectUrl: checkoutConfig.redirectUrl,
        currency: checkoutConfig.currency,
        language: checkoutConfig.language,
        isMock: checkoutConfig.isMock,
      },
    };

    console.info("unipay_checkout_session_start", uniPaySessionInput);
    await safeCheckoutLog(repository, "info", "unipay_checkout_session_start", uniPaySessionInput);

    const session = await createUniPayCheckoutSession({
      ...uniPaySessionInput,
      config: checkoutConfig,
    });

    const checkoutUrl = typeof session.checkoutUrl === "string" ? session.checkoutUrl.trim() : "";

    if (!session.isMock && !isValidCheckoutUrl(checkoutUrl)) {
      console.error("unipay_checkout_invalid_url", {
        orderId: order.id,
        checkoutUrl,
        providerPayload: session.providerPayload,
      });

      await safeCheckoutLog(repository, "error", "unipay_checkout_invalid_url", {
        orderId: order.id,
        checkoutUrl,
        providerPayload: session.providerPayload,
      });

      return jsonError("გადახდის ბმული ვერ შეიქმნა", 502);
    }

    await safeCheckoutLog(repository, "info", "unipay_checkout_request", {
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

    await safeCheckoutLog(repository, "info", "unipay_checkout_response", {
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
    const errorDiagnostics = getErrorDiagnostics(error);
    const details =
      error instanceof UniPayCheckoutError
        ? error.responsePayload ?? error.rawResponseText ?? error.message
        : errorDiagnostics;

    console.error("checkout_create_failed", {
      orderId,
      error: errorDiagnostics.message,
      message: errorDiagnostics.message,
      supabase: {
        message: errorDiagnostics.message,
        details: errorDiagnostics.details,
        hint: errorDiagnostics.hint,
        code: errorDiagnostics.code,
      },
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

    await safeCheckoutLog(repository, "error", "checkout_create_failed", {
      orderId,
      message: errorDiagnostics.message,
      supabase: {
        message: errorDiagnostics.message,
        details: errorDiagnostics.details,
        hint: errorDiagnostics.hint,
        code: errorDiagnostics.code,
      },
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

    return jsonError("გადახდის სესიის შექმნა ვერ მოხერხდა", 500, {
      details,
      message: errorDiagnostics.message,
      hint: errorDiagnostics.hint,
      code: errorDiagnostics.code,
    });
  }
}
