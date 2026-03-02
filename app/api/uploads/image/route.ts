import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";

export const runtime = "nodejs";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function buildUploadPath() {
  const now = new Date();
  const year = now.getUTCFullYear().toString();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return { year, month };
}

export async function POST(request: NextRequest) {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია" }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "ფაილი ვერ მოიძებნა" }, { status: 400 });
  }

  const extension = allowedMimeTypes.get(file.type);
  if (!extension) {
    return NextResponse.json({ error: "მხარდაჭერილია მხოლოდ JPG, PNG, WEBP" }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    return NextResponse.json({ error: "ფაილის ზომა არ უნდა აჭარბებდეს 5MB-ს" }, { status: 400 });
  }

  const { year, month } = buildUploadPath();
  const folderPath = path.join(process.cwd(), "public", "uploads", year, month);
  await mkdir(folderPath, { recursive: true });

  const safeName = file.name.replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(0, 60);
  const baseName = safeName.replace(/\.[^.]+$/, "") || "image";
  const filename = `${Date.now()}-${baseName}-${randomUUID().slice(0, 8)}.${extension}`;
  const targetPath = path.join(folderPath, filename);

  const arrayBuffer = await file.arrayBuffer();
  await writeFile(targetPath, Buffer.from(arrayBuffer));

  return NextResponse.json({ url: `/uploads/${year}/${month}/${filename}` });
}
