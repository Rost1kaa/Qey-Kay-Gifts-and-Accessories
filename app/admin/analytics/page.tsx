import { ExternalLink } from "lucide-react";

import { AdminNav } from "@/components/admin/admin-nav";
import { AppLink } from "@/components/ui/AppLink";
import { getRepository } from "@/lib/data/repository";

export default async function AdminAnalyticsPage() {
  const repository = getRepository();
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const gaLink = "https://analytics.google.com/analytics/web/";

  const [dailyViews, topPaths, topProducts] = await Promise.all([
    repository.listDailyPageViews(7),
    repository.listTopPaths(7, 10),
    repository.listTopProductPages(7, 10),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">ანალიტიკა</h1>
        <AdminNav currentPath="/admin/analytics" />
      </header>

      <section className="border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">Google ანალიტიკა</h2>
        <p className="mt-2 text-sm text-neutral-600">
          {gaMeasurementId
            ? `GA4 კოდი კონფიგურირებულია: ${gaMeasurementId}`
            : "GA4 კოდი კონფიგურირებული არ არის. შეავსე NEXT_PUBLIC_GA_MEASUREMENT_ID."}
        </p>
        <AppLink
          href={gaLink}
          target="_blank"
          rel="noreferrer"
          variant="outline"
          tone="light"
          className="mt-4 inline-flex gap-2 uppercase tracking-[0.1em]"
        >
          <ExternalLink size={16} />
          Google Analytics გახსნა
        </AppLink>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <article className="border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-black">ბოლო 7 დღე</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {dailyViews.length === 0 ? <li className="text-neutral-600">მონაცემები არ არის.</li> : null}
            {dailyViews.map((entry) => (
              <li key={entry.day} className="flex items-center justify-between border border-neutral-100 px-3 py-2">
                <span>{entry.day}</span>
                <span className="font-medium text-black">{entry.views}</span>
              </li>
            ))}
          </ul>
        </article>

        <article className="border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-black">ტოპ გვერდები</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {topPaths.length === 0 ? <li className="text-neutral-600">მონაცემები არ არის.</li> : null}
            {topPaths.map((entry) => (
              <li key={entry.path} className="space-y-1 border border-neutral-100 px-3 py-2">
                <p className="truncate text-black">{entry.path}</p>
                <p className="text-xs text-neutral-600">{entry.views} ნახვა</p>
              </li>
            ))}
          </ul>
        </article>

        <article className="border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-black">ტოპ პროდუქტის გვერდები</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {topProducts.length === 0 ? <li className="text-neutral-600">მონაცემები არ არის.</li> : null}
            {topProducts.map((entry) => (
              <li key={entry.productId} className="flex items-center justify-between gap-3 border border-neutral-100 px-3 py-2">
                <AppLink href={`/products/${entry.slug}`} className="truncate no-underline hover:underline">
                  {entry.name_ka}
                </AppLink>
                <span className="shrink-0 text-xs text-neutral-600">{entry.views} ნახვა</span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
