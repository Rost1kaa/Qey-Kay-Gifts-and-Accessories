import { NextResponse } from "next/server";

import { getRepository } from "@/lib/data/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { supabase: null, user: null };
  }

  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user ?? null };
}

export async function GET() {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "ავტორიზაცია სავალდებულოა." }, { status: 401 });
  }

  const profile = await getRepository().getProfileByUserId(user.id);
  return NextResponse.json({ profile });
}

export async function PUT(request: Request) {
  const { supabase, user } = await getAuthenticatedUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: "ავტორიზაცია სავალდებულოა." }, { status: 401 });
  }

  const parsed = profileUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "არასწორი მონაცემები." }, { status: 400 });
  }

  const payload = parsed.data;
  const nextEmail = payload.email?.trim();

  let requireEmailConfirm = false;

  if (nextEmail && nextEmail !== user.email) {
    const updateResult = await supabase.auth.updateUser({ email: nextEmail });
    if (updateResult.error) {
      return NextResponse.json({ error: "ელფოსტის შეცვლა ვერ შესრულდა." }, { status: 400 });
    }
    requireEmailConfirm = true;
  }

  try {
    const profile = await getRepository().upsertProfile(user.id, nextEmail ?? user.email ?? null, {
      full_name: payload.full_name,
      phone: payload.phone,
      location_text: payload.location_text,
    });

    return NextResponse.json({ profile, requireEmailConfirm });
  } catch {
    return NextResponse.json({ error: "პროფილის შენახვა ვერ შესრულდა." }, { status: 400 });
  }
}
