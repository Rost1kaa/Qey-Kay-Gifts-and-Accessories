import type { UploadApiResponse } from "cloudinary";
import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import cloudinary from "@/lib/cloudinary";
import { getMissingCloudinaryEnvKeys } from "@/lib/env";

export const runtime = "nodejs";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

function uploadToCloudinary(buffer: Buffer) {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "products",
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary response missing result"));
          return;
        }
        resolve(result);
      },
    );

    stream.end(buffer);
  });
}

export async function POST(request: Request) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const missingCloudinary = getMissingCloudinaryEnvKeys();
    if (missingCloudinary.length > 0) {
      return jsonError(
        500,
        "Cloudinary კონფიგურაცია არ არის დასრულებული.",
        `აკლია: ${missingCloudinary.join(", ")}`,
      );
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return jsonError(400, "ფაილი ვერ მოიძებნა.");
    }

    if (!allowedMimeTypes.has(file.type)) {
      return jsonError(400, "მხარდაჭერილია მხოლოდ JPG, PNG და WEBP ფორმატები.");
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      return jsonError(400, "ფაილის ზომა არ უნდა აჭარბებდეს 5MB-ს.");
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploaded = await uploadToCloudinary(buffer);

    return NextResponse.json({
      url: uploaded.secure_url,
      public_id: uploaded.public_id,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[upload-image] Cloudinary upload failed", error);
    return jsonError(500, "სურათის ატვირთვა ვერ შესრულდა", detail);
  }
}
