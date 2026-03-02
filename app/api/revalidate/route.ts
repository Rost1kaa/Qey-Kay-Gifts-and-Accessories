import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { applyRevalidation } from "@/lib/revalidation";
import { revalidateSchema } from "@/lib/validation";

export const runtime = "nodejs";

function extractToken(request: NextRequest) {
  const header = request.headers.get("authorization");
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length);
  }

  return request.headers.get("x-revalidate-token");
}

export async function POST(request: NextRequest) {
  const token = extractToken(request);

  if (!token || token !== env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: "არასწორი ხელახალი ვალიდაციის ტოკენი" }, { status: 401 });
  }

  const isAdmin = await isAdminRequest();
  if (!isAdmin) {
    return NextResponse.json({ error: "საჭიროა ადმინისტრატორის სესია" }, { status: 403 });
  }

  const json = await request.json().catch(() => ({}));
  const payload = revalidateSchema.parse(json);

  applyRevalidation(payload);

  return NextResponse.json({ revalidated: true, payload });
}
