import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const repository = getRepository();
  const payload = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ ok: false, error: "არასწორი მოთხოვნა" }, { status: 400 });
  }

  console.error("CLIENT_ERROR", payload);

  try {
    await repository.log("error", "CLIENT_ERROR", payload);
  } catch (error) {
    console.error("CLIENT_ERROR_LOG_FAILED", error);
  }

  return NextResponse.json({ ok: true });
}
