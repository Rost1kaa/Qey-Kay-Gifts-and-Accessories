"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { ProductCard } from "@/components/products/product-card";
import { AppLink } from "@/components/ui/AppLink";
import type { ProductWithPrimaryImage } from "@/lib/data/products";

interface HomeProductsCarouselProps {
  title: string;
  products: ProductWithPrimaryImage[];
  viewAllHref?: string;
  viewAllLabel?: string;
  emptyMessage?: string;
}

function chunkProducts(products: ProductWithPrimaryImage[], size: number) {
  const chunks: ProductWithPrimaryImage[][] = [];

  for (let index = 0; index < products.length; index += size) {
    chunks.push(products.slice(index, index + size));
  }

  return chunks;
}

function DesktopCarousel({
  pages,
  columnsClassName,
  index,
}: {
  pages: ProductWithPrimaryImage[][];
  columnsClassName: string;
  index: number;
}) {
  if (pages.length === 0) {
    return null;
  }

  return (
    <div className="overflow-hidden">
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {pages.map((page, pageIndex) => (
          <div key={pageIndex} className={`grid min-w-full auto-rows-fr gap-6 ${columnsClassName}`}>
            {page.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomeProductsCarousel({
  title,
  products,
  viewAllHref,
  viewAllLabel = "ყველა პროდუქტი",
  emptyMessage = "ამ კატეგორიაში პროდუქტი ჯერ არ არის.",
}: HomeProductsCarouselProps) {
  const [tabletIndex, setTabletIndex] = useState(0);
  const [desktopIndex, setDesktopIndex] = useState(0);

  const tabletPages = useMemo(() => chunkProducts(products, 2), [products]);
  const desktopPages = useMemo(() => chunkProducts(products, 4), [products]);

  const maxTabletIndex = Math.max(0, tabletPages.length - 1);
  const maxDesktopIndex = Math.max(0, desktopPages.length - 1);
  const safeTabletIndex = Math.min(tabletIndex, maxTabletIndex);
  const safeDesktopIndex = Math.min(desktopIndex, maxDesktopIndex);

  if (products.length === 0) {
    return (
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-serif text-4xl text-black">{title}</h2>
          {viewAllHref ? (
            <AppLink href={viewAllHref} className="text-xs uppercase tracking-[0.12em]">
              {viewAllLabel}
            </AppLink>
          ) : null}
        </div>
        <div className="border border-dashed border-neutral-300 bg-white px-6 py-14 text-center text-sm text-neutral-600">
          {emptyMessage}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-serif text-4xl text-black">{title}</h2>
        <div className="flex items-center gap-3">
          {viewAllHref ? (
            <AppLink href={viewAllHref} className="text-xs uppercase tracking-[0.12em]">
              {viewAllLabel}
            </AppLink>
          ) : null}

          <div className="hidden items-center gap-2 md:flex xl:hidden">
            <button
              type="button"
              onClick={() => setTabletIndex((current) => Math.max(0, current - 1))}
              disabled={safeTabletIndex === 0}
              aria-label="წინა პროდუქტები"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black bg-white text-black transition-colors duration-200 hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-300 disabled:hover:bg-white disabled:hover:text-neutral-300"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setTabletIndex((current) => Math.min(maxTabletIndex, current + 1))}
              disabled={safeTabletIndex >= maxTabletIndex}
              aria-label="შემდეგი პროდუქტები"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black bg-white text-black transition-colors duration-200 hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-300 disabled:hover:bg-white disabled:hover:text-neutral-300"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="hidden items-center gap-2 xl:flex">
            <button
              type="button"
              onClick={() => setDesktopIndex((current) => Math.max(0, current - 1))}
              disabled={safeDesktopIndex === 0}
              aria-label="წინა პროდუქტები"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black bg-white text-black transition-colors duration-200 hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-300 disabled:hover:bg-white disabled:hover:text-neutral-300"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setDesktopIndex((current) => Math.min(maxDesktopIndex, current + 1))}
              disabled={safeDesktopIndex >= maxDesktopIndex}
              aria-label="შემდეგი პროდუქტები"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black bg-white text-black transition-colors duration-200 hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-300 disabled:hover:bg-white disabled:hover:text-neutral-300"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="md:hidden">
        <div className="-mx-4 overflow-x-auto px-4 pb-2">
          <div className="flex snap-x snap-mandatory gap-4">
            {products.map((product) => (
              <div key={product.id} className="w-full min-w-full snap-start">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="hidden md:block xl:hidden">
        <DesktopCarousel pages={tabletPages} columnsClassName="grid-cols-2" index={safeTabletIndex} />
      </div>

      <div className="hidden xl:block">
        <DesktopCarousel pages={desktopPages} columnsClassName="grid-cols-4" index={safeDesktopIndex} />
      </div>
    </section>
  );
}
