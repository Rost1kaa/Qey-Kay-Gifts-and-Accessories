import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";

import { env } from "@/lib/env";
import { uploadToR2 } from "@/lib/r2";
import type { OrderWithItems, Profile } from "@/lib/types";
import { formatGel } from "@/lib/utils";

interface GenerateInvoicePdfInput {
  order: OrderWithItems;
  invoiceNumber: string;
  customerEmail: string | null;
  profile: Profile | null;
}

function formatDate(value: string | null) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

function truncate(value: string, maxLength: number) {
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

function drawTextLines(options: {
  page: import("pdf-lib").PDFPage;
  text: string;
  x: number;
  y: number;
  size: number;
  font: import("pdf-lib").PDFFont;
  color?: ReturnType<typeof rgb>;
  lineHeight?: number;
}) {
  const lines = options.text.split("\n");
  const lineHeight = options.lineHeight ?? options.size + 5;

  lines.forEach((line, index) => {
    options.page.drawText(line, {
      x: options.x,
      y: options.y - index * lineHeight,
      size: options.size,
      font: options.font,
      color: options.color ?? rgb(0.08, 0.08, 0.08),
    });
  });

  return options.y - lines.length * lineHeight;
}

export async function generateInvoicePdf(input: GenerateInvoicePdfInput) {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontPath = path.join(process.cwd(), "public", "fonts", "bpg_nino_medium.otf");
  const fontBytes = await readFile(fontPath);
  const font = await pdfDoc.embedFont(fontBytes);

  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 48;
  let y = height - margin;

  page.drawText("Qey", { x: margin, y, size: 26, font, color: rgb(0.05, 0.05, 0.05) });
  page.drawText("INVOICE", { x: width - margin - 96, y: y + 2, size: 16, font, color: rgb(0.25, 0.25, 0.25) });
  y -= 42;

  y = drawTextLines({
    page,
    x: margin,
    y,
    size: 11,
    font,
    color: rgb(0.25, 0.25, 0.25),
    text: [
      `ინვოისის ნომერი: ${input.invoiceNumber}`,
      `შეკვეთა: ${input.order.id}`,
      `გადახდის თარიღი: ${formatDate(input.order.paid_at)}`,
      `ვალუტა: GEL`,
    ].join("\n"),
  });

  y -= 24;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: rgb(0.86, 0.86, 0.86) });
  y -= 28;

  const customerInfo = [
    "მომხმარებელი",
    `სახელი: ${input.order.customer_name || input.profile?.full_name || "-"}`,
    `ელფოსტა: ${input.customerEmail || input.profile?.email || "-"}`,
    `ტელეფონი: ${input.order.customer_phone || input.profile?.phone || "-"}`,
    `მისამართი: ${[input.order.ship_city, input.order.ship_address1, input.order.ship_address2].filter(Boolean).join(", ") || "-"}`,
  ].join("\n");

  const companyInfo = [
    "კომპანია / მაღაზია",
    "Qey",
    `ვებგვერდი: ${env.NEXT_PUBLIC_SITE_URL}`,
    "ვალუტა: GEL",
  ].join("\n");

  drawTextLines({ page, x: margin, y, size: 10, font, text: customerInfo, lineHeight: 16 });
  y = drawTextLines({ page, x: 335, y, size: 10, font, text: companyInfo, lineHeight: 16 });
  y -= 26;

  page.drawText("პროდუქტი", { x: margin, y, size: 10, font, color: rgb(0.35, 0.35, 0.35) });
  page.drawText("რაოდ.", { x: 330, y, size: 10, font, color: rgb(0.35, 0.35, 0.35) });
  page.drawText("ერთ. ფასი", { x: 390, y, size: 10, font, color: rgb(0.35, 0.35, 0.35) });
  page.drawText("ჯამი", { x: 500, y, size: 10, font, color: rgb(0.35, 0.35, 0.35) });
  y -= 10;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: rgb(0.86, 0.86, 0.86) });
  y -= 18;

  input.order.items.forEach((item) => {
    const qty = Number(item.qty);
    const unitPrice = Number(item.unit_price_gel);
    page.drawText(truncate(item.product.name_ka, 48), { x: margin, y, size: 10, font });
    page.drawText(String(qty), { x: 330, y, size: 10, font });
    page.drawText(formatGel(unitPrice), { x: 390, y, size: 10, font });
    page.drawText(formatGel(unitPrice * qty), { x: 500, y, size: 10, font });
    y -= 20;
  });

  y -= 8;
  page.drawLine({ start: { x: 360, y }, end: { x: width - margin, y }, thickness: 1, color: rgb(0.2, 0.2, 0.2) });
  y -= 22;
  page.drawText("სულ:", { x: 390, y, size: 13, font, color: rgb(0.05, 0.05, 0.05) });
  page.drawText(formatGel(Number(input.order.total_gel)), { x: 470, y, size: 13, font, color: rgb(0.05, 0.05, 0.05) });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

export async function uploadInvoicePdf(input: GenerateInvoicePdfInput) {
  const pdf = await generateInvoicePdf(input);
  const key = `invoices/${input.invoiceNumber}.pdf`;

  return uploadToR2({
    key,
    body: pdf,
    contentType: "application/pdf",
    cacheControl: "private, max-age=31536000",
  });
}
