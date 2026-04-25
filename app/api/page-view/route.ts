import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";

const pageViewSchema = z.object({
  path: z.string().min(1),
  anonId: z.string().min(3).max(80),
  productId: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const payload = pageViewSchema.parse(await request.json());
    const user = await getCurrentUser();

    await getRepository().trackPageView({
      path: payload.path,
      product_id: payload.productId ?? null,
      user_id: user?.id ?? null,
      anon_id: payload.anonId,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
