"use client";

import { useEffect, useRef } from "react";

import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/utils";

interface ModalMagnifierProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  onError?: () => void;
  zoomScale?: number;
}

interface HoverState {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

const DESKTOP_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ModalMagnifier({
  src,
  alt,
  className,
  priority = false,
  onError,
  zoomScale = 2.2,
}: ModalMagnifierProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const zoomLayerRef = useRef<HTMLDivElement | null>(null);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const interactiveRef = useRef(false);
  const hoveringRef = useRef(false);
  const targetRef = useRef<HoverState>({ x: 0.5, y: 0.5, scale: 1, opacity: 0 });
  const currentRef = useRef<HoverState>({ x: 0.5, y: 0.5, scale: 1, opacity: 0 });

  function stopFrame() {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }

  function applyStyles(state: HoverState) {
    if (zoomLayerRef.current) {
      zoomLayerRef.current.style.transformOrigin = `${(state.x * 100).toFixed(2)}% ${(state.y * 100).toFixed(2)}%`;
      zoomLayerRef.current.style.transform = `translate3d(0,0,0) scale(${state.scale.toFixed(4)})`;
      zoomLayerRef.current.style.opacity = state.opacity.toFixed(3);
    }

    if (lensRef.current && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const lensX = state.x * rect.width;
      const lensY = state.y * rect.height;
      lensRef.current.style.opacity = state.opacity.toFixed(3);
      lensRef.current.style.transform = `translate3d(${(lensX - 42).toFixed(2)}px, ${(lensY - 42).toFixed(2)}px, 0)`;
    }
  }

  function animate() {
    const followLerp = 0.16;
    const returnLerp = 0.06;
    const lerp = hoveringRef.current ? followLerp : returnLerp;

    const next: HoverState = {
      x: currentRef.current.x + (targetRef.current.x - currentRef.current.x) * lerp,
      y: currentRef.current.y + (targetRef.current.y - currentRef.current.y) * lerp,
      scale: currentRef.current.scale + (targetRef.current.scale - currentRef.current.scale) * lerp,
      opacity: currentRef.current.opacity + (targetRef.current.opacity - currentRef.current.opacity) * lerp,
    };

    currentRef.current = next;
    applyStyles(next);

    const delta =
      Math.abs(next.x - targetRef.current.x) +
      Math.abs(next.y - targetRef.current.y) +
      Math.abs(next.scale - targetRef.current.scale) +
      Math.abs(next.opacity - targetRef.current.opacity);

    if (hoveringRef.current || delta > 0.002) {
      frameRef.current = window.requestAnimationFrame(animate);
      return;
    }

    stopFrame();
  }

  function ensureFrame() {
    if (frameRef.current !== null) {
      return;
    }
    frameRef.current = window.requestAnimationFrame(animate);
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      interactiveRef.current = mediaQuery.matches;
      if (!interactiveRef.current) {
        hoveringRef.current = false;
        targetRef.current = { x: 0.5, y: 0.5, scale: 1, opacity: 0 };
        currentRef.current = { x: 0.5, y: 0.5, scale: 1, opacity: 0 };
        applyStyles(currentRef.current);
        stopFrame();
      }
    };

    onChange();
    mediaQuery.addEventListener("change", onChange);

    return () => {
      mediaQuery.removeEventListener("change", onChange);
      stopFrame();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={cn("relative h-full w-full cursor-zoom-in overflow-hidden bg-neutral-100", className)}
      onMouseEnter={() => {
        if (!interactiveRef.current) {
          return;
        }
        hoveringRef.current = true;
        targetRef.current.scale = zoomScale;
        targetRef.current.opacity = 1;
        ensureFrame();
      }}
      onMouseMove={(event) => {
        if (!interactiveRef.current || !rootRef.current) {
          return;
        }

        const rect = rootRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) {
          return;
        }

        const x = clamp((event.clientX - rect.left) / rect.width, 0.08, 0.92);
        const y = clamp((event.clientY - rect.top) / rect.height, 0.08, 0.92);

        targetRef.current.x = x;
        targetRef.current.y = y;
        targetRef.current.scale = zoomScale;
        targetRef.current.opacity = 1;
        ensureFrame();
      }}
      onMouseLeave={() => {
        if (!interactiveRef.current) {
          return;
        }
        hoveringRef.current = false;
        targetRef.current = {
          x: 0.5,
          y: 0.5,
          scale: 1,
          opacity: 0,
        };
        ensureFrame();
      }}
    >
      <SmartImage
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 1024px) 100vw, 72vw"
        optimizeWidth={2200}
        optimizeHeight={2200}
        className="object-contain"
        onError={onError}
      />

      <div ref={zoomLayerRef} className="pointer-events-none absolute inset-0 opacity-0 will-change-transform">
        <SmartImage
          src={src}
          alt={alt}
          fill
          priority={false}
          sizes="(max-width: 1024px) 100vw, 72vw"
          optimizeWidth={2600}
          optimizeHeight={2600}
          className="object-contain"
          onError={onError}
        />
      </div>

      <div
        ref={lensRef}
        className="pointer-events-none absolute h-[84px] w-[84px] rounded-full border border-black/20 bg-white/10 opacity-0 shadow-[0_6px_18px_rgba(0,0,0,0.12)] backdrop-blur-[1px] will-change-transform"
      />
    </div>
  );
}
