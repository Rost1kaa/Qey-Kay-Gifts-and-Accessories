import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getMissingR2EnvKeys } from "@/lib/env";
import { uploadToR2 } from "@/lib/r2";
import { createVideoObjectKey } from "@/lib/upload-keys";

export const runtime = "nodejs";

const MAX_UPLOAD_SIZE = 60 * 1024 * 1024;
const allowedMimeTypes = new Set(["video/mp4"]);

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

export async function POST(request: Request) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "Access denied.");
    }

    const missingR2 = getMissingR2EnvKeys();
    if (missingR2.length > 0) {
      return jsonError(500, "Cloudflare R2 configuration is incomplete.", `Missing: ${missingR2.join(", ")}`);
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return jsonError(400, "File was not provided.");
    }

    if (!allowedMimeTypes.has(file.type)) {
      return jsonError(400, "Only MP4 videos are supported.");
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      return jsonError(400, "Video size must be 60MB or less.");
    }

    const productId = form.get("productId");
    const name = form.get("name");

    const objectKey = createVideoObjectKey({
      fileName: file.name,
      productId: typeof productId === "string" ? productId : null,
      name: typeof name === "string" ? name : null,
    });

    const bytes = await file.arrayBuffer();
    const upload = await uploadToR2({
      key: objectKey,
      body: Buffer.from(bytes),
      contentType: file.type,
    });

    return NextResponse.json({
      url: upload.url,
      key: upload.key,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown error";
    console.error("[upload-video] R2 upload failed", error);
    return jsonError(500, "Video upload failed.", detail);
  }
}
