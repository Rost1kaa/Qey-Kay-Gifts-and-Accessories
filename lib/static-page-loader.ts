import { getRepository } from "@/lib/data/repository";
import { normalizeStaticPagePath, resolveStaticPageContent } from "@/lib/static-pages";
import type { StaticPageSlug } from "@/lib/types";

export async function getResolvedStaticPage(slug: StaticPageSlug) {
  try {
    const page = await getRepository().getStaticPageBySlug(slug);
    return resolveStaticPageContent(slug, page);
  } catch (error) {
    console.error(`Failed to load managed static page: ${slug}`, error);
    return resolveStaticPageContent(slug, null);
  }
}

export async function getResolvedStaticPageByPath(path: string) {
  const normalizedPath = normalizeStaticPagePath(path);

  try {
    const page = await getRepository().getStaticPageByPath(normalizedPath);
    return page ? resolveStaticPageContent(page.slug, page) : null;
  } catch (error) {
    console.error(`Failed to load managed static page by path: ${normalizedPath}`, error);
    return null;
  }
}
