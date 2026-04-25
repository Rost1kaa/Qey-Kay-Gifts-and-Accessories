import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";

export const runtime = "nodejs";

export async function GET() {
  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "წვდომა აკრძალულია." }, { status: 403 });
  }

  const reviews = await getRepository().listRecentReviews(200);
  return NextResponse.json({ reviews });
}
