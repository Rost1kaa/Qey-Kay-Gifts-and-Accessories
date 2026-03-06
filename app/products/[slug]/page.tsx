import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { ProductGallery } from "@/components/product/ProductGallery";
import type { ProductGalleryMediaItem } from "@/components/product/gallery-types";
import { ProductBadges } from "@/components/products/product-badges";
import { ProductGrid } from "@/components/products/product-grid";
import { WishlistButton } from "@/components/products/wishlist-button";
import { ProductPageView } from "@/components/providers/product-page-view";
import { AppLink } from "@/components/ui/AppLink";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { SITE_FULL_NAME } from "@/lib/brand";
import { getProductBySlugSafe } from "@/lib/data/getProductBySlug";
import { getRepository } from "@/lib/data/repository";
import { getCatalogProductById, getCatalogProducts, type ProductWithPrimaryImage } from "@/lib/data/products";
import type { ProductWithImages } from "@/lib/types";
import { getDiscountedPrice } from "@/lib/product-pricing";
import { formatGel } from "@/lib/utils";

interface ProductDetailPageProps {
  params: Promise<{ slug?: string }>;
}

const FALLBACK_IMAGE = "/images/products/mosaic-light.svg";
const getSafeProductBySlugCached = cache((slug: string) => getProductBySlugSafe(slug));

function resolveGalleryMedia(product: ProductWithPrimaryImage): ProductGalleryMediaItem[] {
  if (Array.isArray(product.media) && product.media.length > 0) {
    return product.media
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        id: item.id,
        url: item.url,
        type: item.type,
        position: item.position,
      }));
  }

  return (product.images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item, index) => ({
      id: item.id,
      url: item.url,
      type: "image" as const,
      position: index + 1,
    }));
}

function resolvePrimaryImageUrl(product: ProductWithPrimaryImage) {
  const media = resolveGalleryMedia(product);
  return media.find((item) => item.type === "image")?.url ?? product.primary_image_url ?? FALLBACK_IMAGE;
}

function ProductLoadErrorState() {
  return (
    <div className="space-y-6 border border-neutral-200 bg-white p-8 text-center">
      <h1 className="font-editorial text-4xl text-black">შეცდომა</h1>
      <p className="mx-auto max-w-xl text-base text-neutral-600">პროდუქტის ჩატვირთვა ვერ მოხერხდა.</p>
      <div className="flex justify-center">
        <AppLink href="/products" variant="pill" tone="light">
          ყველა პროდუქტის ნახვა
        </AppLink>
      </div>
    </div>
  );
}

async function resolveProduct(slug: string): Promise<{
  product: ProductWithPrimaryImage | null;
  error: string | null;
}> {
  const { product: rawProduct, error } = await getSafeProductBySlugCached(slug);
  if (error) {
    return { product: null, error };
  }
  if (!rawProduct) {
    return { product: null, error: null };
  }

  try {
    const catalogProduct = await getCatalogProductById(rawProduct.id);
    if (catalogProduct) {
      return { product: catalogProduct, error: null };
    }
  } catch (catalogError) {
    const message = catalogError instanceof Error ? catalogError.message : "უცნობი შეცდომა";
    console.error("[product-page] getCatalogProductById failed", {
      slug,
      productId: rawProduct.id,
      message,
    });
  }

  return {
    product: {
      ...(rawProduct as ProductWithImages),
      primary_image_url: [...(rawProduct.images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null,
    },
    error: null,
  };
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = typeof slug === "string" ? slug.trim() : "";

  if (!normalizedSlug) {
    return {
      title: "პროდუქტი ვერ მოიძებნა",
      description: "მითითებული პროდუქტი ვერ მოიძებნა.",
    };
  }

  const { product, error } = await resolveProduct(normalizedSlug);
  if (error || !product) {
    return {
      title: "პროდუქტი ვერ მოიძებნა",
      description: error ?? "მითითებული პროდუქტი ვერ მოიძებნა.",
    };
  }

  const primaryImage =
    [...(product.media ?? [])]
      .filter((item) => item.type === "image")
      .sort((a, b) => a.position - b.position)[0]?.url ??
    [...(product.images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url;
  const description = (product.description_ka || "პროდუქტის აღწერა მალე დაემატება.").slice(0, 160);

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
  try {
    const slugs = await getRepository().listProductSlugs();
    return slugs.map((entry) => ({ slug: entry.slug }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "უცნობი შეცდომა";
    console.error("[product-page] listProductSlugs failed", { message });
    return [];
  }
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const normalizedSlug = typeof slug === "string" ? slug.trim() : "";

  if (!normalizedSlug) {
    notFound();
  }

  const { product, error } = await resolveProduct(normalizedSlug);

  if (error) {
    return <ProductLoadErrorState />;
  }

  if (!product) {
    notFound();
  }

  let related: ProductWithPrimaryImage[] = [];
  try {
    related = (
      await getCatalogProducts({
        categorySlug: product.category?.slug,
        sort: "newest",
      })
    )
      .filter((entry) => entry.id !== product.id)
      .slice(0, 4);
  } catch (relatedError) {
    const message = relatedError instanceof Error ? relatedError.message : "უცნობი შეცდომა";
    console.error("[product-page] getCatalogProducts failed", {
      slug: normalizedSlug,
      message,
    });
  }

  const galleryMedia = resolveGalleryMedia(product);
  const primaryImageUrl = resolvePrimaryImageUrl(product);
  const price = Number.isFinite(Number(product.price_gel)) ? Number(product.price_gel) : 0;
  const discountedPrice = getDiscountedPrice(price, product.sale_percent, product.is_sale);
  const description = product.description_ka?.trim() || "პროდუქტის აღწერა მალე დაემატება.";
  const stock = Number.isFinite(Number(product.stock)) ? Number(product.stock) : 0;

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
        <ProductGallery productTitle={product.name_ka} media={galleryMedia} />

        <div className="space-y-5">
          <p className="text-base text-neutral-600">
            {product.category?.name_ka}
            {product.subcategory?.name_ka ? ` / ${product.subcategory.name_ka}` : ""}
          </p>
          <h1 className="font-editorial text-5xl text-black">{product.name_ka}</h1>

          <ProductBadges isNew={product.is_new} isSale={product.is_sale} salePercent={product.sale_percent} />

          {discountedPrice ? (
            <div className="space-y-1">
              <p className="text-3xl font-semibold text-black">{formatGel(discountedPrice)}</p>
              <p className="text-base text-neutral-500 line-through">{formatGel(price)}</p>
            </div>
          ) : (
            <p className="text-3xl font-semibold text-black">{formatGel(price)}</p>
          )}

          <p className="text-base leading-8 text-neutral-600">{description}</p>

          <div className="border border-neutral-200 px-4 py-3 text-sm text-neutral-600">მარაგი: {stock} ერთეული</div>

          <div className="flex flex-wrap gap-3 pt-2">
            <AddToCartButton
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name_ka,
                priceGel: discountedPrice ?? price,
                imageUrl: primaryImageUrl,
              }}
            />
            <WishlistButton productId={product.id} />
            <AppLink href="/cart" variant="outline" tone="light">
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
