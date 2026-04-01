import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { isAdminRequest } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { applyRevalidation } from "@/lib/revalidation";
import { getStaticPageDefinition, STATIC_PAGE_SLUGS } from "@/lib/static-pages";
import { staticPageUpsertSchema } from "@/lib/validation";

export const runtime = "nodejs";

const staticPageDeleteSchema = z.object({
  slug: z.enum(STATIC_PAGE_SLUGS),
});

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

function revalidateStaticPagePaths(slug: (typeof STATIC_PAGE_SLUGS)[number], paths: Array<string | null | undefined>) {
  const uniquePaths = new Set<string>([getStaticPageDefinition(slug).route]);

  paths.forEach((path) => {
    if (path) {
      uniquePaths.add(path);
    }
  });

  uniquePaths.forEach((path) => {
    applyRevalidation({ path });
  });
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

    const repository = getRepository();
    const existingPage = await repository.getStaticPageBySlug(parsed.data.slug);
    const conflictingPage = await repository.getStaticPageByPath(parsed.data.path);

    if (conflictingPage && conflictingPage.slug !== parsed.data.slug) {
      return jsonError(409, "მითითებული საჯარო მისამართი უკვე გამოიყენება.");
    }

    const page = await repository.upsertStaticPage(parsed.data);
    revalidateStaticPagePaths(parsed.data.slug, [existingPage?.path, page.path]);

    return NextResponse.json({ page });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-pages:upsert] failed", error);
    return jsonError(500, "გვერდის შენახვა ვერ შესრულდა.", detail);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    const parsed = staticPageDeleteSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(400, "არასწორი მოთხოვნა.");
    }

    const repository = getRepository();
    const existingPage = await repository.getStaticPageBySlug(parsed.data.slug);

    await repository.deleteStaticPage(parsed.data.slug);
    revalidateStaticPagePaths(parsed.data.slug, [existingPage?.path]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[admin-pages:delete] failed", error);
    return jsonError(500, "გვერდის წაშლა ვერ შესრულდა.", detail);
  }
}
