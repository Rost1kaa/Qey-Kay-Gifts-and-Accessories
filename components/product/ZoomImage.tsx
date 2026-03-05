"use client";

import { useMemo, useState } from "react";

import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/utils";

interface ZoomImageProps {
  src: string;
  alt: string;
  zoomScale?: number;
  mode?: "inside" | "panel" | "auto";
  className?: string;
  priority?: boolean;
  sizes?: string;
  optimizeWidth?: number;
  optimizeHeight?: number;
  onError?: () => void;
}

const lensSizePercent = 28;

export function ZoomImage({
  src,
  alt,
  zoomScale = 1.4,
  mode = "auto",
  className,
  priority = false,
  sizes = "(min-width: 1280px) 56vw, 100vw",
  optimizeWidth = 1400,
  optimizeHeight = 1600,
  onError,
}: ZoomImageProps) {
  const [active, setActive] = useState(false);
  const [position, setPosition] = useState({ x: 50, y: 50 });

  const allowMotion = useMemo(() => {
    if (typeof window === "undefined") {
      return true;
    }
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const insideVisibilityClass =
    mode === "auto" ? "xl:hidden" : mode === "inside" ? "block" : "hidden";
  const panelVisibilityClass =
    mode === "auto" ? "hidden xl:block" : mode === "panel" ? "block" : "hidden";

  function handlePointerMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setPosition({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  }

  const transformStyle = {
    transformOrigin: `${position.x}% ${position.y}%`,
    transform: `scale(${zoomScale})`,
  } satisfies React.CSSProperties;

  return (
    <div
      className={cn("relative h-full w-full cursor-zoom-in overflow-hidden bg-neutral-100", className)}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onMouseMove={handlePointerMove}
    >
      <SmartImage
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        optimizeWidth={optimizeWidth}
        optimizeHeight={optimizeHeight}
        className="object-cover"
        onError={onError}
      />

      <div
        className={cn(
          "pointer-events-none absolute border border-black/30 bg-white/15 transition-opacity duration-150",
          insideVisibilityClass,
          active ? "opacity-100" : "opacity-0",
        )}
        style={{
          width: `${lensSizePercent}%`,
          height: `${lensSizePercent}%`,
          left: `${position.x}%`,
          top: `${position.y}%`,
          transform: "translate(-50%, -50%)",
        }}
      />

      <div
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-200",
          insideVisibilityClass,
          active ? "opacity-100" : "opacity-0",
        )}
      >
        <div
          className={cn(
            "absolute inset-0",
            allowMotion ? "transition-transform duration-150 ease-out" : "",
          )}
          style={transformStyle}
        >
          <SmartImage
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            optimizeWidth={optimizeWidth}
            optimizeHeight={optimizeHeight}
            className="object-cover"
          />
        </div>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute bottom-3 right-3 top-3 w-[42%] overflow-hidden border border-neutral-200 bg-white/90 shadow-sm transition-opacity duration-200",
          panelVisibilityClass,
          active ? "opacity-100" : "opacity-0",
        )}
      >
        <div
          className={cn(
            "absolute inset-0",
            allowMotion ? "transition-transform duration-150 ease-out" : "",
          )}
          style={transformStyle}
        >
          <SmartImage
            src={src}
            alt={alt}
            fill
            sizes="40vw"
            optimizeWidth={1800}
            optimizeHeight={1800}
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}
