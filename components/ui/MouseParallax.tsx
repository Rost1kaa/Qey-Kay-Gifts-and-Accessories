"use client";

import { forwardRef, useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

type MouseParallaxTag = "div" | "article" | "section";

interface MouseParallaxProps extends React.HTMLAttributes<HTMLElement> {
  as?: MouseParallaxTag;
  intensity?: number;
  depthOnHover?: boolean;
}

interface Point {
  x: number;
  y: number;
}

const DESKTOP_POINTER_QUERY = "(min-width: 768px) and (hover: hover) and (pointer: fine)";

export const MouseParallax = forwardRef<HTMLElement, MouseParallaxProps>(function MouseParallax(
  {
    as = "div",
    intensity = 12,
    depthOnHover = true,
    className,
    children,
    onMouseEnter,
    onMouseLeave,
    onMouseMove,
    ...props
  },
  forwardedRef,
) {
  const containerRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef<Point>({ x: 0, y: 0 });
  const currentRef = useRef<Point>({ x: 0, y: 0 });
  const isPointerInsideRef = useRef(false);
  const isEnabledRef = useRef(false);

  function getLayers() {
    if (!containerRef.current) {
      return [] as HTMLElement[];
    }

    return Array.from(containerRef.current.querySelectorAll<HTMLElement>("[data-parallax-layer]"));
  }

  function applyTransforms(x: number, y: number) {
    const layers = getLayers();

    layers.forEach((layer) => {
      const factorAttr = layer.dataset.parallaxFactor;
      const factor =
        factorAttr && Number.isFinite(Number(factorAttr))
          ? Number(factorAttr)
          : layer.dataset.parallaxLayer === "content"
            ? 0.5
            : 1;

      layer.style.transform = `translate3d(${(x * factor).toFixed(2)}px, ${(y * factor).toFixed(2)}px, 0)`;
      layer.style.willChange = "transform";
    });
  }

  function stopAnimationLoop() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function animate() {
    const easing = 0.14;
    const nextX = currentRef.current.x + (targetRef.current.x - currentRef.current.x) * easing;
    const nextY = currentRef.current.y + (targetRef.current.y - currentRef.current.y) * easing;

    currentRef.current = { x: nextX, y: nextY };
    applyTransforms(nextX, nextY);

    const stillMoving = Math.abs(targetRef.current.x - nextX) > 0.08 || Math.abs(targetRef.current.y - nextY) > 0.08;
    if (stillMoving || isPointerInsideRef.current) {
      rafRef.current = window.requestAnimationFrame(animate);
      return;
    }

    stopAnimationLoop();
  }

  function ensureAnimationLoop() {
    if (rafRef.current !== null) {
      return;
    }

    rafRef.current = window.requestAnimationFrame(animate);
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia(DESKTOP_POINTER_QUERY);
    const resetInEffect = () => {
      targetRef.current = { x: 0, y: 0 };
      currentRef.current = { x: 0, y: 0 };

      const layers = containerRef.current
        ? Array.from(containerRef.current.querySelectorAll<HTMLElement>("[data-parallax-layer]"))
        : [];

      layers.forEach((layer) => {
        const factorAttr = layer.dataset.parallaxFactor;
        const factor =
          factorAttr && Number.isFinite(Number(factorAttr))
            ? Number(factorAttr)
            : layer.dataset.parallaxLayer === "content"
              ? 0.5
              : 1;

        layer.style.transform = `translate3d(${(0 * factor).toFixed(2)}px, ${(0 * factor).toFixed(2)}px, 0)`;
      });
    };

    const handleMediaChange = () => {
      isEnabledRef.current = mediaQuery.matches;
      if (!isEnabledRef.current) {
        isPointerInsideRef.current = false;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        resetInEffect();
      }
    };

    handleMediaChange();
    mediaQuery.addEventListener("change", handleMediaChange);

    return () => {
      mediaQuery.removeEventListener("change", handleMediaChange);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      resetInEffect();
    };
  }, []);

  const Tag = as;

  return (
    <Tag
      ref={(element) => {
        containerRef.current = element as HTMLElement | null;
        if (!forwardedRef) {
          return;
        }

        if (typeof forwardedRef === "function") {
          forwardedRef(element as HTMLElement | null);
          return;
        }

        forwardedRef.current = element as HTMLElement | null;
      }}
      className={cn(
        "relative overflow-hidden",
        depthOnHover && "transition-[transform,box-shadow] duration-300 ease-out md:hover:scale-[1.01] md:hover:shadow-sm",
        className,
      )}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);

        if (!isEnabledRef.current) {
          return;
        }

        isPointerInsideRef.current = true;
        ensureAnimationLoop();
      }}
      onMouseLeave={(event) => {
        onMouseLeave?.(event);

        if (!isEnabledRef.current) {
          return;
        }

        isPointerInsideRef.current = false;
        targetRef.current = { x: 0, y: 0 };
        ensureAnimationLoop();
      }}
      onMouseMove={(event) => {
        onMouseMove?.(event);

        if (!isEnabledRef.current || !containerRef.current) {
          return;
        }

        const rect = containerRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) {
          return;
        }

        const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const normalizedY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

        targetRef.current = {
          x: normalizedX * intensity,
          y: normalizedY * intensity,
        };

        ensureAnimationLoop();
      }}
      {...props}
    >
      {children}
    </Tag>
  );
});
