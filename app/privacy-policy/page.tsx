import type { Metadata } from "next";

import { StaticPageContent } from "@/components/content/static-page-content";
import { getResolvedStaticPage } from "@/lib/static-page-loader";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getResolvedStaticPage("privacy");

  return {
    title: page.title,
    description: page.defaultDescription,
  };
}

export default async function PrivacyPolicyPage() {
  const page = await getResolvedStaticPage("privacy");

  if (!page.isFallback) {
    return <StaticPageContent title={page.title} content={page.content} />;
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">კონფიდენციალურობის პოლიტიკა</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          მომხმარებლის პერსონალური ინფორმაციის გამოყენების ძირითადი წესი.
        </p>
      </div>

      <section className="border border-neutral-200 bg-white p-6 sm:p-8">
        <p className="max-w-3xl text-base leading-8 text-neutral-600">
          მომხმარებლის მიერ მოწოდებული ინფორმაცია გამოიყენება მხოლოდ შეკვეთის დამუშავებისა და კომუნიკაციისთვის.
        </p>
      </section>
    </div>
  );
}
