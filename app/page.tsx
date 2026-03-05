import type { Metadata } from "next";
import { Gem, Gift, Sparkles } from "lucide-react";

import { HeroRotatingBlock } from "@/components/home/HeroRotatingBlock";
import { TestimonialsCarousel } from "@/components/TestimonialsCarousel";
import { HomeProductsCarousel } from "@/components/products/home-products-carousel";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MouseParallax } from "@/components/ui/MouseParallax";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { SectionDivider } from "@/components/ui/SectionDivider";
import { SmartImage } from "@/components/ui/smart-image";
import { SITE_FULL_NAME } from "@/lib/brand";
import { getCatalogCategories } from "@/lib/data/categories";
import { getHeroProductImages } from "@/lib/data/hero";
import { getHomepageHeroBlocks } from "@/lib/data/heroBlocks";
import { getCatalogProducts, getRecentProducts } from "@/lib/data/products";
import { buildHeroImageExclusions, filterDistinctHeroMainImages } from "@/lib/hero-images";

export const metadata: Metadata = {
  title: {
    absolute: SITE_FULL_NAME,
  },
  description:
    "Qey • ქეი — ელეგანტური საჩუქრები, აქსესუარები და ხელნაკეთი ნივთები. აღმოაჩინეთ ქართული ბუტიკური კოლექცია.",
};

export default async function HomePage() {
  const [categories, allProducts, heroBlocks, heroImages] = await Promise.all([
    getCatalogCategories(),
    getCatalogProducts({ sort: "newest" }),
    getHomepageHeroBlocks(),
    getHeroProductImages(),
  ]);
  const heroImageExclusions = buildHeroImageExclusions([heroBlocks.accessories, heroBlocks.handmade]);
  const heroMainImages = filterDistinctHeroMainImages(heroImages, heroImageExclusions);

  const featured = allProducts.filter((product) => product.featured);
  const newArrivals = getRecentProducts(allProducts, { days: 7, limit: 10 });

  return (
    <div className="space-y-20 pb-8">
      <ScrollReveal>
        <section className="grid gap-5 lg:grid-cols-[1.45fr_0.95fr]">
          <HeroRotatingBlock
            images={heroMainImages}
            excludedImageUrls={[...heroImageExclusions.imageUrls]}
            excludedProductIds={[...heroImageExclusions.productIds]}
          />

          <div className="grid gap-5">
            <MouseParallax as="article" intensity={10} className="relative min-h-[260px] overflow-hidden border border-neutral-200">
              <div data-parallax-layer="background" data-parallax-factor="1" className="absolute -inset-3">
                <SmartImage
                  src={heroBlocks.accessories?.primary_image_url ?? "/images/products/canvas-blush.svg"}
                  alt="აქსესუარების კოლექცია"
                  fill
                  optimizeWidth={1200}
                  optimizeHeight={900}
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/40" />
              </div>
              <div
                data-parallax-layer="content"
                data-parallax-factor="0.5"
                className="absolute bottom-7 left-7 right-7 z-10 space-y-3 text-white"
              >
                <h2 className="font-serif text-3xl">აქსესუარების ხაზი</h2>
                <AppLink
                  href="/category/aqsesuarebi"
                  variant="outline"
                  tone="light"
                  className="premium-fill border-black bg-white/90 text-black hover:border-black hover:bg-black hover:text-white"
                >
                  აქსესუარები
                </AppLink>
              </div>
            </MouseParallax>

            <MouseParallax as="article" intensity={10} className="relative min-h-[260px] overflow-hidden border border-neutral-200">
              <div data-parallax-layer="background" data-parallax-factor="1" className="absolute -inset-3">
                <SmartImage
                  src={heroBlocks.handmade?.primary_image_url ?? "/images/products/mosaic-light.svg"}
                  alt="ხელნაკეთი კოლექცია"
                  fill
                  optimizeWidth={1200}
                  optimizeHeight={900}
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-white/72" />
              </div>
              <div
                data-parallax-layer="content"
                data-parallax-factor="0.5"
                className="absolute bottom-7 left-7 right-7 z-10 space-y-3 text-black"
              >
                <h2 className="font-serif text-3xl">ხელნაკეთი ნამუშევრები</h2>
                <AppLink
                  href="/category/xelnaketi-suvenirebi-da-naxatebi"
                  variant="outline"
                  tone="light"
                  className="premium-fill uppercase"
                >
                  ხელნაკეთი ხაზები
                </AppLink>
              </div>
            </MouseParallax>
          </div>
        </section>
      </ScrollReveal>

      <SectionDivider />

      <ScrollReveal>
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
                  className="group flex flex-col items-center gap-4 border border-neutral-200 bg-white px-5 py-7 text-black no-underline transition duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02] hover:border-black hover:bg-neutral-50"
                >
                  <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-black text-black transition duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:bg-black group-hover:text-white">
                    <Icon size={20} />
                  </span>
                  <span className="text-sm uppercase text-black">{item.label}</span>
                </AppLink>
              );
            })}
          </div>

          <div className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-3">
            {categories.map((category) => (
              <AppLink
                key={category.id}
                href={`/category/${category.slug}`}
                className="border border-neutral-200 bg-white px-4 py-4 text-black no-underline transition duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-black hover:bg-neutral-50"
              >
                {category.name_ka}
              </AppLink>
            ))}
          </div>
        </section>
      </ScrollReveal>

      <SectionDivider />

      <ScrollReveal>
        <HomeProductsCarousel
          title="გამორჩეული არჩევანი"
          products={featured}
          viewAllHref="/products"
          viewAllLabel="ყველა პროდუქტი"
          emptyMessage="გამორჩეული პროდუქტები ამ ეტაპზე არ არის."
        />
      </ScrollReveal>

      <ScrollReveal>
        <section className="border border-black bg-black px-6 py-8 text-center text-white">
          <p className="text-xs uppercase text-white/70">პერსონალური მომსახურება</p>
          <p className="mt-3 font-serif text-3xl">ყველა შეკვეთას მოყვება პრემიუმ შეფუთვა</p>
        </section>
      </ScrollReveal>

      <ScrollReveal>
        <HomeProductsCarousel
          title="ახალი"
          products={newArrivals}
          viewAllHref="/products"
          viewAllLabel="ყველა პროდუქტი"
          emptyMessage="ბოლო 7 დღეში დამატებული პროდუქტი ჯერ არ არის."
        />
      </ScrollReveal>

      <SectionDivider />

      <ScrollReveal>
        <TestimonialsCarousel />
      </ScrollReveal>

      <SectionDivider />

      <ScrollReveal>
        <section className="border border-neutral-200 bg-neutral-50 px-6 py-14 text-center">
          <p className="text-xs uppercase text-neutral-600">სიახლეები</p>
          <h2 className="mt-3 font-serif text-4xl text-black">ახალი კოლექციები პირდაპირ ელფოსტაზე</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
            გამოიწერე სიახლეები, სტილის ინსპირაცია და დახურული შეთავაზებები.
          </p>

          <form className="mx-auto mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row">
            <Input type="email" required placeholder="შეიყვანე ელფოსტა" />
            <Button type="submit" variant="primary" className="premium-fill uppercase">
              გამოწერა
            </Button>
          </form>
        </section>
      </ScrollReveal>
    </div>
  );
}
