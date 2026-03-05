import type { HeroProductImage } from "@/lib/data/hero";
import type { HeroBlockProduct } from "@/lib/data/heroBlocks";

export interface HeroImageExclusions {
  productIds: Set<string>;
  imageUrls: Set<string>;
}

export function buildHeroImageExclusions(blocks: Array<HeroBlockProduct | null | undefined>): HeroImageExclusions {
  const productIds = new Set<string>();
  const imageUrls = new Set<string>();

  blocks.forEach((block) => {
    if (!block) {
      return;
    }

    productIds.add(block.id);

    if (block.primary_image_url) {
      imageUrls.add(block.primary_image_url);
    }
  });

  return { productIds, imageUrls };
}

export function filterDistinctHeroMainImages(images: HeroProductImage[], exclusions: HeroImageExclusions) {
  const seen = new Set<string>();

  return images.filter((image) => {
    if (exclusions.productIds.has(image.productId) || exclusions.imageUrls.has(image.imageUrl)) {
      return false;
    }

    const dedupeKey = `${image.productId}:${image.imageUrl}`;
    if (seen.has(dedupeKey)) {
      return false;
    }

    seen.add(dedupeKey);
    return true;
  });
}
