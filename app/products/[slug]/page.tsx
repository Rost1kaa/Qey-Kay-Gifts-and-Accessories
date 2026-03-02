import { notFound } from "next/navigation";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductDetailImage } from "@/components/products/product-detail-image";
import { WishlistButton } from "@/components/products/wishlist-button";
import { ProductPageView } from "@/components/providers/product-page-view";
import { AppLink } from "@/components/ui/AppLink";
import { getCachedProductById, getCachedProductsList } from "@/lib/data/cached";
import { getRepository } from "@/lib/data/repository";
import { formatGel } from "@/lib/utils";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = await getRepository().listProductSlugs();
  return slugs.map((entry) => ({ slug: entry.slug }));
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const rawProduct = await getRepository().getProductBySlug(slug);

  if (!rawProduct) {
    notFound();
  }

  const product = (await getCachedProductById(rawProduct.id)) ?? rawProduct;
  const related = (
    await getCachedProductsList({
      categorySlug: product.category?.slug,
      sort: "newest",
    })
  )
    .filter((entry) => entry.id !== product.id)
    .slice(0, 4);

  const image = product.images[0]?.url ?? "/images/products/mosaic-light.svg";

  return (
    <div className="space-y-14">
      <ProductPageView path={`/products/${product.slug}`} productId={product.id} />

      <div className="grid gap-10 border border-[#ececec] bg-white p-6 lg:grid-cols-[1fr_0.9fr] lg:p-10">
        <ProductDetailImage
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name_ka,
            priceGel: Number(product.price_gel),
            imageUrl: image,
          }}
        />

        <div className="space-y-5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#555555]">
            {product.category?.name_ka} / {product.subcategory?.name_ka ?? "ყველა"}
          </p>
          <h1 className="font-editorial text-5xl text-[#111111]">{product.name_ka}</h1>
          <p className="text-3xl font-semibold text-[#111111]">{formatGel(Number(product.price_gel))}</p>
          <p className="text-sm leading-8 text-[#555555]">{product.description_ka}</p>

          <div className="border border-[#ececec] px-4 py-3 text-xs uppercase tracking-[0.12em] text-[#555555]">
            მარაგი: {product.stock} ერთეული
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <AddToCartButton
              className="uppercase tracking-[0.15em]"
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name_ka,
                priceGel: Number(product.price_gel),
                imageUrl: image,
              }}
            />
            <WishlistButton productId={product.id} />
            <AppLink href="/cart" variant="outline" tone="light" className="uppercase tracking-[0.15em]">
              კალათის ნახვა
            </AppLink>
          </div>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="font-editorial text-4xl text-[#111111]">მსგავსი პროდუქტები</h2>
        <ProductGrid products={related} emptyMessage="მსგავსი პროდუქტი ჯერ არ გვაქვს." />
      </section>
    </div>
  );
}
