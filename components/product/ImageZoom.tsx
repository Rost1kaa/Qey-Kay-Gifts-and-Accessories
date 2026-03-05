"use client";

import { useEffect, useRef } from "react";

import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/utils";

interface ImageZoomProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  optimizeWidth?: number;
  optimizeHeight?: number;
  onError?: () => void;
  disabled?: boolean;
  zoomScale?: number;
  maxOffsetPx?: number;
}

interface TransformState {
  x: number;
  y: number;
  scale: number;
}

const DESKTOP_POINTER_QUERY = "(min-width: 768px) and (hover: hover) and (pointer: fine)";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ImageZoom({
  src,
  alt,
  className,
  priority = false,
  sizes = "(min-width: 1280px) 56vw, 100vw",
  optimizeWidth = 1400,
  optimizeHeight = 1600,
  onError,
  disabled = false,
  zoomScale = 1.32,
  maxOffsetPx = 12,
}: ImageZoomProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const transformLayerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const isInteractiveRef = useRef(false);
  const hoveringRef = useRef(false);
  const targetRef = useRef<TransformState>({ x: 0, y: 0, scale: 1 });
  const currentRef = useRef<TransformState>({ x: 0, y: 0, scale: 1 });

  function stopAnimationFrame() {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }

  function applyTransform(transform: TransformState) {
    if (!transformLayerRef.current) {
      return;
    }

    transformLayerRef.current.style.transform = `translate3d(${transform.x.toFixed(2)}px, ${transform.y.toFixed(2)}px, 0) scale(${transform.scale.toFixed(4)})`;
  }

  function animate() {
    const moveLerp = 0.16;
    const returnLerp = 0.045;
    const lerp = hoveringRef.current ? moveLerp : returnLerp;

    const next: TransformState = {
      x: currentRef.current.x + (targetRef.current.x - currentRef.current.x) * lerp,
      y: currentRef.current.y + (targetRef.current.y - currentRef.current.y) * lerp,
      scale: currentRef.current.scale + (targetRef.current.scale - currentRef.current.scale) * lerp,
    };

    currentRef.current = next;
    applyTransform(next);

    const deltaX = Math.abs(targetRef.current.x - next.x);
    const deltaY = Math.abs(targetRef.current.y - next.y);
    const deltaScale = Math.abs(targetRef.current.scale - next.scale);
    const shouldContinue = hoveringRef.current || deltaX > 0.05 || deltaY > 0.05 || deltaScale > 0.001;

    if (shouldContinue) {
      frameRef.current = window.requestAnimationFrame(animate);
      return;
    }

    stopAnimationFrame();
  }

  function ensureAnimationFrame() {
    if (frameRef.current !== null) {
      return;
    }
    frameRef.current = window.requestAnimationFrame(animate);
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia(DESKTOP_POINTER_QUERY);
    const handleMediaChange = () => {
      isInteractiveRef.current = mediaQuery.matches && !disabled;
      if (!isInteractiveRef.current) {
        hoveringRef.current = false;
        stopAnimationFrame();
        targetRef.current = { x: 0, y: 0, scale: 1 };
        currentRef.current = { x: 0, y: 0, scale: 1 };
        applyTransform(currentRef.current);
      }
    };

    handleMediaChange();
    mediaQuery.addEventListener("change", handleMediaChange);

    return () => {
      mediaQuery.removeEventListener("change", handleMediaChange);
      stopAnimationFrame();
      targetRef.current = { x: 0, y: 0, scale: 1 };
      currentRef.current = { x: 0, y: 0, scale: 1 };
      applyTransform(currentRef.current);
    };
  }, [disabled]);

  return (
    <div
      ref={containerRef}
      className={cn("relative h-full w-full overflow-hidden bg-neutral-100", className)}
      onMouseEnter={() => {
        if (!isInteractiveRef.current) {
          return;
        }

        hoveringRef.current = true;
        targetRef.current.scale = zoomScale;
        ensureAnimationFrame();
      }}
      onMouseMove={(event) => {
        if (!isInteractiveRef.current || !containerRef.current) {
          return;
        }

        const rect = containerRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) {
          return;
        }

        const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const normalizedY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

        const maxTranslateX = (rect.width * (zoomScale - 1)) / 2;
        const maxTranslateY = (rect.height * (zoomScale - 1)) / 2;

        const translateX = clamp(normalizedX * maxOffsetPx, -Math.min(maxOffsetPx, maxTranslateX), Math.min(maxOffsetPx, maxTranslateX));
        const translateY = clamp(normalizedY * maxOffsetPx, -Math.min(maxOffsetPx, maxTranslateY), Math.min(maxOffsetPx, maxTranslateY));

        targetRef.current = {
          x: translateX,
          y: translateY,
          scale: zoomScale,
        };

        ensureAnimationFrame();
      }}
      onMouseLeave={() => {
        if (!isInteractiveRef.current) {
          return;
        }

        hoveringRef.current = false;
        targetRef.current = { x: 0, y: 0, scale: 1 };
        ensureAnimationFrame();
      }}
    >
      <div
        ref={transformLayerRef}
        className="absolute inset-0 origin-center will-change-transform"
        style={{
          transform: "translate3d(0, 0, 0) scale(1)",
        }}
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
      </div>
    </div>
  );
}
