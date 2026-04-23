import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { env } from "@/lib/env";
import { createUniPayCheckoutSession, UniPayCheckoutError } from "@/lib/payments/unipay-client";
import { getStockValidationMessage } from "@/lib/stock";
import { checkoutCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let orderId: string | null = null;

  try {
    const parsed = checkoutCreateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "გთხოვ შეავსე სავალდებულო ველები სწორად." }, { status: 400 });
    }

    const payload = parsed.data;
    const repository = getRepository();
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json({ error: "გადახდისთვის ავტორიზაცია სავალდებულოა." }, { status: 401 });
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
      return NextResponse.json({ error: "კალათაში არსებული ზოგი პროდუქტი ვერ მოიძებნა" }, { status: 400 });
    }

    const productMap = new Map(products.map((product) => [product.id, product]));

    let totalGel = 0;
    const orderItems: Array<{ productId: string; qty: number; unitPrice: number }> = [];

    for (const item of normalizedItems) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json({ error: "კალათაში არსებული პროდუქტი ვერ მოიძებნა" }, { status: 400 });
      }

      const stockMessage = getStockValidationMessage(product.stock, item.qty);
      if (stockMessage) {
        return NextResponse.json(
          {
            error: stockMessage,
          },
          { status: 400 },
        );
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

    const successUrl = `${env.NEXT_PUBLIC_SITE_URL}/checkout/success?orderId=${order.id}`;
    const cancelUrl = `${env.NEXT_PUBLIC_SITE_URL}/checkout/cancel?orderId=${order.id}`;

    const session = await createUniPayCheckoutSession({
      orderId: order.id,
      totalGel,
      title: `Qey Order ${order.id.slice(0, 8)}`,
      description: `Order ${order.id}`,
      successUrl,
      cancelUrl,
      merchantUser: currentUser.email ?? currentUser.id,
    });

    await repository.log("info", "unipay_checkout_request", {
      orderId: order.id,
      endpoint: session.providerPayload.endpoint,
      payload: session.providerPayload.request,
    });

    await repository.log("info", "unipay_checkout_response", {
      orderId: order.id,
      endpoint: session.providerPayload.endpoint,
      statusCode: session.providerPayload.responseStatus,
      payload: session.providerPayload.response,
    });

    await repository.updateOrderPaymentIntent(order.id, session.paymentIntentId);

    return NextResponse.json({
      orderId: order.id,
      paymentIntentId: session.paymentIntentId,
      redirectUrl: session.redirectUrl,
      isMock: session.isMock,
    });
  } catch (error) {
    const repository = getRepository();
    await repository.log("error", "checkout_create_failed", {
      orderId,
      message: error instanceof Error ? error.message : "Unknown error",
      ...(error instanceof UniPayCheckoutError
        ? {
            endpoint: error.endpoint,
            requestPayload: error.requestPayload,
            responseStatus: error.responseStatus,
            responsePayload: error.responsePayload,
          }
        : {}),
    });

    return NextResponse.json(
      {
        error: error instanceof UniPayCheckoutError ? error.message : "გადახდის სესიის შექმნა ვერ მოხერხდა",
      },
      { status: error instanceof UniPayCheckoutError ? 502 : 500 },
    );
  }
}
