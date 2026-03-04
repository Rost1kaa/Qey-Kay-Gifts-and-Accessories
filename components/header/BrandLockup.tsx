"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";

interface BrandLockupProps {
  logoSrc: string;
  brandAlt: string;
  tagline: string;
  className?: string;
  logoClassName?: string;
  taglineClassName?: string;
  showTagline?: boolean;
}

export function BrandLockup({
  logoSrc,
  brandAlt,
  tagline,
  className,
  logoClassName,
  taglineClassName,
  showTagline = true,
}: BrandLockupProps) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <Image
        src={logoSrc}
        alt={brandAlt}
        width={240}
        height={72}
        priority
        sizes="(max-width: 640px) 128px, (max-width: 1024px) 160px, 190px"
        className={cn("h-8 w-auto select-none sm:h-9 lg:h-10", logoClassName)}
      />

      {showTagline ? (
        <span className={cn("mt-1 text-xs leading-tight tracking-wide text-neutral-600 sm:text-sm", taglineClassName)}>{tagline}</span>
      ) : null}
    </div>
  );
}
