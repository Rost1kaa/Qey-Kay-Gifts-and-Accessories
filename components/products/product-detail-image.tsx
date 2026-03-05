"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ProductImage } from "@/components/ProductImage";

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
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isZoomOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsZoomOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isZoomOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsZoomOpen(true)}
        className="group relative w-full cursor-zoom-in overflow-hidden border border-neutral-200 bg-white"
        aria-label="სურათის გადიდება"
      >
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          width={880}
          height={980}
          optimizeWidth={1200}
          optimizeHeight={1400}
          className="h-full w-full transition duration-500 group-hover:scale-[1.02]"
          priority
        />
      </button>

      <div
        className={`fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm transition-opacity duration-300 ${
          isZoomOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setIsZoomOpen(false)}
        aria-hidden={!isZoomOpen}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} სურათის გადიდება`}
          className="relative flex h-full w-full max-w-5xl items-center justify-center"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/40 text-white transition-colors duration-200 hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            aria-label="დახურვა"
          >
            <X size={18} />
          </button>

          <div className="relative h-full max-h-[88vh] w-full overflow-hidden border border-white/30 bg-white">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              fill
              optimizeWidth={1800}
              optimizeHeight={2200}
              sizes="100vw"
              className="object-contain"
              priority
            />
          </div>
        </div>
      </div>
    </>
  );
}
