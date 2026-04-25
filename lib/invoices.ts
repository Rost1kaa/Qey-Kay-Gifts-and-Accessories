import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";

import type { Repository } from "@/lib/data/repository-types";
import { env, getMissingR2EnvKeys } from "@/lib/env";
import { uploadToR2 } from "@/lib/r2";
import type { OrderWithItems } from "@/lib/types";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 48;

function formatInvoiceDate(value: string | null | undefined) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

function formatInvoiceGel(value: number) {
  const amount = Number.isFinite(value) ? value : 0;
  return `${amount.toFixed(2)} GEL`;
}

export function createInvoiceNumber(order: OrderWithItems) {
  const paidDate = formatInvoiceDate(order.paid_at ?? order.created_at).replaceAll("-", "");
  const orderSuffix = order.id.replaceAll("-", "").slice(0, 12).toUpperCase();
  return `QEY-${paidDate}-${orderSuffix}`;
}

export function getInvoiceDownloadPath(orderId: string) {
  return `/api/invoices/${orderId}`;
}

export function toAbsoluteInvoiceUrl(invoiceUrl: string) {
  if (/^https?:\/\//i.test(invoiceUrl)) {
    return invoiceUrl;
  }

  const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  const pathPart = invoiceUrl.startsWith("/") ? invoiceUrl : `/${invoiceUrl}`;
  return `${baseUrl}${pathPart}`;
}

async function loadInvoiceFonts(pdfDoc: PDFDocument) {
  pdfDoc.registerFontkit(fontkit);

  const regularBytes = await readFile(path.join(process.cwd(), "public", "fonts", "bpg_nino_medium.otf"));
  const boldBytes = await readFile(path.join(process.cwd(), "public", "fonts", "bpg_nino_mkhedruli_bold.ttf"));

  const [regular, bold] = await Promise.all([
    pdfDoc.embedFont(regularBytes, { subset: true }),
    pdfDoc.embedFont(boldBytes, { subset: true }),
  ]);

  return { regular, bold };
}

function wrapText(text: string, maxWidth: number, font: { widthOfTextAtSize: (value: string, size: number) => number }, size: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
      continue;
    }

    if (line) {
      lines.push(line);
    }

    if (font.widthOfTextAtSize(word, size) <= maxWidth) {
      line = word;
      continue;
    }

    let fragment = "";
    for (const char of word) {
      const nextFragment = `${fragment}${char}`;
      if (font.widthOfTextAtSize(nextFragment, size) <= maxWidth) {
        fragment = nextFragment;
        continue;
      }
      if (fragment) {
        lines.push(fragment);
      }
      fragment = char;
    }
    line = fragment;
  }

  if (line) {
    lines.push(line);
  }

  return lines.length > 0 ? lines : [""];
}

