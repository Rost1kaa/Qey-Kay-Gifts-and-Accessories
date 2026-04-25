import { NextResponse } from "next/server";
import { z } from "zod";

import { sendContactFormEmail } from "@/lib/email";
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

  try {
    const result = await sendContactFormEmail({
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      message: parsed.data.message,
    });

    if (!result.sent) {
      console.error("Contact form email was not sent", { reason: result.reason });
      return NextResponse.json({ success: false, error: "დაფიქსირდა შეცდომა, სცადეთ თავიდან" }, { status: 500 });
    }
  } catch (error) {
    console.error("Contact form email send failed", error);
    return NextResponse.json({ success: false, error: "დაფიქსირდა შეცდომა, სცადეთ თავიდან" }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    message: "შეტყობინება წარმატებით გაიგზავნა",
  });
}
