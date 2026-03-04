import { NextResponse } from "next/server";

import { getWishlistProductsByIds } from "@/lib/data/wishlist";

export const runtime = "nodejs";

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const raw = searchParams.get("ids") ?? "";

    const ids = raw
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .filter(isUuid)
      .slice(0, 100);

    const products = await getWishlistProductsByIds(ids);
    return NextResponse.json({ items: products, count: products.length });
  } catch (error) {
    console.error("[wishlist:resolve] failed", error);
    return NextResponse.json({ error: "პროდუქტების ჩატვირთვა ვერ შესრულდა." }, { status: 500 });
  }
}
