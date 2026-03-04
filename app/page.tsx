import { Gem, Gift, Sparkles } from "lucide-react";

import { ProductGrid } from "@/components/products/product-grid";
import { TestimonialsSlider } from "@/components/TestimonialsSlider";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SmartImage } from "@/components/ui/smart-image";
import { getCachedPublishedReviews } from "@/lib/data/cached";
import { getCatalogCategories } from "@/lib/data/categories";
import { getHomepageHeroBlocks } from "@/lib/data/heroBlocks";
import { getCatalogProducts } from "@/lib/data/products";

export default async function HomePage() {
  const [categories, allProducts, publishedReviews, heroBlocks] = await Promise.all([
    getCatalogCategories(),
    getCatalogProducts({ sort: "newest" }),
    getCachedPublishedReviews(12),
    getHomepageHeroBlocks(),
  ]);

  const featured = allProducts.filter((product) => product.featured);
  const newArrivals = allProducts.slice(0, 8);

  return (
    <div className="space-y-24 pb-8">
      <section className="grid gap-5 lg:grid-cols-[1.45fr_0.95fr]">
        <article className="relative min-h-[540px] overflow-hidden border border-neutral-200">
          <SmartImage
            src={heroBlocks.global?.primary_image_url ?? "/images/products/linen-gold.svg"}
            alt="áƒ›áƒ—áƒáƒ•áƒáƒ áƒ˜ áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ"
            fill
            optimizeWidth={1800}
            optimizeHeight={1200}
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-10 left-8 right-8 space-y-5 text-white sm:left-12 sm:right-12">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/75">áƒ¥áƒáƒ áƒ—áƒ£áƒšáƒ˜ áƒ‘áƒ£áƒ¢áƒ˜áƒ™áƒ£áƒ áƒ˜ áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ</p>
            <h1 className="max-w-2xl font-editorial text-4xl leading-tight sm:text-5xl lg:text-6xl">
              áƒ”áƒšáƒ”áƒ’áƒáƒœáƒ¢áƒ£áƒ áƒ˜ áƒ¡áƒáƒ©áƒ£áƒ¥áƒ áƒ”áƒ‘áƒ˜ áƒ“áƒáƒ®áƒ•áƒ”áƒ¬áƒ˜áƒšáƒ˜ áƒªáƒ®áƒáƒ•áƒ áƒ”áƒ‘áƒ˜áƒ¡áƒáƒ—áƒ•áƒ˜áƒ¡
            </h1>
            <p className="max-w-xl text-sm leading-7 text-white/85 sm:text-base">
              áƒ›áƒ˜áƒœáƒ˜áƒ›áƒáƒšáƒ˜áƒ¡áƒ¢áƒ£áƒ áƒ˜ áƒ¤áƒáƒ áƒ›áƒ, áƒ›áƒáƒ¦áƒáƒšáƒ˜ áƒ®áƒáƒ áƒ˜áƒ¡áƒ®áƒ˜áƒ¡ áƒ›áƒáƒ¡áƒáƒšáƒ áƒ“áƒ áƒ—áƒáƒœáƒáƒ›áƒ”áƒ“áƒ áƒáƒ•áƒ” áƒ¥áƒáƒ áƒ—áƒ£áƒšáƒ˜ áƒ®áƒáƒ¡áƒ˜áƒáƒ—áƒ˜ áƒ”áƒ áƒ— áƒ¡áƒ˜áƒ•áƒ áƒªáƒ”áƒ¨áƒ˜.
            </p>
            <AppLink href="/products" variant="outline" tone="dark" className="uppercase tracking-[0.15em]">
              áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ˜áƒ¡ áƒœáƒáƒ®áƒ•áƒ
            </AppLink>
          </div>
        </article>

        <div className="grid gap-5">
          <article className="relative min-h-[260px] overflow-hidden border border-neutral-200">
            <SmartImage
              src={heroBlocks.accessories?.primary_image_url ?? "/images/products/canvas-blush.svg"}
              alt="áƒáƒ¥áƒ¡áƒ”áƒ¡áƒ£áƒáƒ áƒ”áƒ‘áƒ˜áƒ¡ áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ"
              fill
              optimizeWidth={1200}
              optimizeHeight={900}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/40" />
            <div className="absolute bottom-7 left-7 right-7 space-y-3 text-white">
              <h2 className="font-editorial text-3xl">áƒáƒ¥áƒ¡áƒ”áƒ¡áƒ£áƒáƒ áƒ”áƒ‘áƒ˜áƒ¡ áƒ®áƒáƒ–áƒ˜</h2>
              <AppLink href="/category/aqsesuarebi" variant="outline" tone="dark" className="uppercase tracking-[0.12em]">
                áƒáƒ¥áƒ¡áƒ”áƒ¡áƒ£áƒáƒ áƒ”áƒ‘áƒ˜
              </AppLink>
            </div>
          </article>

          <article className="relative min-h-[260px] overflow-hidden border border-neutral-200">
            <SmartImage
              src={heroBlocks.handmade?.primary_image_url ?? "/images/products/mosaic-light.svg"}
              alt="áƒ®áƒ”áƒšáƒœáƒáƒ™áƒ”áƒ—áƒ˜ áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ"
              fill
              optimizeWidth={1200}
              optimizeHeight={900}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-white/72" />
            <div className="absolute bottom-7 left-7 right-7 space-y-3 text-black">
              <h2 className="font-editorial text-3xl">áƒ®áƒ”áƒšáƒœáƒáƒ™áƒ”áƒ—áƒ˜ áƒœáƒáƒ›áƒ£áƒ¨áƒ”áƒ•áƒ áƒ”áƒ‘áƒ˜</h2>
              <AppLink
                href="/category/xelnaketi-suvenirebi-da-naxatebi"
                variant="outline"
                tone="light"
                className="uppercase tracking-[0.12em]"
              >
                áƒ®áƒ”áƒšáƒœáƒáƒ™áƒ”áƒ—áƒ˜ áƒ®áƒáƒ–áƒ”áƒ‘áƒ˜
              </AppLink>
            </div>
          </article>
        </div>
      </section>

      <section className="space-y-8 text-center">
        <div className="space-y-3">
          <h2 className="font-editorial text-4xl text-black">áƒ©áƒ•áƒ”áƒœáƒ˜ áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ”áƒ‘áƒ˜</h2>
          <p className="text-sm text-neutral-600">áƒ¡áƒáƒ“áƒáƒª áƒ”áƒšáƒ”áƒ’áƒáƒœáƒ¢áƒ£áƒ áƒáƒ‘áƒ áƒ®áƒ•áƒ“áƒ”áƒ‘áƒ áƒ®áƒ”áƒšáƒáƒ•áƒœáƒ”áƒ‘áƒáƒ¡</p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-3">
          {[
            { label: "áƒ¡áƒáƒ§áƒáƒ¤áƒáƒªáƒ®áƒáƒ•áƒ áƒ”áƒ‘áƒ", icon: Gift, href: "/category/sakopatsxovrebo-nivtebi" },
            { label: "áƒáƒ¥áƒ¡áƒ”áƒ¡áƒ£áƒáƒ áƒ”áƒ‘áƒ˜", icon: Sparkles, href: "/category/aqsesuarebi" },
            { label: "áƒ®áƒ”áƒšáƒœáƒáƒ™áƒ”áƒ—áƒ˜", icon: Gem, href: "/category/xelnaketi-suvenirebi-da-naxatebi" },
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

      <section className="space-y-6">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-editorial text-4xl text-black">áƒ’áƒáƒ›áƒáƒ áƒ©áƒ”áƒ£áƒšáƒ˜ áƒáƒ áƒ©áƒ”áƒ•áƒáƒœáƒ˜</h2>
          <AppLink href="/products" className="text-xs uppercase tracking-[0.12em]">
            áƒ§áƒ•áƒ”áƒšáƒ áƒžáƒ áƒáƒ“áƒ£áƒ¥áƒ¢áƒ˜
          </AppLink>
        </div>
        <ProductGrid products={featured.slice(0, 8)} />
      </section>

      <section className="border border-black bg-black px-6 py-8 text-center text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-white/70">áƒžáƒ”áƒ áƒ¡áƒáƒœáƒáƒšáƒ£áƒ áƒ˜ áƒ›áƒáƒ›áƒ¡áƒáƒ®áƒ£áƒ áƒ”áƒ‘áƒ</p>
        <p className="mt-3 font-editorial text-3xl">áƒ§áƒ•áƒ”áƒšáƒ áƒ¨áƒ”áƒ™áƒ•áƒ”áƒ—áƒáƒ¡ áƒ›áƒáƒ§áƒ•áƒ”áƒ‘áƒ áƒžáƒ áƒ”áƒ›áƒ˜áƒ£áƒ› áƒ¨áƒ”áƒ¤áƒ£áƒ—áƒ•áƒ</p>
      </section>

      <section className="space-y-6">
        <h2 className="font-editorial text-4xl text-black">áƒáƒ®áƒáƒšáƒ˜ áƒ¨áƒ”áƒ›áƒáƒ¡áƒ£áƒšáƒáƒ‘áƒ</h2>
        <ProductGrid products={newArrivals} />
      </section>

      <TestimonialsSlider reviews={publishedReviews} />

      <section className="border border-neutral-200 bg-neutral-50 px-6 py-14 text-center">
        <p className="text-xs uppercase tracking-[0.16em] text-neutral-600">áƒ¡áƒ˜áƒáƒ®áƒšáƒ”áƒ”áƒ‘áƒ˜</p>
        <h2 className="mt-3 font-editorial text-4xl text-black">áƒáƒ®áƒáƒšáƒ˜ áƒ™áƒáƒšáƒ”áƒ¥áƒªáƒ˜áƒ”áƒ‘áƒ˜ áƒžáƒ˜áƒ áƒ“áƒáƒžáƒ˜áƒ  áƒ”áƒšáƒ¤áƒáƒ¡áƒ¢áƒáƒ–áƒ”</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
          áƒ’áƒáƒ›áƒáƒ˜áƒ¬áƒ”áƒ áƒ” áƒ¡áƒ˜áƒáƒ®áƒšáƒ”áƒ”áƒ‘áƒ˜, áƒ¡áƒ¢áƒ˜áƒšáƒ˜áƒ¡ áƒ˜áƒœáƒ¡áƒžáƒ˜áƒ áƒáƒªáƒ˜áƒ áƒ“áƒ áƒ“áƒáƒ®áƒ£áƒ áƒ£áƒšáƒ˜ áƒ¨áƒ”áƒ—áƒáƒ•áƒáƒ–áƒ”áƒ‘áƒ”áƒ‘áƒ˜.
        </p>

        <form className="mx-auto mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row">
          <Input type="email" required placeholder="áƒ¨áƒ”áƒ˜áƒ§áƒ•áƒáƒœáƒ” áƒ”áƒšáƒ¤áƒáƒ¡áƒ¢áƒ" />
          <Button type="submit" variant="primary" className="uppercase tracking-[0.12em]">
            áƒ’áƒáƒ›áƒáƒ¬áƒ”áƒ áƒ
          </Button>
        </form>
      </section>
    </div>
  );
}
