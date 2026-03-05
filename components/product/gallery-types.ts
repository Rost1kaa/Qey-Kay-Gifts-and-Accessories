import type { ProductMediaType } from "@/lib/types";

export interface ProductGalleryMediaItem {
  id: string;
  url: string;
  type: ProductMediaType;
  position: number;
}

export type ProductGalleryTab = "images" | "videos";
