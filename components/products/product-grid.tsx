import { ProductCard } from "@/components/products/product-card";
import type { ProductWithPrimaryImage } from "@/lib/data/products";

interface ProductGridProps {
  products: ProductWithPrimaryImage[];
  emptyMessage?: string;
}

export function ProductGrid({ products, emptyMessage }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="border border-dashed border-neutral-300 bg-white px-6 py-14 text-center text-sm text-neutral-600">
        {emptyMessage ?? "ამ ფილტრებით პროდუქტი ვერ მოიძებნა."}
      </div>
    );
  }

  return (
    <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
