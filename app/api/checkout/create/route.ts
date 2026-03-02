import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { env } from "@/lib/env";
import { createUniPayCheckoutSession } from "@/lib/payments/unipay-client";
import { checkoutCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const payload = checkoutCreateSchema.parse(await request.json());
    const repository = getRepository();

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

      if (product.stock < item.qty) {
        return NextResponse.json(
          {
            error: `${product.name_ka}-სთვის საკმარისი მარაგი არ არის`,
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

    const currentUser = await getCurrentUser();

    const order = await repository.createOrder({
      userId: currentUser?.id ?? null,
      items: orderItems,
      totalGel,
      paymentProvider: "unipay",
      status: "pending_payment",
    });

    await repository.addOrderItems(order.id, orderItems);

    const successUrl = `${env.NEXT_PUBLIC_SITE_URL}/checkout/success?order_id=${order.id}`;
    const cancelUrl = `${env.NEXT_PUBLIC_SITE_URL}/checkout/cancel?order_id=${order.id}`;

    const session = await createUniPayCheckoutSession({
      orderId: order.id,
      totalGel,
      title: `Qey Order ${order.id.slice(0, 8)}`,
      description: `Order ${order.id}`,
      successUrl,
      cancelUrl,
    });

    await repository.updateOrderPaymentIntent(order.id, session.invoiceId);

    return NextResponse.json({
      orderId: order.id,
      paymentIntentId: session.invoiceId,
      redirectUrl: session.redirectUrl,
      isMock: session.isMock,
    });
  } catch (error) {
    const repository = getRepository();
    await repository.log("error", "checkout_create_failed", {
      message: error instanceof Error ? error.message : "Unknown error",
    });

    return NextResponse.json(
      {
        error: "გადახდის სესიის შექმნა ვერ მოხერხდა",
      },
      { status: 500 },
    );
  }
}
