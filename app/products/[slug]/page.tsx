import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { ProductBadges } from "@/components/products/product-badges";
import { ProductDetailImage } from "@/components/products/product-detail-image";
import { ProductGrid } from "@/components/products/product-grid";
import { WishlistButton } from "@/components/products/wishlist-button";
import { ProductPageView } from "@/components/providers/product-page-view";
import { AppLink } from "@/components/ui/AppLink";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { SITE_FULL_NAME } from "@/lib/brand";
import { getRepository } from "@/lib/data/repository";
import { getCatalogProductById, getCatalogProducts, type ProductWithPrimaryImage } from "@/lib/data/products";
import { getDiscountedPrice } from "@/lib/product-pricing";
import { formatGel } from "@/lib/utils";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

const getRawProductBySlug = cache(async (slug: string) => getRepository().getProductBySlug(slug));

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getRawProductBySlug(slug);

  if (!product) {
    return {
      title: "პროდუქტი ვერ მოიძებნა",
      description: "მითითებული პროდუქტი ვერ მოიძებნა.",
    };
  }

  const primaryImage = [...product.images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url;
  const description = product.description_ka.slice(0, 160);

  return {
    title: {
      absolute: `${product.name_ka} — ${SITE_FULL_NAME}`,
    },
    description,
    openGraph: {
      type: "website",
      title: `${product.name_ka} — ${SITE_FULL_NAME}`,
      description,
      images: primaryImage ? [{ url: primaryImage, alt: product.name_ka }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name_ka} — ${SITE_FULL_NAME}`,
      description,
      images: primaryImage ? [primaryImage] : undefined,
    },
  };
}

export async function generateStaticParams() {
  const slugs = await getRepository().listProductSlugs();
  return slugs.map((entry) => ({ slug: entry.slug }));
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const rawProduct = await getRawProductBySlug(slug);

  if (!rawProduct) {
    notFound();
  }

  const product: ProductWithPrimaryImage = (await getCatalogProductById(rawProduct.id)) ?? {
    ...rawProduct,
    primary_image_url: [...rawProduct.images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null,
  };

  const related = (
    await getCatalogProducts({
      categorySlug: product.category?.slug,
      sort: "newest",
    })
  )
    .filter((entry) => entry.id !== product.id)
    .slice(0, 4);

  const image = product.primary_image_url ?? "/images/products/mosaic-light.svg";
  const discountedPrice = getDiscountedPrice(Number(product.price_gel), product.sale_percent, product.is_sale);

  return (
    <div className="space-y-14">
      <ProductPageView path={`/products/${product.slug}`} productId={product.id} />
      <Breadcrumbs
        items={[
          { label: "პროდუქტები", href: "/products" },
          { label: product.name_ka },
        ]}
      />

      <div className="grid gap-10 border border-neutral-200 bg-white p-6 lg:grid-cols-[1fr_0.9fr] lg:p-10">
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
          <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-600">
            {product.category?.name_ka}
            {product.subcategory?.name_ka ? ` / ${product.subcategory.name_ka}` : ""}
          </p>
          <h1 className="font-editorial text-5xl text-black">{product.name_ka}</h1>

          <ProductBadges
            isNew={product.is_new}
            isSale={product.is_sale}
            salePercent={product.sale_percent}
          />

          {discountedPrice ? (
            <div className="space-y-1">
              <p className="text-3xl font-semibold text-black">{formatGel(discountedPrice)}</p>
              <p className="text-sm text-neutral-500 line-through">{formatGel(Number(product.price_gel))}</p>
            </div>
          ) : (
            <p className="text-3xl font-semibold text-black">{formatGel(Number(product.price_gel))}</p>
          )}

          <p className="text-sm leading-8 text-neutral-600">{product.description_ka}</p>

          <div className="border border-neutral-200 px-4 py-3 text-xs uppercase tracking-[0.12em] text-neutral-600">
            მარაგი: {product.stock} ერთეული
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <AddToCartButton
              className="uppercase tracking-[0.15em]"
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name_ka,
                priceGel: discountedPrice ?? Number(product.price_gel),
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
        <h2 className="font-editorial text-4xl text-black">მსგავსი პროდუქტები</h2>
        <ProductGrid products={related} emptyMessage="მსგავსი პროდუქტები ჯერ არ არის." />
      </section>
    </div>
  );
}
