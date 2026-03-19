import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

import { env } from "@/lib/env";
import { contactFormSchema } from "@/lib/validation";

export const runtime = "nodejs";

const contactRequestSchema = contactFormSchema.extend({
  token: z.string().min(1, "CAPTCHA ვერიფიკაცია სავალდებულოა."),
});

interface RecaptchaVerifyResponse {
  success?: boolean;
  challenge_ts?: string;
  hostname?: string;
  "error-codes"?: string[];
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function POST(request: Request) {
  const parsed = contactRequestSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "არასწორი მოთხოვნა." }, { status: 400 });
  }

  if (!env.RECAPTCHA_SECRET_KEY) {
    return NextResponse.json(
      { success: false, error: "reCAPTCHA სერვერის კონფიგურაცია არ არის მითითებული." },
      { status: 500 },
    );
  }

  const verifyBody = new URLSearchParams({
    secret: env.RECAPTCHA_SECRET_KEY,
    response: parsed.data.token,
  });

  const verifyResponse = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: verifyBody.toString(),
    cache: "no-store",
  });

  if (!verifyResponse.ok) {
    return NextResponse.json({ success: false, error: "CAPTCHA სერვისი მიუწვდომელია." }, { status: 502 });
  }

  const verifyData = (await verifyResponse.json()) as RecaptchaVerifyResponse;

  if (!verifyData.success) {
    return NextResponse.json({ success: false, error: "CAPTCHA ვერიფიკაცია ვერ შესრულდა." }, { status: 400 });
  }

  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    console.error("Contact form email skipped: SMTP configuration is incomplete.");
    return NextResponse.json({ success: false, error: "დაფიქსირდა შეცდომა, სცადეთ თავიდან" }, { status: 500 });
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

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
                          ${escapeHtml(parsed.data.firstName)}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 12px; font-size: 14px; color: #555555;">გვარი</td>
                        <td style="padding: 0 0 12px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
                          ${escapeHtml(parsed.data.lastName)}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 12px; font-size: 14px; color: #555555;">ელფოსტა</td>
                        <td style="padding: 0 0 12px; font-size: 14px; text-align: right; color: #111111; font-weight: 600;">
                          ${escapeHtml(parsed.data.email)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan="2" style="padding: 20px 0 10px; font-size: 14px; color: #555555;">ტექსტი</td>
                      </tr>
                      <tr>
                        <td colSpan="2" style="padding: 16px; background: #fafafa; border: 1px solid #ececec; font-size: 15px; line-height: 1.8; color: #111111;">
                          ${escapeHtml(parsed.data.message).replaceAll("\n", "<br />")}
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
    `სახელი: ${parsed.data.firstName}`,
    `გვარი: ${parsed.data.lastName}`,
    `ელფოსტა: ${parsed.data.email}`,
    "",
    "ტექსტი:",
    parsed.data.message,
  ].join("\n");

  try {
    await transporter.sendMail({
      from: {
        name: env.SMTP_FROM_NAME,
        address: env.SMTP_FROM_EMAIL,
      },
      to: "contacts@qey.ge",
      subject: "ახალი შეტყობინება კონტაქტის ფორმიდან",
      html,
      text,
      replyTo: parsed.data.email,
    });
  } catch (error) {
    console.error("Contact form email send failed", error);
    return NextResponse.json({ success: false, error: "დაფიქსირდა შეცდომა, სცადეთ თავიდან" }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    message: "შეტყობინება წარმატებით გაიგზავნა",
  });
}
