import "server-only";

import nodemailer from "nodemailer";

import { env } from "@/lib/env";
import type { FulfillmentStatus } from "@/lib/types";

export interface OrderEmailItem {
  name: string;
  quantity: number;
  unitPriceGel: number;
}

export interface SendOrderConfirmationEmailInput {
  to: string;
  orderId: string;
  items: OrderEmailItem[];
  totalGel: number;
  invoiceUrl?: string;
}

export interface SendOrderStatusEmailInput {
  to: string;
  orderId: string;
  items: OrderEmailItem[];
  totalGel: number;
  fulfillmentStatus: FulfillmentStatus;
}

export interface SendContactFormEmailInput {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
}

export interface EmailSendResult {
  sent: boolean;
  skipped: boolean;
  reason?: "missing_config" | "missing_recipient";
  messageId?: string;
}

interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

interface DeliverEmailOptions {
  fromAddress?: string;
  replyTo?: string;
}

interface StatusEmailContent {
  statusLabel: string;
  message: string;
}

const CONTACT_FORM_EMAIL = "contact@qey.ge";

const statusEmailContentMap: Record<FulfillmentStatus, StatusEmailContent> = {
  new: {
    statusLabel: "შეკვეთა მიღებულია",
    message: "თქვენი შეკვეთა მიღებულია და დამუშავება დაწყებულია.",
  },
  packing: {
    statusLabel: "იფუთება",
    message: "თქვენი შეკვეთა ამჟამად იფუთება.",
  },
  shipped: {
    statusLabel: "გზაშია",
    message: "თქვენი შეკვეთა გზაშია.",
  },
  delivered: {
    statusLabel: "ჩაბარდა",
    message: "თქვენი შეკვეთა წარმატებით ჩაბარდა.",
  },
  canceled: {
    statusLabel: "გაუქმდა",
    message: "თქვენი შეკვეთის სტატუსი გაუქმებულად განახლდა.",
  },
};

let transporter: nodemailer.Transporter | null = null;

function hasAnySmtpConfig() {
  return Boolean(env.SMTP_HOST || env.SMTP_USER || env.SMTP_PASS);
}

function isSmtpConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function getTransporter() {
  if (!hasAnySmtpConfig()) {
    return null;
  }

  if (!isSmtpConfigured()) {
    throw new Error("SMTP configuration is incomplete. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
}

function getOrdersFromAddress() {
  return env.SMTP_FROM_ORDERS || env.SMTP_FROM_EMAIL;
}

function getContactFromAddress() {
  return env.SMTP_FROM_CONTACT || env.SMTP_FROM_EMAIL;
}

function formatGel(amount: number) {
  return new Intl.NumberFormat("ka-GE", {
    style: "currency",
    currency: "GEL",
    maximumFractionDigits: 2,
  }).format(amount);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatOrderCode(orderId: string) {
  return orderId.slice(0, 8).toUpperCase();
}

function renderItems(items: OrderEmailItem[]) {
  return items
    .map(
      (item) => `
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #ececec; color: #111111; font-size: 14px;">
            ${escapeHtml(item.name)}
          </td>
          <td style="padding: 10px 0; border-bottom: 1px solid #ececec; color: #555555; font-size: 14px; text-align: center;">
            ${item.quantity}
          </td>
          <td style="padding: 10px 0; border-bottom: 1px solid #ececec; color: #111111; font-size: 14px; text-align: right;">
            ${escapeHtml(formatGel(item.unitPriceGel * item.quantity))}
          </td>
        </tr>
      `,
    )
    .join("");
}

function renderLayout(title: string, intro: string, summaryTitle: string, summaryBody: string, closing: string) {
  return `
    <!doctype html>
    <html lang="ka">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapeHtml(title)}</title>
      </head>
      <body style="margin: 0; padding: 24px 12px; background: #f5f5f5; font-family: Arial, sans-serif; color: #111111;">
        <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" style="border-collapse: collapse;">
          <tr>
            <td align="center">
              <table
                role="presentation"
                width="100%"
                cellPadding="0"
                cellSpacing="0"
                style="max-width: 640px; border-collapse: collapse; background: #ffffff; border: 1px solid #e8e8e8;"
              >
                <tr>
                  <td style="padding: 40px 32px 24px; text-align: center;">
                    <p style="margin: 0 0 12px; font-size: 13px; letter-spacing: 0.16em; text-transform: uppercase; color: #777777;">
                      Qey
                    </p>
                    <h1 style="margin: 0; font-size: 30px; line-height: 1.2; font-weight: 600; color: #111111;">
                      ${escapeHtml(title)}
                    </h1>
                    <p style="margin: 16px auto 0; max-width: 480px; font-size: 15px; line-height: 1.8; color: #555555;">
                      ${escapeHtml(intro)}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 32px 32px;">
                    <div style="border: 1px solid #ececec; background: #fafafa; padding: 24px;">
                      <h2 style="margin: 0 0 16px; font-size: 18px; font-weight: 600; color: #111111;">
                        ${escapeHtml(summaryTitle)}
                      </h2>
                      ${summaryBody}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 32px 32px;">
                    <p style="margin: 0; font-size: 14px; line-height: 1.8; color: #555555;">
                      ${escapeHtml(closing)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

function buildOrderSummary(orderId: string, items: OrderEmailItem[], totalGel: number, statusLabel: string) {
  return `
    <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" style="border-collapse: collapse;">
      <tr>
        <td style="padding: 0 0 10px; font-size: 14px; color: #555555;">შეკვეთის ნომერი</td>
        <td style="padding: 0 0 10px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
          #${escapeHtml(formatOrderCode(orderId))}
        </td>
      </tr>
      <tr>
        <td style="padding: 0 0 10px; font-size: 14px; color: #555555;">სტატუსი</td>
        <td style="padding: 0 0 10px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
          ${escapeHtml(statusLabel)}
        </td>
      </tr>
      <tr>
        <td colSpan="2" style="padding: 12px 0 6px; font-size: 14px; color: #111111; font-weight: 600;">პროდუქტები</td>
      </tr>
      <tr>
        <td colSpan="2">
          <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" style="border-collapse: collapse;">
            <thead>
              <tr>
                <th align="left" style="padding: 8px 0; border-bottom: 1px solid #dcdcdc; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #777777;">პროდუქტი</th>
                <th align="center" style="padding: 8px 0; border-bottom: 1px solid #dcdcdc; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #777777;">რაოდენობა</th>
                <th align="right" style="padding: 8px 0; border-bottom: 1px solid #dcdcdc; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #777777;">ჯამი</th>
              </tr>
            </thead>
            <tbody>
              ${renderItems(items)}
            </tbody>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding: 18px 0 0; font-size: 14px; color: #555555;">ჯამური თანხა</td>
        <td style="padding: 18px 0 0; font-size: 16px; text-align: right; color: #111111; font-weight: 700;">
          ${escapeHtml(formatGel(totalGel))}
        </td>
      </tr>
    </table>
  `;
}

async function sendWithTransporter(
  activeTransporter: nodemailer.Transporter,
  to: string,
  content: EmailContent,
  fromAddress: string,
  replyTo?: string,
) {
  return activeTransporter.sendMail({
    from: {
      name: env.SMTP_FROM_NAME,
      address: fromAddress,
    },
    to,
    subject: content.subject,
    html: content.html,
    text: content.text,
    replyTo,
  });
}

async function deliverEmail(to: string, content: EmailContent, options: DeliverEmailOptions = {}): Promise<EmailSendResult> {
  const normalizedRecipient = to.trim();
  if (!normalizedRecipient) {
    return {
      sent: false,
      skipped: true,
      reason: "missing_recipient",
    };
  }

  const activeTransporter = getTransporter();
  if (!activeTransporter) {
    console.warn("Transactional email skipped because SMTP configuration is incomplete.");
    return {
      sent: false,
      skipped: true,
      reason: "missing_config",
    };
  }

  const primaryFromAddress = options.fromAddress?.trim() || env.SMTP_FROM_EMAIL;

  try {
    const info = await sendWithTransporter(
      activeTransporter,
      normalizedRecipient,
      content,
      primaryFromAddress,
      options.replyTo,
    );

    return {
      sent: true,
      skipped: false,
      messageId: info.messageId,
    };
  } catch (primaryError) {
    if (primaryFromAddress === env.SMTP_FROM_EMAIL) {
      throw primaryError;
    }

    console.warn("Alias sender failed, retrying with default SMTP_FROM_EMAIL.", primaryError);

    const fallbackInfo = await sendWithTransporter(
      activeTransporter,
      normalizedRecipient,
      content,
      env.SMTP_FROM_EMAIL,
      options.replyTo,
    );

    return {
      sent: true,
      skipped: false,
      messageId: fallbackInfo.messageId,
    };
  }
}

export function getOrderStatusEmailContent(status: FulfillmentStatus) {
  return statusEmailContentMap[status];
}

export async function sendOrderConfirmationEmail(input: SendOrderConfirmationEmailInput) {
  const statusLabel = "შეკვეთა მიღებულია";
  const intro =
    "თქვენი შეკვეთა წარმატებით დადასტურდა. შეკვეთა მიღებულია და დამუშავდება უახლოეს პერიოდში.";
  const summary = buildOrderSummary(input.orderId, input.items, input.totalGel, statusLabel);
  const closing =
    "გმადლობთ, რომ აირჩიეთ Qey. საჭიროების შემთხვევაში მალე დაგიკავშირდებით.";

  const invoiceSection = input.invoiceUrl
    ? `
        <tr>
          <td style="padding: 24px 32px 0;">
            <a
              href="${escapeHtml(input.invoiceUrl)}"
              style="
                display: inline-block;
                padding: 12px 28px;
                background: #111111;
                color: #ffffff;
                text-decoration: none;
                font-size: 14px;
                font-weight: 600;
                letter-spacing: 0.04em;
              "
            >ინვოისის გადმოწერა / Download Invoice</a>
          </td>
        </tr>
      `
    : "";

  const htmlBody = `
    <!doctype html>
    <html lang="ka">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>შეკვეთა დადასტურდა – Qey</title>
      </head>
      <body style="margin: 0; padding: 24px 12px; background: #f5f5f5; font-family: Arial, sans-serif; color: #111111;">
        <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" style="border-collapse: collapse;">
          <tr>
            <td align="center">
              <table
                role="presentation"
                width="100%"
                cellPadding="0"
                cellSpacing="0"
                style="max-width: 640px; border-collapse: collapse; background: #ffffff; border: 1px solid #e8e8e8;"
              >
                <tr>
                  <td style="padding: 40px 32px 24px; text-align: center;">
                    <p style="margin: 0 0 12px; font-size: 13px; letter-spacing: 0.16em; text-transform: uppercase; color: #777777;">
                      Qey
                    </p>
                    <h1 style="margin: 0; font-size: 30px; line-height: 1.2; font-weight: 600; color: #111111;">
                      ${escapeHtml("მადლობა თქვენი შეკვეთისთვის")}
                    </h1>
                    <p style="margin: 16px auto 0; max-width: 480px; font-size: 15px; line-height: 1.8; color: #555555;">
                      ${escapeHtml(intro)}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 32px 32px;">
                    <div style="border: 1px solid #ececec; background: #fafafa; padding: 24px;">
                      <h2 style="margin: 0 0 16px; font-size: 18px; font-weight: 600; color: #111111;">
                        ${escapeHtml("შეკვეთის დეტალები")}
                      </h2>
                      ${summary}
                    </div>
                  </td>
                </tr>
                ${invoiceSection}
                <tr>
                  <td style="padding: 24px 32px 32px;">
                    <p style="margin: 0; font-size: 14px; line-height: 1.8; color: #555555;">
                      ${escapeHtml(closing)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  const textLines = [
    "მადლობა თქვენი შეკვეთისთვის",
    "",
    "თქვენი შეკვეთა წარმატებით დადასტურდა.",
    `შეკვეთის ნომერი: #${formatOrderCode(input.orderId)}`,
    `სტატუსი: ${statusLabel}`,
    "",
    "პროდუქტები:",
    ...input.items.map((item) => `- ${item.name} x ${item.quantity} — ${formatGel(item.unitPriceGel * item.quantity)}`),
    "",
    `ჯამური თანხა: ${formatGel(input.totalGel)}`,
  ];

  if (input.invoiceUrl) {
    textLines.push("", `ინვოისი: ${input.invoiceUrl}`);
  }

  textLines.push("", closing);

  return deliverEmail(
    input.to,
    {
      subject: "შეკვეთა დადასტურდა – Qey",
      html: htmlBody,
      text: textLines.join("\n"),
    },
    { fromAddress: getOrdersFromAddress() },
  );
}

export async function sendOrderStatusEmail(input: SendOrderStatusEmailInput) {
  const statusContent = getOrderStatusEmailContent(input.fulfillmentStatus);
  const intro = `${statusContent.message} ქვემოთ იხილავთ თქვენი შეკვეთის ძირითად დეტალებს.`;
  const summary = buildOrderSummary(input.orderId, input.items, input.totalGel, statusContent.statusLabel);
  const closing = "გმადლობთ, რომ სარგებლობთ Qey-ით.";

  return deliverEmail(
    input.to,
    {
      subject: "თქვენი შეკვეთის სტატუსი განახლდა – Qey",
      html: renderLayout("შეკვეთის განახლება", intro, "განახლებული ინფორმაცია", summary, closing),
      text: [
        "თქვენი შეკვეთის სტატუსი განახლდა",
        "",
        statusContent.message,
        `შეკვეთის ნომერი: #${formatOrderCode(input.orderId)}`,
        `სტატუსი: ${statusContent.statusLabel}`,
        "",
        "პროდუქტები:",
        ...input.items.map((item) => `- ${item.name} x ${item.quantity} — ${formatGel(item.unitPriceGel * item.quantity)}`),
        "",
        `ჯამური თანხა: ${formatGel(input.totalGel)}`,
        "",
        closing,
      ].join("\n"),
    },
    { fromAddress: getOrdersFromAddress() },
  );
}

export async function sendContactFormEmail(input: SendContactFormEmailInput): Promise<EmailSendResult> {
  const html = `
    <!doctype html>
    <html lang="ka">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>ახალი შეტყობინება კონტაქტის ფორმიდან</title>
      </head>
      <body style="margin: 0; padding: 24px 12px; background: #f5f5f5; font-family: Arial, sans-serif; color: #111111;">
        <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" style="border-collapse: collapse;">
          <tr>
            <td align="center">
              <table
                role="presentation"
                width="100%"
                cellPadding="0"
                cellSpacing="0"
                style="max-width: 640px; border-collapse: collapse; background: #ffffff; border: 1px solid #e8e8e8;"
              >
                <tr>
                  <td style="padding: 32px;">
                    <p style="margin: 0 0 10px; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: #777777;">
                      Qey
                    </p>
                    <h1 style="margin: 0 0 24px; font-size: 28px; line-height: 1.2; color: #111111;">
                      ახალი შეტყობინება კონტაქტის ფორმიდან
                    </h1>
                    <table role="presentation" width="100%" cellPadding="0" cellSpacing="0" style="border-collapse: collapse;">
                      <tr>
                        <td style="padding: 0 0 12px; font-size: 14px; color: #555555;">სახელი</td>
                        <td style="padding: 0 0 12px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
                          ${escapeHtml(input.firstName)}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 12px; font-size: 14px; color: #555555;">გვარი</td>
                        <td style="padding: 0 0 12px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
                          ${escapeHtml(input.lastName)}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 12px; font-size: 14px; color: #555555;">ელფოსტა</td>
                        <td style="padding: 0 0 12px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
                          ${escapeHtml(input.email)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan="2" style="padding: 20px 0 10px; font-size: 14px; color: #555555;">ტექსტი</td>
                      </tr>
                      <tr>
                        <td colSpan="2" style="padding: 16px; background: #fafafa; border: 1px solid #ececec; font-size: 15px; line-height: 1.8; color: #111111;">
                          ${escapeHtml(input.message).replaceAll("\n", "<br />")}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  const text = [
    "ახალი შეტყობინება კონტაქტის ფორმიდან",
    "",
    `სახელი: ${input.firstName}`,
    `გვარი: ${input.lastName}`,
    `ელფოსტა: ${input.email}`,
    "",
    "ტექსტი:",
    input.message,
  ].join("\n");

  return deliverEmail(
    CONTACT_FORM_EMAIL,
    {
      subject: "ახალი შეტყობინება კონტაქტის ფორმიდან",
      html,
      text,
    },
    {
      fromAddress: getContactFromAddress(),
      replyTo: input.email,
    },
  );
}
