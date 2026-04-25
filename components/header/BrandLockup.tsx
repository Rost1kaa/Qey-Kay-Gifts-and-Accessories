"use client";

import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/utils";

interface BrandLockupProps {
  logoSrc: string;
  logoFallbackSrc?: string;
  brandAlt: string;
  tagline: string;
  className?: string;
  logoClassName?: string;
  taglineClassName?: string;
  showTagline?: boolean;
}

export function BrandLockup({
  logoSrc,
  logoFallbackSrc,
  brandAlt,
  tagline,
  className,
  logoClassName,
  taglineClassName,
  showTagline = true,
}: BrandLockupProps) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <SmartImage
        src={logoSrc}
        fallbackSrc={logoFallbackSrc}
        alt={brandAlt}
        width={240}
        height={72}
        priority
        sizes="(max-width: 640px) 128px, (max-width: 1024px) 160px, 190px"
        optimizeWidth={480}
        optimizeHeight={160}
        wrapperClassName="inline-flex bg-transparent"
        className={cn("h-8 w-auto select-none sm:h-9 lg:h-10", logoClassName)}
      />

      {showTagline ? <span className={cn("mt-1 text-base leading-tight text-neutral-600", taglineClassName)}>{tagline}</span> : null}
    </div>
  );
}
