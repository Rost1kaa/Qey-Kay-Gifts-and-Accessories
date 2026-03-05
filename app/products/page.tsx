import type { Metadata } from "next";

import { ProductFiltersForm } from "@/components/products/product-filters-form";
import { ProductGrid } from "@/components/products/product-grid";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getCatalogCategories } from "@/lib/data/categories";
import { getCatalogProducts } from "@/lib/data/products";

export const metadata: Metadata = {
  title: "პროდუქტები",
  description: "დაათვალიერე Qey-ს პროდუქტები: საჩუქრები, აქსესუარები და ხელნაკეთი ნივთები.",
};

interface ProductsPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    subcategory?: string;
    sort?: "newest" | "price_asc" | "price_desc";
    featured?: string;
    sale?: string;
    new?: string;
    min?: string;
    max?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const [categories, products] = await Promise.all([
    getCatalogCategories(),
    getCatalogProducts({
      search: params.q,
      categorySlug: params.category,
      subcategorySlug: params.subcategory,
      sort: params.sort || "newest",
      featured: params.featured === "1" ? true : undefined,
      isSale: params.sale === "1" ? true : undefined,
      isNew: params.new === "1" ? true : undefined,
      minPrice: params.min ? Number(params.min) : undefined,
      maxPrice: params.max ? Number(params.max) : undefined,
    }),
  ]);

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "პროდუქტები" }]} />

      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">პროდუქტები</h1>
        <p className="max-w-2xl text-sm text-neutral-600">
          აღმოაჩინე ქართული ბუტიკის კურირებული კატალოგი. გამოიყენე ფილტრები და სწრაფად იპოვე სასურველი სტილი.
        </p>
      </div>

      <ProductFiltersForm categories={categories} />

      <p className="text-xs uppercase tracking-[0.12em] text-neutral-600">ნაპოვნია {products.length} პროდუქტი</p>

      <ProductGrid products={products} emptyMessage="ამ პირობებით პროდუქტები არ მოიძებნა." />
    </div>
  );
}
