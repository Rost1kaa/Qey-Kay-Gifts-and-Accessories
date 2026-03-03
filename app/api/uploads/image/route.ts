import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getStorageAdapter } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

export async function POST(request: Request) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return jsonError(400, "ფაილი ვერ მოიძებნა.");
    }

    const extension = allowedMimeTypes.get(file.type);
    if (!extension) {
      return jsonError(400, "მხარდაჭერილია მხოლოდ JPG, PNG და WEBP ფორმატები.");
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      return jsonError(400, "ფაილის ზომა არ უნდა აჭარბებდეს 5MB-ს.");
    }

    const body = Buffer.from(await file.arrayBuffer());
    const result = await getStorageAdapter().uploadProductImage({
      extension,
      contentType: file.type,
      body,
    });

    return NextResponse.json({ url: result.publicUrl, path: result.path });
  } catch (error) {
    const message = error instanceof Error ? error.message : "უცნობი შეცდომა";
    const stack = error instanceof Error ? error.stack : undefined;
    console.error("[upload-image] failed", { message, stack });

    if (message.includes("product-images")) {
      return jsonError(
        500,
        "Storage bucket ვერ მოიძებნა. შექმენით bucket სახელით \"product-images\" Supabase-ში.",
        message,
      );
    }

    if (message.includes("Supabase")) {
      return jsonError(
        500,
        "Supabase კონფიგურაცია არ არის დასრულებული.",
        message,
      );
    }

    return jsonError(500, "სურათის ატვირთვა ვერ შესრულდა.", message);
  }
}
