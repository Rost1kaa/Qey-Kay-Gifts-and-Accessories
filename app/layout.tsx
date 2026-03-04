import type { Metadata } from "next";
import { Noto_Sans_Georgian, Noto_Serif_Georgian } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";

import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AppProviders } from "@/components/providers";
import { PageViewTracker } from "@/components/providers/page-view-tracker";
import { getIsAdmin } from "@/lib/auth/is-admin";
import { getCurrentUser } from "@/lib/auth/session";
import { getCachedCategoryTree } from "@/lib/data/cached";

import "./globals.css";

const georgianSerif = Noto_Serif_Georgian({
  subsets: ["georgian"],
  variable: "--font-georgian-serif",
  weight: ["400", "600", "700"],
});

const georgianSans = Noto_Sans_Georgian({
  subsets: ["georgian"],
  variable: "--font-georgian-sans",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Qey - საჩუქრები და აქსესუარები",
  description: "პრემიუმ ქართული ბუტიკის ონლაინ მაღაზია საჩუქრებისთვის და აქსესუარებისთვის.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const [categories, currentUser] = await Promise.all([getCachedCategoryTree(), getCurrentUser()]);
  const isAdmin = await getIsAdmin(currentUser);
  const accountHref = currentUser ? "/account" : "/auth/signup";
  const accountLabel = currentUser ? "კაბინეტი" : "რეგისტრაცია";

  return (
    <html lang="ka" suppressHydrationWarning className={`${georgianSerif.variable} ${georgianSans.variable}`}>
      <body suppressHydrationWarning className="bg-white font-sans text-[#111111] antialiased">
        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                gtag('js', new Date());
                gtag('config', '${gaMeasurementId}', {
                  anonymize_ip: true,
                  send_page_view: false
                });
              `}
            </Script>
          </>
        ) : null}

        <AppProviders>
          <Suspense fallback={null}>
            <AnalyticsProvider />
            <PageViewTracker />
          </Suspense>

          <div className="min-h-screen bg-white">
            <SiteHeader categories={categories} accountHref={accountHref} accountLabel={accountLabel} isAdmin={isAdmin} />
            <main className="mx-auto w-full max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12">{children}</main>
            <SiteFooter />
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
