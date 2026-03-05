import type { Metadata } from "next";
import { Gem, Gift, Sparkles } from "lucide-react";

import { TestimonialsCarousel } from "@/components/TestimonialsCarousel";
import { HomeProductsCarousel } from "@/components/products/home-products-carousel";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SITE_FULL_NAME } from "@/lib/brand";
import { SmartImage } from "@/components/ui/smart-image";
import { getCatalogCategories } from "@/lib/data/categories";
import { getHomepageHeroBlocks } from "@/lib/data/heroBlocks";
import { getCatalogProducts, getRecentProducts } from "@/lib/data/products";

export const metadata: Metadata = {
  title: {
    absolute: SITE_FULL_NAME,
  },
  description:
    "Qey • ქეი — ელეგანტური საჩუქრები, აქსესუარები და ხელნაკეთი ნივთები. აღმოაჩინეთ ქართული ბუტიკური კოლექცია.",
};

export default async function HomePage() {
  const [categories, allProducts, heroBlocks] = await Promise.all([
    getCatalogCategories(),
    getCatalogProducts({ sort: "newest" }),
    getHomepageHeroBlocks(),
  ]);

  const featured = allProducts.filter((product) => product.featured);
  const newArrivals = getRecentProducts(allProducts, { days: 7, limit: 10 });

  return (
    <div className="space-y-24 pb-8">
      <section className="grid gap-5 lg:grid-cols-[1.45fr_0.95fr]">
        <article className="relative min-h-[540px] overflow-hidden border border-neutral-200">
          <SmartImage
            src={heroBlocks.global?.primary_image_url ?? "/images/products/linen-gold.svg"}
            alt="მთავარი კოლექცია"
            fill
            optimizeWidth={1800}
            optimizeHeight={1200}
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-10 left-8 right-8 space-y-5 text-white sm:left-12 sm:right-12">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/75">ქართული ბუტიკური კოლექცია</p>
            <h1 className="max-w-2xl font-serif text-4xl leading-tight md:text-5xl lg:text-6xl">
              ელეგანტური საჩუქრები დახვეწილი ცხოვრებისათვის
            </h1>
            <p className="max-w-lg text-base text-neutral-200">
              მინიმალისტური ფორმა, მაღალი ხარისხის მასალა და თანამედროვე ქართული ხასიათი ერთ სივრცეში.
            </p>
            <AppLink href="/products" variant="outline" tone="dark" className="uppercase tracking-[0.15em]">
              კოლექციის ნახვა
            </AppLink>
          </div>
        </article>

        <div className="grid gap-5">
          <article className="relative min-h-[260px] overflow-hidden border border-neutral-200">
            <SmartImage
              src={heroBlocks.accessories?.primary_image_url ?? "/images/products/canvas-blush.svg"}
              alt="აქსესუარების კოლექცია"
              fill
              optimizeWidth={1200}
              optimizeHeight={900}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/40" />
            <div className="absolute bottom-7 left-7 right-7 space-y-3 text-white">
              <h2 className="font-serif text-3xl">აქსესუარების ხაზი</h2>
              <AppLink href="/category/aqsesuarebi" variant="outline" tone="dark" className="uppercase tracking-[0.12em]">
                აქსესუარები
              </AppLink>
            </div>
          </article>

          <article className="relative min-h-[260px] overflow-hidden border border-neutral-200">
            <SmartImage
              src={heroBlocks.handmade?.primary_image_url ?? "/images/products/mosaic-light.svg"}
              alt="ხელნაკეთი კოლექცია"
              fill
              optimizeWidth={1200}
              optimizeHeight={900}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-white/72" />
            <div className="absolute bottom-7 left-7 right-7 space-y-3 text-black">
              <h2 className="font-serif text-3xl">ხელნაკეთი ნამუშევრები</h2>
              <AppLink
                href="/category/xelnaketi-suvenirebi-da-naxatebi"
                variant="outline"
                tone="light"
                className="uppercase tracking-[0.12em]"
              >
                ხელნაკეთი ხაზები
              </AppLink>
            </div>
          </article>
        </div>
      </section>

      <section className="space-y-8 text-center">
        <div className="space-y-3">
          <h2 className="font-serif text-4xl text-black">ჩვენი კოლექციები</h2>
          <p className="text-sm text-neutral-600">სადაც ელეგანტურობა ხვდება ხელოვნებას</p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-3">
          {[
            { label: "საყოფაცხოვრებო", icon: Gift, href: "/category/sakopatsxovrebo-nivtebi" },
            { label: "აქსესუარები", icon: Sparkles, href: "/category/aqsesuarebi" },
            { label: "ხელნაკეთი", icon: Gem, href: "/category/xelnaketi-suvenirebi-da-naxatebi" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <AppLink
                key={item.label}
                href={item.href}
                className="group flex flex-col items-center gap-4 border border-neutral-200 bg-white px-5 py-7 text-black no-underline transition duration-200 hover:scale-[1.02] hover:border-black hover:bg-neutral-50 hover:text-black"
              >
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-black text-black transition group-hover:bg-black group-hover:text-white">
                  <Icon size={20} />
                </span>
                <span className="text-sm uppercase tracking-[0.12em] text-black">{item.label}</span>
              </AppLink>
            );
          })}
        </div>

        <div className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-3">
          {categories.map((category) => (
            <AppLink
              key={category.id}
              href={`/category/${category.slug}`}
              className="border border-neutral-200 bg-white px-4 py-4 text-black no-underline transition hover:border-black hover:bg-neutral-50 hover:text-black"
            >
              {category.name_ka}
            </AppLink>
          ))}
        </div>
      </section>

      <HomeProductsCarousel
        title="გამორჩეული არჩევანი"
        products={featured}
        viewAllHref="/products"
        viewAllLabel="ყველა პროდუქტი"
        emptyMessage="გამორჩეული პროდუქტები ამ ეტაპზე არ არის."
      />

      <section className="border border-black bg-black px-6 py-8 text-center text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-white/70">პერსონალური მომსახურება</p>
        <p className="mt-3 font-serif text-3xl">ყველა შეკვეთას მოყვება პრემიუმ შეფუთვა</p>
      </section>

      <HomeProductsCarousel
        title="ახალით"
        products={newArrivals}
        viewAllHref="/products"
        viewAllLabel="ყველა პროდუქტი"
        emptyMessage="ბოლო 7 დღეში დამატებული პროდუქტი ჯერ არ არის."
      />

      <TestimonialsCarousel />

      <section className="border border-neutral-200 bg-neutral-50 px-6 py-14 text-center">
        <p className="text-xs uppercase tracking-[0.16em] text-neutral-600">სიახლეები</p>
        <h2 className="mt-3 font-serif text-4xl text-black">ახალი კოლექციები პირდაპირ ელფოსტაზე</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
          გამოიწერე სიახლეები, სტილის ინსპირაცია და დახურული შეთავაზებები.
        </p>

        <form className="mx-auto mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row">
          <Input type="email" required placeholder="შეიყვანე ელფოსტა" />
          <Button type="submit" variant="primary" className="uppercase tracking-[0.12em]">
            გამოწერა
          </Button>
        </form>
      </section>
    </div>
  );
}
