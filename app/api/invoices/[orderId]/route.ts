import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { generateInvoicePdf } from "@/lib/invoices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ orderId: string }>;
}

function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function GET(_request: NextRequest, context: Context) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError(401, "Authentication required.");
  }

  const { orderId } = await context.params;
  const repository = getRepository();
  const order = await repository.getOrderById(orderId);

  if (!order) {
    return jsonError(404, "Invoice not found.");
  }

  const profile = await repository.getProfileByUserId(user.id);
  const canRead = order.user_id === user.id || profile?.role === "admin";
  if (!canRead) {
    return jsonError(403, "Access denied.");
  }

  if (order.status !== "paid" || !order.invoice_number || !order.invoice_url) {
    return jsonError(404, "Invoice is not available for this order.");
  }

  const pdfBytes = await generateInvoicePdf(order);
  const pdfBody = pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength) as ArrayBuffer;
  const fileName = `${order.invoice_number}.pdf`;

  return new NextResponse(pdfBody, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}
