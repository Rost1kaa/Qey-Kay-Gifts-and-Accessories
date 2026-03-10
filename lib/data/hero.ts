import { unstable_cache } from "next/cache";

import { resolveMediaUrl } from "@/lib/media-url";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface ProductImageRow {
  url: string | null;
  sort_order: number | null;
}

interface ProductMediaRow {
  url: string | null;
  type: "image" | "video" | null;
  position: number | null;
}

interface HeroProductRow {
  id: string;
  slug: string;
  created_at: string;
  product_images: ProductImageRow[] | null;
  product_media: ProductMediaRow[] | null;
}

export interface HeroProductImage {
  productId: string;
  productSlug: string;
  imageUrl: string;
  createdAt: string;
}

async function loadHeroProductImages(poolSize: number): Promise<HeroProductImage[]> {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("products")
    .select("id, slug, created_at, product_images(url, sort_order), product_media(url, type, position)")
    .order("created_at", { ascending: false })
    .limit(Math.max(poolSize, 30));

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as HeroProductRow[];

  return rows
    .map((row) => {
      const primaryMediaImage = [...(row.product_media ?? [])]
        .filter((media) => media.type === "image" && Boolean(media.url))
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0];

      const primaryLegacyImage = [...(row.product_images ?? [])]
        .filter((image) => Boolean(image.url))
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0];

      const imageUrl = resolveMediaUrl(primaryMediaImage?.url ?? primaryLegacyImage?.url ?? null);
      if (!imageUrl) {
        return null;
      }

      return {
        productId: row.id,
        productSlug: row.slug,
        imageUrl,
        createdAt: row.created_at,
      } satisfies HeroProductImage;
    })
    .filter((entry): entry is HeroProductImage => Boolean(entry))
    .slice(0, poolSize);
}

export const getHeroProductImages = unstable_cache(
  async () => {
    try {
      return await loadHeroProductImages(48);
    } catch (error) {
      console.error("Failed to load hero rotating images", error);
      return [] as HeroProductImage[];
    }
  },
  ["home:hero:images"],
  {
    tags: ["products:list"],
  },
);
