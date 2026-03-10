import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getMissingR2EnvKeys } from "@/lib/env";
import { uploadToR2 } from "@/lib/r2";
import { createImageObjectKey, parseImageUploadScope } from "@/lib/upload-keys";

export const runtime = "nodejs";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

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
      return jsonError(400, "Only JPG, PNG, and WEBP images are supported.");
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      return jsonError(400, "Image size must be 5MB or less.");
    }

    const scopeRaw = form.get("scope");
    const scope = parseImageUploadScope(typeof scopeRaw === "string" ? scopeRaw : null);
    const productId = form.get("productId");
    const name = form.get("name");

    const objectKey = createImageObjectKey({
      fileName: file.name,
      mimeType: file.type,
      scope,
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
    console.error("[upload-image] R2 upload failed", error);
    return jsonError(500, "Image upload failed.", detail);
  }
}
