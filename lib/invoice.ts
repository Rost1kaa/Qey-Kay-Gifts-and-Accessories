import "server-only";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { uploadToR2 } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { OrderWithItems } from "@/lib/types";

const SHOP_NAME = "qey.ge";
const CURRENCY_LABEL = "GEL";

// ─── Invoice Number Allocation ────────────────────────────────────────────────

// Returns INV-{YEAR}-{NNNN} sequential number.
// Reads the current max for the year and increments by 1.
// The caller must save it to the orders table which has a UNIQUE INDEX on invoice_number
// (nulls excluded) — a concurrent conflict will surface as a unique-violation error.
export async function allocateInvoiceNumber(year: number): Promise<string> {
  const client = createSupabaseAdminClient();
  if (!client) throw new Error("Supabase is not configured");

  const prefix = `INV-${year}-`;

  const { data, error } = await client
    .from("orders")
    .select("invoice_number")
    .like("invoice_number", `${prefix}%`)
    .not("invoice_number", "is", null)
    .order("invoice_number", { ascending: false })
    .limit(1);

  if (error) throw error;

  let nextSeq = 1;
  if (data && data.length > 0 && typeof data[0].invoice_number === "string") {
    const suffix = data[0].invoice_number.slice(prefix.length);
    const parsed = parseInt(suffix, 10);
    if (!isNaN(parsed) && parsed > 0) nextSeq = parsed + 1;
  }

  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}

// ─── PDF Rendering Helpers ────────────────────────────────────────────────────

function formatGel(amount: number): string {
  return `${amount.toFixed(2)} ${CURRENCY_LABEL}`;
}

// Georgian characters (U+10D0–U+10FF) cannot render in embedded standard Latin fonts.
// We substitute them with '?' so the PDF structure remains valid and all numbers are correct.
// Customers still get full Georgian details in their HTML confirmation email.
function safeLatinText(value: string): string {
  return value.replace(/[^\x00-\x7E]/g, "?");
}

function drawHRule(
  page: ReturnType<PDFDocument["addPage"]>,
  y: number,
  xStart: number,
  xEnd: number,
) {
  page.drawLine({
    start: { x: xStart, y },
    end: { x: xEnd, y },
    thickness: 0.5,
    color: rgb(0.8, 0.8, 0.8),
  });
}

// ─── PDF Builder ──────────────────────────────────────────────────────────────

