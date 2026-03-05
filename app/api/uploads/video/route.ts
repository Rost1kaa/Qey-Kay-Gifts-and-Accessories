import type { UploadApiResponse } from "cloudinary";
import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import cloudinary from "@/lib/cloudinary";
import { getMissingCloudinaryEnvKeys } from "@/lib/env";

export const runtime = "nodejs";

const MAX_UPLOAD_SIZE = 60 * 1024 * 1024;
const allowedMimeTypes = new Set(["video/mp4"]);

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

function uploadVideoToCloudinary(buffer: Buffer) {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "products/videos",
        resource_type: "video",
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
      return jsonError(400, "ვიდეოსთვის მხარდაჭერილია მხოლოდ MP4 ფორმატი.");
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      return jsonError(400, "ვიდეოს ზომა არ უნდა აჭარბებდეს 60MB-ს.");
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploaded = await uploadVideoToCloudinary(buffer);

    return NextResponse.json({
      url: uploaded.secure_url,
      public_id: uploaded.public_id,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[upload-video] Cloudinary upload failed", error);
    return jsonError(500, "ვიდეოს ატვირთვა ვერ შესრულდა", detail);
  }
}
