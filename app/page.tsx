import Image from "next/image";
import { Gem, Gift, Sparkles } from "lucide-react";

import { ProductGrid } from "@/components/products/product-grid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppLink } from "@/components/ui/AppLink";
import { getCachedCategoryTree, getCachedProductsList } from "@/lib/data/cached";

export default async function HomePage() {
  const [categories, featured, allProducts] = await Promise.all([
    getCachedCategoryTree(),
    getCachedProductsList({ featured: true, sort: "newest" }),
    getCachedProductsList({ sort: "newest" }),
  ]);

  const newArrivals = allProducts.slice(0, 8);
  const heroProducts = [...featured, ...allProducts].slice(0, 3);

  return (
    <div className="space-y-24 pb-8">
      <section className="grid gap-5 lg:grid-cols-[1.45fr_0.95fr]">
        <article className="relative min-h-[540px] overflow-hidden border border-[#ececec]">
          <Image
            src={heroProducts[0]?.images[0]?.url ?? "/images/products/linen-gold.svg"}
            alt="მთავარი კოლექცია"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-10 left-8 right-8 space-y-5 text-white sm:left-12 sm:right-12">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/75">ქართული ბუტიკური კოლექცია</p>
            <h1 className="max-w-2xl font-editorial text-4xl leading-tight sm:text-5xl lg:text-6xl">
              ელეგანტური საჩუქრები დახვეწილი ცხოვრებისათვის
            </h1>
            <p className="max-w-xl text-sm leading-7 text-white/85 sm:text-base">
              მინიმალისტური ფორმა, მაღალი ხარისხის მასალა და თანამედროვე ქართული ხასიათი ერთ სივრცეში.
            </p>
            <AppLink
              href="/products"
             
              variant="outline" tone="dark"
              className="uppercase tracking-[0.15em]"
            >
              კოლექციის ნახვა
            </AppLink>
          </div>
        </article>

        <div className="grid gap-5">
          <article className="relative min-h-[260px] overflow-hidden border border-[#ececec]">
            <Image
              src={heroProducts[1]?.images[0]?.url ?? "/images/products/canvas-blush.svg"}
              alt="აქსესუარების კოლექცია"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/40" />
            <div className="absolute bottom-7 left-7 right-7 space-y-3 text-white">
              <h2 className="font-editorial text-3xl">აქსესუარების ხაზი</h2>
              <AppLink
                href="/category/aqsesuarebi"
               
                variant="outline" tone="dark"
                
                className="uppercase tracking-[0.12em]"
              >
                აქსესუარები
              </AppLink>
            </div>
          </article>

          <article className="relative min-h-[260px] overflow-hidden border border-[#ececec]">
            <Image
              src={heroProducts[2]?.images[0]?.url ?? "/images/products/mosaic-light.svg"}
              alt="ხელნაკეთი კოლექცია"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-white/72" />
            <div className="absolute bottom-7 left-7 right-7 space-y-3 text-black">
              <h2 className="font-editorial text-3xl">ხელნაკეთი ნამუშევრები</h2>
              <AppLink
                href="/category/xelnaketi-suvenirebi-da-naxatebi"
               
                variant="outline" tone="light"
                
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
          <h2 className="font-editorial text-4xl text-black">ჩვენი კოლექციები</h2>
          <p className="text-sm text-[#555555]">სადაც ელეგანტურობა ხვდება ხელოვნებას</p>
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
                className="group flex flex-col items-center gap-4 border border-[#ececec] bg-white px-5 py-7 text-black no-underline transition duration-200 hover:scale-[1.02] hover:border-black hover:bg-neutral-50 hover:text-black"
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
              className="border border-[#ececec] bg-white px-4 py-4 text-black no-underline transition hover:border-black hover:bg-neutral-50 hover:text-black"
            >
              {category.name_ka}
            </AppLink>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-editorial text-4xl text-black">გამორჩეული არჩევანი</h2>
          <AppLink href="/products" className="text-xs uppercase tracking-[0.12em]">
            ყველა პროდუქტი
          </AppLink>
        </div>
        <ProductGrid products={featured.slice(0, 8)} />
      </section>

      <section className="border border-black bg-black px-6 py-8 text-center text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-white/70">პერსონალური მომსახურება</p>
        <p className="mt-3 font-editorial text-3xl">ყველა შეკვეთას მოყვება პრემიუმ შეფუთვა</p>
      </section>

      <section className="space-y-6">
        <h2 className="font-editorial text-4xl text-black">ახალი შემოსულობა</h2>
        <ProductGrid products={newArrivals} />
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="relative min-h-[460px] overflow-hidden border border-[#ececec]">
          <Image src="/images/products/gift-warm.svg" alt="კამპანია ერთი" fill className="object-cover" />
          <div className="absolute inset-0 bg-black/35" />
          <div className="absolute bottom-8 left-8 right-8 space-y-3 text-white">
            <p className="text-[11px] uppercase tracking-[0.14em] text-white/75">კამპანია 01</p>
            <h3 className="font-editorial text-4xl">ინტერიერის სამკაულები</h3>
            <Button variant="outline-dark" size="sm" className="uppercase tracking-[0.12em]">
              დეტალები
            </Button>
          </div>
        </article>

        <article className="relative min-h-[460px] overflow-hidden border border-[#ececec]">
          <Image src="/images/products/atelier-soft.svg" alt="კამპანია ორი" fill className="object-cover" />
          <div className="absolute inset-0 bg-white/75" />
          <div className="absolute bottom-8 left-8 right-8 space-y-3 text-black">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#555555]">კამპანია 02</p>
            <h3 className="font-editorial text-4xl">მოდური საჩუქრების ხაზი</h3>
            <Button variant="outline-light" size="sm" className="uppercase tracking-[0.12em]">
              ნახვა
            </Button>
          </div>
        </article>
      </section>

      <section className="space-y-10 text-center">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[#555555]">შეფასებები</p>
          <h2 className="font-editorial text-4xl text-black">რას ამბობენ ჩვენზე</h2>
        </div>

        <div className="mx-auto max-w-3xl border border-[#ececec] bg-white px-8 py-12">
          <Image
            src="/images/products/crystal-cream.svg"
            alt="კლიენტი"
            width={96}
            height={96}
            className="mx-auto h-24 w-24 rounded-full border border-[#ededed] object-cover"
          />
          <blockquote className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-black">
            „დახვეწილი შეფუთვა, მარტივი შეკვეთა და პრემიუმ ხარისხი. ზუსტად ის, რაც მინდოდა საჩუქრისთვის.“
          </blockquote>
          <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[#555555]">ანა, თბილისი</p>

          <div className="mt-8 flex items-center justify-center gap-3">
            <Button type="button" variant="outline-light" size="icon" className="h-9 w-9" aria-label="წინა შეფასება">
              ←
            </Button>
            <Button type="button" variant="outline-light" size="icon" className="h-9 w-9" aria-label="შემდეგი შეფასება">
              →
            </Button>
          </div>
        </div>
      </section>

      <section className="border border-[#ececec] bg-[#f9f9f9] px-6 py-14 text-center">
        <p className="text-xs uppercase tracking-[0.16em] text-[#555555]">სიახლეები</p>
        <h2 className="mt-3 font-editorial text-4xl text-black">ახალი კოლექციები პირდაპირ ელფოსტაზე</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[#555555]">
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