export async function buildInvoicePdf(order: OrderWithItems, invoiceNumber: string): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Invoice ${invoiceNumber}`);
  pdfDoc.setAuthor(SHOP_NAME);
  pdfDoc.setCreator(SHOP_NAME);
  pdfDoc.setProducer(SHOP_NAME);
  pdfDoc.setCreationDate(new Date());

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page = pdfDoc.addPage([595.28, 841.89]); // A4 portrait (pts)
  const { width, height } = page.getSize();
  const margin = 52;
  const contentWidth = width - margin * 2;

  let y = height - margin;

  // ── Header ──────────────────────────────────────────────────────────────────
  page.drawText(SHOP_NAME.toUpperCase(), {
    x: margin,
    y,
    size: 22,
    font: boldFont,
    color: rgb(0.05, 0.05, 0.05),
  });

  page.drawText("INVOICE", {
    x: width - margin - boldFont.widthOfTextAtSize("INVOICE", 22),
    y,
    size: 22,
    font: boldFont,
    color: rgb(0.05, 0.05, 0.05),
  });

  y -= 34;
  drawHRule(page, y, margin, width - margin);
  y -= 20;

  // ── Invoice Metadata ─────────────────────────────────────────────────────────
  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const metaRows: [string, string][] = [
    ["Invoice Number:", invoiceNumber],
    ["Date:", dateStr],
    ["Order Reference:", order.id.slice(0, 8).toUpperCase()],
    ["Currency:", CURRENCY_LABEL],
  ];

  for (const [label, value] of metaRows) {
    page.drawText(label, {
      x: margin,
      y,
      size: 10,
      font,
      color: rgb(0.45, 0.45, 0.45),
    });
    page.drawText(value, {
      x: margin + 130,
      y,
      size: 10,
      font: boldFont,
      color: rgb(0.05, 0.05, 0.05),
    });
    y -= 17;
  }

  y -= 8;
  drawHRule(page, y, margin, width - margin);
  y -= 22;

  // ── Customer Section ─────────────────────────────────────────────────────────
  page.drawText("BILL TO", {
    x: margin,
    y,
    size: 9,
    font: boldFont,
    color: rgb(0.5, 0.5, 0.5),
  });
  y -= 15;

  if (order.customer_name) {
    page.drawText(safeLatinText(order.customer_name), {
      x: margin,
      y,
      size: 10,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= 15;
  }

  if (order.ship_city || order.ship_country) {
    const addressParts = [order.ship_address1, order.ship_city, order.ship_country]
      .filter(Boolean)
      .map((s) => safeLatinText(s as string));
    page.drawText(addressParts.join(", "), {
      x: margin,
      y,
      size: 10,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= 15;
  }

  y -= 10;
  drawHRule(page, y, margin, width - margin);
  y -= 22;

  // ── Items Table Header ───────────────────────────────────────────────────────
  const colItem = margin;
  const colQty = margin + contentWidth * 0.58;
  const colUnit = margin + contentWidth * 0.70;
  const colTotal = margin + contentWidth * 0.86;

  page.drawText("ITEM", { x: colItem, y, size: 9, font: boldFont, color: rgb(0.5, 0.5, 0.5) });
  page.drawText("QTY", { x: colQty, y, size: 9, font: boldFont, color: rgb(0.5, 0.5, 0.5) });
  page.drawText("UNIT PRICE", { x: colUnit, y, size: 9, font: boldFont, color: rgb(0.5, 0.5, 0.5) });
  page.drawText("TOTAL", { x: colTotal, y, size: 9, font: boldFont, color: rgb(0.5, 0.5, 0.5) });
  y -= 7;
  drawHRule(page, y, margin, width - margin);
  y -= 15;

  // ── Items Rows ───────────────────────────────────────────────────────────────
  const maxNameWidthPts = contentWidth * 0.55;

  for (const item of order.items) {
    if (y < margin + 80) break; // avoid overflow; multi-page not implemented

    const rawName = item.product.name_ka;
    const safeName = safeLatinText(rawName);
    const qty = Number(item.qty);
    const unitPrice = Number(item.unit_price_gel);
    const lineTotal = qty * unitPrice;

    // Naive word-wrap for item name
    const words = safeName.split(" ");
    const nameLines: string[] = [];
    let currentLine = "";

    for (const word of words) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(test, 10) > maxNameWidthPts && currentLine) {
        nameLines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) nameLines.push(currentLine);

    // First line gets qty, unit price, and total
    page.drawText(nameLines[0] ?? "", { x: colItem, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
    page.drawText(String(qty), { x: colQty, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
    page.drawText(formatGel(unitPrice), { x: colUnit, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
    page.drawText(formatGel(lineTotal), { x: colTotal, y, size: 10, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
    y -= 15;

    for (let li = 1; li < nameLines.length; li++) {
      page.drawText(nameLines[li] ?? "", { x: colItem, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
      y -= 15;
    }
  }

  y -= 6;
  drawHRule(page, y, margin, width - margin);
  y -= 22;

  // ── Total ────────────────────────────────────────────────────────────────────
  page.drawText("TOTAL", {
    x: colUnit,
    y,
    size: 12,
    font: boldFont,
    color: rgb(0.05, 0.05, 0.05),
  });
  page.drawText(formatGel(Number(order.total_gel)), {
    x: colTotal,
    y,
    size: 12,
    font: boldFont,
    color: rgb(0.05, 0.05, 0.05),
  });

  y -= 30;
  drawHRule(page, y, margin, width - margin);
  y -= 18;

  // ── Footer ───────────────────────────────────────────────────────────────────
  page.drawText(`Thank you for shopping at ${SHOP_NAME}`, {
    x: margin,
    y,
    size: 9,
    font,
    color: rgb(0.55, 0.55, 0.55),
  });

  return pdfDoc.save();
}

// ─── Orchestrator ─────────────────────────────────────────────────────────────

export interface InvoiceResult {
  invoiceNumber: string;
  invoiceUrl: string;
  invoiceGeneratedAt: string;
}

// Generates a PDF invoice and uploads it to R2.
// Does NOT save anything to the DB — the caller does that so it can be done atomically.
export async function generateAndStoreInvoice(order: OrderWithItems): Promise<InvoiceResult> {
  const year = new Date().getFullYear();

  console.log(`[invoice] Allocating invoice number for order ${order.id} (year ${year})`);
  const invoiceNumber = await allocateInvoiceNumber(year);
  console.log(`[invoice] Allocated: ${invoiceNumber}`);

  console.log(`[invoice] Building PDF for ${invoiceNumber}`);
  const pdfBytes = await buildInvoicePdf(order, invoiceNumber);

  const key = `invoices/${year}/${invoiceNumber}.pdf`;
  console.log(`[invoice] Uploading PDF to R2 at key: ${key}`);
  const { url } = await uploadToR2({
    key,
    body: Buffer.from(pdfBytes),
    contentType: "application/pdf",
    cacheControl: "private, max-age=86400",
  });

  const invoiceGeneratedAt = new Date().toISOString();
  console.log(`[invoice] PDF stored at: ${url}`);

  return { invoiceNumber, invoiceUrl: url, invoiceGeneratedAt };
}
