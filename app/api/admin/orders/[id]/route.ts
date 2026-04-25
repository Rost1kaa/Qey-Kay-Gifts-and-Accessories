import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { sendOrderStatusNotification } from "@/lib/order-notifications";
import { adminOrderUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function PATCH(request: NextRequest, context: Context) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return jsonError(403, "წვდომა აკრძალულია.");
  }

  const { id } = await context.params;
  const repository = getRepository();
  const current = await repository.getOrderById(id);

  if (!current) {
    return jsonError(404, "შეკვეთა ვერ მოიძებნა.");
  }

  const parsed = adminOrderUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "არასწორი მონაცემები.");
  }

  const payload = parsed.data;
  const fulfillmentChanged = payload.fulfillment !== undefined && payload.fulfillment !== current.fulfillment;
  const next = await repository.updateOrderForAdmin(id, {
    fulfillment: payload.fulfillment,
    admin_note: payload.admin_note,
  });

  if (!next) {
    return jsonError(404, "შეკვეთა ვერ მოიძებნა.");
  }

  if (fulfillmentChanged && payload.fulfillment) {
    await sendOrderStatusNotification(repository, next, payload.fulfillment);
  }

  return NextResponse.json({ order: next });
}
