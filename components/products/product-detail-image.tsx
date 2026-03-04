"use client";

import { useState } from "react";

import { useCart } from "@/components/providers/cart-provider";
import { ImageCartOverlay } from "@/components/ui/image-cart-overlay";
import { SmartImage } from "@/components/ui/smart-image";

interface ProductDetailImageProps {
  product: {
    id: string;
    slug: string;
    name: string;
    priceGel: number;
    imageUrl: string;
  };
}

export function ProductDetailImage({ product }: ProductDetailImageProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceGel: product.priceGel,
        imageUrl: product.imageUrl,
      },
      1,
    );

    setAdded(true);
    setTimeout(() => setAdded(false), 1000);
  }

  return (
    <div className="group relative overflow-hidden border border-neutral-200 bg-white">
      <SmartImage
        src={product.imageUrl}
        alt={product.name}
        width={880}
        height={980}
        optimizeWidth={1200}
        optimizeHeight={1400}
        className="h-full w-full cursor-pointer object-cover transition duration-500 group-hover:scale-[1.02]"
        priority
      />

      <ImageCartOverlay
        onAddToCart={handleAddToCart}
        ariaLabel={added ? "დამატებულია" : "კალათაში დამატება"}
        tone="light"
      />
    </div>
  );
}
