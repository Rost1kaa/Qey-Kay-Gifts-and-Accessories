import type { Metadata } from "next";
import { Noto_Sans_Georgian, Noto_Serif_Georgian } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";

import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { BackToTopButton } from "@/components/BackToTopButton";
import { PageTransition } from "@/components/PageTransition";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AppProviders } from "@/components/providers";
import { PageViewTracker } from "@/components/providers/page-view-tracker";
import { getIsAdmin } from "@/lib/auth/is-admin";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_FULL_NAME } from "@/lib/brand";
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
  metadataBase: new URL("https://qey.vercel.app"),
  title: {
    default: SITE_FULL_NAME,
    template: `%s — ${SITE_FULL_NAME}`,
  },
  description:
    "Qey • ქეი — ელეგანტური საჩუქრები, აქსესუარები და ხელნაკეთი ნივთები. აღმოაჩინეთ უნიკალური ქართული ბუტიკური კოლექცია.",
  keywords: [
    "საჩუქრები",
    "ქართული საჩუქრები",
    "აქსესუარები",
    "ხელნაკეთი ნივთები",
    "gift shop georgia",
    "boutique gifts",
    "Qey gifts",
  ],
  authors: [{ name: "Qey" }],
  creator: "Qey",
  openGraph: {
    type: "website",
    locale: "ka_GE",
    url: "https://qey.vercel.app",
    title: SITE_FULL_NAME,
    description: "აღმოაჩინეთ ელეგანტური საჩუქრები, ხელნაკეთი ნივთები და თანამედროვე აქსესუარები.",
    siteName: "Qey",
    images: [
      {
        url: "/icons/android-chrome-512x512.png",
        width: 512,
        height: 512,
        alt: "Qey საჩუქრების მაღაზია",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_FULL_NAME,
    description: "ელეგანტური საჩუქრები და უნიკალური აქსესუარები.",
    images: ["/icons/android-chrome-512x512.png"],
  },
  icons: {
    icon: [
      { url: "/icons/favicon.ico" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  manifest: "/icons/site.webmanifest",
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
            <main className="mx-auto w-full max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12">
              <PageTransition>{children}</PageTransition>
            </main>
            <SiteFooter />
            <BackToTopButton />
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
