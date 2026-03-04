"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface BrandLockupProps {
  logoSrc: string;
  brandAlt: string;
  tagline: string;
  fallbackLogoSrc?: string;
  className?: string;
  logoClassName?: string;
  taglineClassName?: string;
  showTagline?: boolean;
}

export function BrandLockup({
  logoSrc,
  brandAlt,
  tagline,
  fallbackLogoSrc,
  className,
  logoClassName,
  taglineClassName,
  showTagline = true,
}: BrandLockupProps) {
  const [currentLogoSrc, setCurrentLogoSrc] = useState(logoSrc);

  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <Image
        src={currentLogoSrc}
        alt={brandAlt}
        width={240}
        height={72}
        priority
        sizes="(max-width: 640px) 128px, (max-width: 1024px) 160px, 190px"
        className={cn("h-8 w-auto select-none sm:h-9 lg:h-10", logoClassName)}
        onError={() => {
          if (fallbackLogoSrc && currentLogoSrc !== fallbackLogoSrc) {
            setCurrentLogoSrc(fallbackLogoSrc);
          }
        }}
      />

      {showTagline ? (
        <span className={cn("mt-1 text-[12px] tracking-[0.08em] text-neutral-600", taglineClassName)}>{tagline}</span>
      ) : null}
    </div>
  );
}
