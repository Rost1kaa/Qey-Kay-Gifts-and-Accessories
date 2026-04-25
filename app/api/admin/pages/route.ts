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

type RouteErrorLike = {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

function jsonError(status: number, error: string, detail?: string) {
  return NextResponse.json({ error, detail }, { status });
}

function formatZodIssues(error: z.ZodError) {
  return error.issues.map((issue) => issue.message).join(" ");
}

function formatBackendError(error: unknown) {
  if (error instanceof z.ZodError) {
    return formatZodIssues(error);
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null) {
    const candidate = error as RouteErrorLike;
    const parts = [candidate.message, candidate.details ?? undefined, candidate.hint ?? undefined].filter(
      (value): value is string => Boolean(value && value.trim()),
    );

    if (parts.length > 0) {
      return parts.join(" ");
    }
  }

  return "უცნობი შეცდომა";
}

function logRouteError(scope: string, error: unknown, extra?: Record<string, unknown>) {
  const candidate = (typeof error === "object" && error !== null ? error : {}) as RouteErrorLike;

  console.error(`[admin-pages:${scope}] failed`, {
    message: candidate.message,
    code: candidate.code,
    details: candidate.details,
    hint: candidate.hint,
    extra,
    raw: error,
  });
}

function revalidateStaticPage(slug: (typeof STATIC_PAGE_SLUGS)[number]) {
  applyRevalidation({ path: getStaticPageDefinition(slug).route });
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
    const detail = formatBackendError(error);
    logRouteError("get", error);
    return jsonError(500, "გვერდების ჩატვირთვა ვერ შესრულდა.", detail);
  }
}

export async function POST(request: NextRequest) {
  let requestBody: unknown = null;

  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    requestBody = await request.json().catch(() => null);
    const parsed = staticPageUpsertSchema.safeParse(requestBody);

    if (!parsed.success) {
      return jsonError(400, "არასწორი მონაცემებია.", formatZodIssues(parsed.error));
    }

    const page = await getRepository().upsertStaticPage(parsed.data);
    revalidateStaticPage(parsed.data.slug);

    return NextResponse.json({ page });
  } catch (error) {
    const detail = formatBackendError(error);
    logRouteError("upsert", error, { requestBody });
    return jsonError(500, "გვერდის შენახვა ვერ შესრულდა.", detail);
  }
}

export async function DELETE(request: NextRequest) {
  let requestBody: unknown = null;

  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonError(403, "წვდომა აკრძალულია.");
    }

    requestBody = await request.json().catch(() => null);
    const parsed = staticPageDeleteSchema.safeParse(requestBody);

    if (!parsed.success) {
      return jsonError(400, "არასწორი მოთხოვნა.", formatZodIssues(parsed.error));
    }

    await getRepository().deleteStaticPage(parsed.data.slug);
    revalidateStaticPage(parsed.data.slug);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const detail = formatBackendError(error);
    logRouteError("delete", error, { requestBody });
    return jsonError(500, "გვერდის წაშლა ვერ შესრულდა.", detail);
  }
}
