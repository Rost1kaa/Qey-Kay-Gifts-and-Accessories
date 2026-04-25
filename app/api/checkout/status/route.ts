import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getOrderId(request: Request) {
  const url = new URL(request.url);
  const value = url.searchParams.get("orderId") ?? url.searchParams.get("order_id");
  return typeof value === "string" ? value.trim() : "";
}

export async function GET(request: Request) {
  const repository = getRepository();
  const orderId = getOrderId(request);

  if (!orderId) {
    return NextResponse.json(
      {
        ok: false,
        error: "გადახდის სტატუსის ავტომატურად შემოწმება ვერ მოხერხდა.",
      },
      { status: 400 },
    );
  }

  try {
    const order = await repository.getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        {
          ok: false,
          error: "შეკვეთა ვერ მოიძებნა.",
        },
        { status: 404 },
      );
    }

    const items = Array.isArray(order.items) ? order.items : [];
    const productIds = items.map((item) => item.product_id).filter(Boolean);
    const totalGel = Number(order.total_gel || 0);

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      status: order.status,
      paymentStatus: order.payment_status,
      paid: Boolean(order.status === "paid" || order.paid_at),
      invoiceNumber: order.status === "paid" ? order.invoice_number : null,
      invoiceUrl: order.status === "paid" ? order.invoice_url : null,
      totalGel: Number.isFinite(totalGel) ? totalGel : 0,
      productIds,
    });
  } catch (error) {
    console.error("checkout_status_failed", {
      orderId,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    await repository
      .log("error", "checkout_status_failed", {
        orderId,
        message: error instanceof Error ? error.message : "Unknown error",
      })
      .catch(() => null);

    return NextResponse.json(
      {
        ok: false,
        error: "გადახდის სტატუსის შემოწმება ვერ მოხერხდა.",
      },
      { status: 500 },
    );
  }
}
