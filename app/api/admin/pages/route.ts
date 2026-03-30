import { NextResponse, type NextRequest } from "next/server";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { getStaticPageDefinition } from "@/lib/static-pages";
import { staticPageUpsertSchema } from "@/lib/validation";

export const runtime = "nodejs";

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

export async function GET() {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const pages = await getRepository().listStaticPages();
    return NextResponse.json({ pages });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-pages:get] failed", error);
    return jsonError(500, "გვერდების ჩატვირთვა ვერ შესრულდა.", detail);
  }
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const parsed = staticPageUpsertSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი მონაცემები.");
    }

    const page = await getRepository().upsertStaticPage(parsed.data);
    applyRevalidation({
      path: getStaticPageDefinition(parsed.data.slug).route,
    });

    return NextResponse.json({ page });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-pages:upsert] failed", error);
    return jsonError(500, "გვერდის შენახვა ვერ შესრულდა.", detail);
  }
}
