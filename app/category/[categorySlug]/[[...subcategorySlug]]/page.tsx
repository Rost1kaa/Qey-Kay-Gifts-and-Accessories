import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductGrid } from "@/components/products/product-grid";
import { AppLink } from "@/components/ui/AppLink";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { HANDMADE_CATEGORY_SLUG, sortSubcategories } from "@/lib/category-order";
import { getCatalogCategoryBySlug } from "@/lib/data/categories";
import { getRepository } from "@/lib/data/repository";
import { getCatalogProducts } from "@/lib/data/products";

interface CategoryPageProps {
  params: Promise<{
    categorySlug: string;
    subcategorySlug?: string[];
  }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { categorySlug, subcategorySlug } = await params;
  const repository = getRepository();
  const category = await getCatalogCategoryBySlug(categorySlug);

  if (!category || category.parent_id) {
    return {
      title: "კატეგორია ვერ მოიძებნა",
      description: "მითითებული კატეგორია ვერ მოიძებნა.",
    };
  }

  const subSlug = subcategorySlug?.[0];
  const categories = await repository.getCategories();
  const subcategory = subSlug
    ? categories.find((entry) => entry.slug === subSlug && entry.parent_id === category.id)
    : null;

  const title = subcategory?.name_ka ?? category.name_ka;
  const description = `${title} — Qey-ს კატეგორია. აღმოაჩინეთ ელეგანტური საჩუქრები და აქსესუარები.`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { categorySlug, subcategorySlug } = await params;
  const repository = getRepository();
  const categories = await repository.getCategories();

  const category = await getCatalogCategoryBySlug(categorySlug);
  if (!category || category.parent_id) {
    notFound();
  }

  const subSlug = subcategorySlug?.[0];
  const subcategory = subSlug
    ? categories.find((entry) => entry.slug === subSlug && entry.parent_id === category.id)
    : null;

  if (subSlug && !subcategory) {
    notFound();
  }

  const products = await getCatalogProducts({
    categorySlug,
    subcategorySlug: subcategory?.slug,
    sort: "newest",
  });

  const children =
    category.slug === HANDMADE_CATEGORY_SLUG
      ? []
      : sortSubcategories(
          category.slug,
          categories.filter((entry) => entry.parent_id === category.id),
        );

  return (
    <div className="space-y-8">
      <Breadcrumbs
        items={[
          { label: category.name_ka, href: `/category/${category.slug}` },
          ...(subcategory ? [{ label: subcategory.name_ka }] : []),
        ]}
      />

      <div className="space-y-5 border-b border-neutral-200 pb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-neutral-600">კატეგორია</p>
        <h1 className="font-editorial text-5xl text-black">{subcategory?.name_ka ?? category.name_ka}</h1>
        <p className="text-sm text-neutral-600">{products.length} პროდუქტი</p>

        <div className="flex flex-wrap gap-2">
          <AppLink
            href={`/category/${category.slug}`}
            variant={!subcategory ? "pill" : "outline"}
            tone="light"
            className="h-9 px-4 text-xs uppercase tracking-[0.1em]"
          >
            ყველა
          </AppLink>
          {children.map((child) => (
            <AppLink
              key={child.id}
              href={`/category/${category.slug}/${child.slug}`}
              variant={subcategory?.id === child.id ? "pill" : "outline"}
              tone="light"
              className="h-9 px-4 text-xs uppercase tracking-[0.1em]"
            >
              {child.name_ka}
            </AppLink>
          ))}
        </div>
      </div>

      <ProductGrid products={products} emptyMessage="ამ კატეგორიაში პროდუქტები ჯერ არ არის." />
    </div>
  );
}
