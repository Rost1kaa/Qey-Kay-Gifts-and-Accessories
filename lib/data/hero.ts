import { unstable_noStore as noStore } from "next/cache";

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

async function loadHeroProductRows(): Promise<HeroProductRow[]> {
  const supabase = createSupabaseAdminClient();
  const pageSize = 500;
  const rows: HeroProductRow[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("products")
      .select("id, slug, created_at, product_images(url, sort_order), product_media(url, type, position)")
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw error;
    }

    const pageRows = (data ?? []) as HeroProductRow[];
    if (pageRows.length === 0) {
      break;
    }

    rows.push(...pageRows);
    if (pageRows.length < pageSize) {
      break;
    }

    offset += pageSize;
  }

  return rows;
}

async function loadHeroProductImages(): Promise<HeroProductImage[]> {
  const rows = await loadHeroProductRows();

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
    .filter((entry): entry is HeroProductImage => Boolean(entry));
}

export async function getHeroProductImages() {
  noStore();

  try {
    return await loadHeroProductImages();
  } catch (error) {
    console.error("Failed to load hero rotating images", error);
    return [] as HeroProductImage[];
  }
}
