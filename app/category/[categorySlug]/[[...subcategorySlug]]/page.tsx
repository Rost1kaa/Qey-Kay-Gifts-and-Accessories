import { notFound } from "next/navigation";

import { ProductGrid } from "@/components/products/product-grid";
import { AppLink } from "@/components/ui/AppLink";
import { getCachedCategoryBySlug, getCachedProductsList } from "@/lib/data/cached";
import { getRepository } from "@/lib/data/repository";

interface CategoryPageProps {
  params: Promise<{
    categorySlug: string;
    subcategorySlug?: string[];
  }>;
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { categorySlug, subcategorySlug } = await params;
  const repository = getRepository();
  const categories = await repository.getCategories();

  const category = await getCachedCategoryBySlug(categorySlug);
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

  const products = await getCachedProductsList({
    categorySlug,
    subcategorySlug: subcategory?.slug,
    sort: "newest",
  });

  const children = categories.filter((entry) => entry.parent_id === category.id);

  return (
    <div className="space-y-8">
      <div className="space-y-5 border-b border-[#ececec] pb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-[#555555]">კატეგორია</p>
        <h1 className="font-editorial text-5xl text-[#111111]">{subcategory?.name_ka ?? category.name_ka}</h1>
        <p className="text-sm text-[#555555]">{products.length} პროდუქტი</p>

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

      <ProductGrid products={products} emptyMessage="ამ კატეგორიაში პროდუქტი ჯერ არ არის." />
    </div>
  );
}

