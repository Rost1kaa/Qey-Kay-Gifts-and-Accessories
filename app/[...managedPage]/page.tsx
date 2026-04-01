import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StaticPageContent } from "@/components/content/static-page-content";
import { getResolvedStaticPageByPath } from "@/lib/static-page-loader";

interface ManagedStaticPageRouteProps {
  params: Promise<{
    managedPage?: string[];
  }>;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

function buildManagedPath(segments: string[] | undefined) {
  if (!segments || segments.length === 0) {
    return "/";
  }

  return `/${segments.join("/")}`;
}

export async function generateMetadata({ params }: ManagedStaticPageRouteProps): Promise<Metadata> {
  const { managedPage } = await params;
  const page = await getResolvedStaticPageByPath(buildManagedPath(managedPage));

  if (!page) {
    return {};
  }

  return {
    title: page.title,
    description: page.defaultDescription,
  };
}

export default async function ManagedStaticPageRoute({ params }: ManagedStaticPageRouteProps) {
  const { managedPage } = await params;
  const page = await getResolvedStaticPageByPath(buildManagedPath(managedPage));

  if (!page) {
    notFound();
  }

  return <StaticPageContent title={page.title} content={page.content} />;
}
