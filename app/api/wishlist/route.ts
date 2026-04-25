import { NextResponse } from "next/server";
import { z } from "zod";

import {
  addToWishlist,
  getWishlist,
  getWishlistProductIds,
  removeFromWishlist,
} from "@/lib/data/wishlist";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const bodySchema = z.object({
  productId: z.string().uuid(),
});

function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

async function requireUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { supabase: null, user: null };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { supabase, user: null };
  }

  return { supabase, user: data.user };
}

export async function GET() {
  try {
    const { supabase, user } = await requireUser();
    if (!supabase || !user) {
      return jsonError(401, "ავტორიზაცია სავალდებულოა.");
    }

    const items = await getWishlist(user.id, supabase);
    return NextResponse.json({
      items,
      count: items.length,
    });
  } catch (error) {
    console.error("[wishlist:get] failed", error);
    return jsonError(500, "რჩეულების ჩატვირთვა ვერ შესრულდა.");
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireUser();
    if (!supabase || !user) {
      return jsonError(401, "ავტორიზაცია სავალდებულოა.");
    }

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი პროდუქტის მონაცემები.");
    }

    await addToWishlist(supabase, user.id, parsed.data.productId);
    const ids = await getWishlistProductIds(supabase, user.id);

    return NextResponse.json({ ok: true, count: ids.length });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23503"
    ) {
      return jsonError(404, "პროდუქტი ვერ მოიძებნა.");
    }

    console.error("[wishlist:post] failed", error);
    return jsonError(500, "რჩეულებში დამატება ვერ შესრულდა.");
  }
}

export async function DELETE(request: Request) {
  try {
    const { supabase, user } = await requireUser();
    if (!supabase || !user) {
      return jsonError(401, "ავტორიზაცია სავალდებულოა.");
    }

    const { searchParams } = new URL(request.url);
    const parsed = z.string().uuid().safeParse(searchParams.get("productId"));
    if (!parsed.success) {
      return jsonError(400, "არასწორი პროდუქტის მონაცემები.");
    }

    await removeFromWishlist(supabase, user.id, parsed.data);
    const ids = await getWishlistProductIds(supabase, user.id);

    return NextResponse.json({ ok: true, count: ids.length });
  } catch (error) {
    console.error("[wishlist:delete] failed", error);
    return jsonError(500, "რჩეულებიდან წაშლა ვერ შესრულდა.");
  }
}
