import { unstable_noStore as noStore } from "next/cache";

import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface HeroCategoryRow {
  id: string;
  slug: string;
  parent_id: string | null;
}

interface HeroProductRow {
  id: string;
  slug: string;
  name_ka: string;
  category_id: string;
  subcategory_id: string | null;
  created_at: string;
}

interface HeroProductImageRow {
  product_id: string;
  url: string;
  sort_order: number;
}

interface HeroPageViewRow {
  product_id: string | null;
}

export interface HeroBlockProduct {
  id: string;
  slug: string;
  name_ka: string;
  primary_image_url: string | null;
  views: number;
  created_at: string;
}

export interface HomepageHeroBlocks {
  global: HeroBlockProduct | null;
  accessories: HeroBlockProduct | null;
  handmade: HeroBlockProduct | null;
}

interface HeroDataContext {
  categories: HeroCategoryRow[];
  products: HeroProductRow[];
  images: HeroProductImageRow[];
  views: HeroPageViewRow[];
}

async function getHeroDataContext(): Promise<HeroDataContext> {
  noStore();

  const client = createSupabaseAdminClient();

  const [categoriesResult, productsResult, imagesResult, viewsResult] = await Promise.all([
    client.from("categories").select("id,slug,parent_id"),
    client.from("products").select("id,slug,name_ka,category_id,subcategory_id,created_at"),
    client.from("product_images").select("product_id,url,sort_order").order("sort_order", { ascending: true }),
    client.from("page_views").select("product_id").not("product_id", "is", null),
  ]);

  if (categoriesResult.error) {
    throw categoriesResult.error;
  }
  if (productsResult.error) {
    throw productsResult.error;
  }
  if (imagesResult.error) {
    throw imagesResult.error;
  }
  if (viewsResult.error) {
    throw viewsResult.error;
  }

  return {
    categories: (categoriesResult.data ?? []) as HeroCategoryRow[],
    products: (productsResult.data ?? []) as HeroProductRow[],
    images: (imagesResult.data ?? []) as HeroProductImageRow[],
    views: (viewsResult.data ?? []) as HeroPageViewRow[],
  };
}

function buildViewCountsMap(views: HeroPageViewRow[]) {
  const counts = new Map<string, number>();

  views.forEach((view) => {
    if (!view.product_id) {
      return;
    }

    counts.set(view.product_id, (counts.get(view.product_id) ?? 0) + 1);
  });

  return counts;
}

function buildPrimaryImageMap(images: HeroProductImageRow[]) {
  const primaryByProductId = new Map<string, string | null>();

  images.forEach((image) => {
    if (primaryByProductId.has(image.product_id)) {
      return;
    }

    const normalized = normalizeImageUrl(image.url);
    primaryByProductId.set(image.product_id, normalized ?? null);
  });

  return primaryByProductId;
}

function compareByCreatedAtDesc(a: HeroProductRow, b: HeroProductRow) {
  return b.created_at.localeCompare(a.created_at);
}

function toHeroBlockProduct(
  product: HeroProductRow,
  views: number,
  primaryImageByProductId: Map<string, string | null>,
): HeroBlockProduct {
  return {
    id: product.id,
    slug: product.slug,
    name_ka: product.name_ka,
    primary_image_url: primaryImageByProductId.get(product.id) ?? null,
    views,
    created_at: product.created_at,
  };
}

function pickMostViewedWithFallback(
  products: HeroProductRow[],
  viewCountsByProductId: Map<string, number>,
  primaryImageByProductId: Map<string, string | null>,
) {
  if (products.length === 0) {
    return null;
  }

  const rankedByViews = products
    .map((product) => ({
      product,
      views: viewCountsByProductId.get(product.id) ?? 0,
    }))
    .filter((entry) => entry.views > 0)
    .sort((a, b) => b.views - a.views || compareByCreatedAtDesc(a.product, b.product));

  if (rankedByViews.length > 0) {
    const top = rankedByViews[0];
    return toHeroBlockProduct(top.product, top.views, primaryImageByProductId);
  }

  const latest = [...products].sort(compareByCreatedAtDesc)[0];
  return latest ? toHeroBlockProduct(latest, 0, primaryImageByProductId) : null;
}

function filterProductsByCategorySlug(
  categories: HeroCategoryRow[],
  products: HeroProductRow[],
  slug: string,
) {
  const topLevel = categories.find((category) => category.slug === slug && category.parent_id === null);
  if (!topLevel) {
    return [];
  }

  const childIds = new Set(
    categories
      .filter((category) => category.parent_id === topLevel.id)
      .map((category) => category.id),
  );

  return products.filter((product) => {
    if (product.category_id === topLevel.id) {
      return true;
    }

    if (childIds.has(product.category_id)) {
      return true;
    }

    return Boolean(product.subcategory_id && childIds.has(product.subcategory_id));
  });
}

export async function getMostViewedProductGlobal() {
  const context = await getHeroDataContext();
  const viewCountsByProductId = buildViewCountsMap(context.views);
  const primaryImageByProductId = buildPrimaryImageMap(context.images);

  return pickMostViewedWithFallback(context.products, viewCountsByProductId, primaryImageByProductId);
}

export async function getMostViewedProductByCategorySlug(slug: string) {
  const context = await getHeroDataContext();
  const viewCountsByProductId = buildViewCountsMap(context.views);
  const primaryImageByProductId = buildPrimaryImageMap(context.images);
  const categoryProducts = filterProductsByCategorySlug(context.categories, context.products, slug);

  return pickMostViewedWithFallback(categoryProducts, viewCountsByProductId, primaryImageByProductId);
}

export async function getHomepageHeroBlocks(): Promise<HomepageHeroBlocks> {
  const context = await getHeroDataContext();
  const viewCountsByProductId = buildViewCountsMap(context.views);
  const primaryImageByProductId = buildPrimaryImageMap(context.images);

  return {
    global: pickMostViewedWithFallback(context.products, viewCountsByProductId, primaryImageByProductId),
    accessories: pickMostViewedWithFallback(
      filterProductsByCategorySlug(context.categories, context.products, "aqsesuarebi"),
      viewCountsByProductId,
      primaryImageByProductId,
    ),
    handmade: pickMostViewedWithFallback(
      filterProductsByCategorySlug(context.categories, context.products, "xelnaketi-suvenirebi-da-naxatebi"),
      viewCountsByProductId,
      primaryImageByProductId,
    ),
  };
}