export async function generateInvoicePdf(order: OrderWithItems) {
  if (!order.invoice_number) {
    throw new Error(`Cannot generate invoice PDF without invoice number for order ${order.id}`);
  }

  const pdfDoc = await PDFDocument.create();
  const { regular, bold } = await loadInvoiceFonts(pdfDoc);
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const black = rgb(0.07, 0.07, 0.07);
  const muted = rgb(0.35, 0.35, 0.35);
  const line = rgb(0.86, 0.86, 0.86);
  let y = PAGE_HEIGHT - PAGE_MARGIN;

  page.drawText("Qey", {
    x: PAGE_MARGIN,
    y,
    size: 26,
    font: bold,
    color: black,
  });

  page.drawText("Invoice", {
    x: PAGE_WIDTH - PAGE_MARGIN - 125,
    y: y + 4,
    size: 20,
    font: bold,
    color: black,
  });

  y -= 42;
  page.drawLine({
    start: { x: PAGE_MARGIN, y },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y },
    thickness: 1,
    color: line,
  });

  y -= 34;
  const details = [
    ["Invoice number", order.invoice_number],
    ["Order ID", order.id],
    ["Paid at", formatInvoiceDate(order.paid_at)],
    ["Customer", order.customer_name || "-"],
    ["Phone", order.customer_phone || "-"],
    ["Ship to", [order.ship_city, order.ship_address1, order.ship_address2].filter(Boolean).join(", ") || "-"],
  ];

  for (const [label, value] of details) {
    page.drawText(label, { x: PAGE_MARGIN, y, size: 10, font: bold, color: muted });
    const wrapped = wrapText(value, 330, regular, 10);
    wrapped.forEach((entry, index) => {
      page.drawText(entry, { x: 190, y: y - index * 14, size: 10, font: regular, color: black });
    });
    y -= Math.max(18, wrapped.length * 14);
  }

  y -= 18;
  page.drawText("Items", { x: PAGE_MARGIN, y, size: 14, font: bold, color: black });
  y -= 22;

  page.drawText("Product", { x: PAGE_MARGIN, y, size: 10, font: bold, color: muted });
  page.drawText("Qty", { x: 365, y, size: 10, font: bold, color: muted });
  page.drawText("Total", { x: 430, y, size: 10, font: bold, color: muted });
  y -= 10;
  page.drawLine({
    start: { x: PAGE_MARGIN, y },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y },
    thickness: 1,
    color: line,
  });
  y -= 18;

  for (const item of order.items) {
    const itemTotal = Number(item.unit_price_gel) * Number(item.qty);
    const nameLines = wrapText(item.product.name_ka, 280, regular, 10);
    nameLines.forEach((entry, index) => {
      page.drawText(entry, { x: PAGE_MARGIN, y: y - index * 14, size: 10, font: regular, color: black });
    });
    page.drawText(String(item.qty), { x: 370, y, size: 10, font: regular, color: black });
    page.drawText(formatInvoiceGel(itemTotal), { x: 430, y, size: 10, font: regular, color: black });
    y -= Math.max(24, nameLines.length * 14 + 8);
  }

  page.drawLine({
    start: { x: PAGE_MARGIN, y },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y },
    thickness: 1,
    color: line,
  });
  y -= 24;

  page.drawText("Total", { x: 365, y, size: 13, font: bold, color: black });
  page.drawText(formatInvoiceGel(Number(order.total_gel)), { x: 430, y, size: 13, font: bold, color: black });

  page.drawText("Generated by Qey after confirmed payment.", {
    x: PAGE_MARGIN,
    y: PAGE_MARGIN,
    size: 9,
    font: regular,
    color: muted,
  });

  return pdfDoc.save();
}

export async function ensureOrderInvoice(repository: Repository, order: OrderWithItems) {
  if (order.status !== "paid" && !order.paid_at) {
    return { order, invoiceReady: false, generated: false };
  }

  const invoiceNumber = order.invoice_number ?? createInvoiceNumber(order);
  let latest = await repository.reserveOrderInvoiceNumber(order.id, invoiceNumber);
  if (!latest) {
    return { order, invoiceReady: false, generated: false };
  }

  if (latest.invoice_number && latest.invoice_url) {
    return { order: latest, invoiceReady: true, generated: false };
  }

  try {
    const pdfBytes = await generateInvoicePdf(latest);
    let invoiceUrl = getInvoiceDownloadPath(latest.id);
    let storageMode = "protected_route";
    const missingR2 = getMissingR2EnvKeys();

    if (missingR2.length === 0) {
      try {
        const upload = await uploadToR2({
          key: `invoices/${latest.invoice_number}.pdf`,
          body: Buffer.from(pdfBytes),
          contentType: "application/pdf",
          cacheControl: "private, max-age=0, must-revalidate",
        });
        invoiceUrl = upload.url;
        storageMode = "r2";
      } catch (error) {
        await repository.log("error", "invoice_pdf_upload_failed", {
          orderId: latest.id,
          invoiceNumber: latest.invoice_number,
          message: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      await repository.log("warn", "invoice_pdf_r2_skipped", {
        orderId: latest.id,
        invoiceNumber: latest.invoice_number,
        missingR2,
      });
    }

    latest =
      (await repository.saveOrderInvoice(latest.id, {
        invoiceNumber: latest.invoice_number ?? invoiceNumber,
        invoiceUrl,
        invoiceGeneratedAt: new Date().toISOString(),
      })) ?? latest;

    await repository.log("info", "invoice_pdf_generated", {
      orderId: latest.id,
      invoiceNumber: latest.invoice_number,
      invoiceUrl: latest.invoice_url,
      storageMode,
    });

    return { order: latest, invoiceReady: Boolean(latest.invoice_number && latest.invoice_url), generated: true };
  } catch (error) {
    await repository.log("error", "invoice_pdf_generation_failed", {
      orderId: order.id,
      invoiceNumber,
      message: error instanceof Error ? error.message : "Unknown error",
    });

    return { order: latest, invoiceReady: false, generated: false };
  }
}
