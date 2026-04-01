import type { Metadata } from "next";

import { StaticPageContent } from "@/components/content/static-page-content";
import { getResolvedStaticPage } from "@/lib/static-page-loader";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getResolvedStaticPage("rules");

  return {
    title: page.title,
    description: page.defaultDescription,
  };
}

export default async function RulesPage() {
  const page = await getResolvedStaticPage("rules");

  return <StaticPageContent title={page.title} content={page.content} />;
}
