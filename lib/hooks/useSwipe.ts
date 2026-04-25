"use client";

import { useRef } from "react";

interface UseSwipeOptions {
  enabled?: boolean;
  threshold?: number;
  intentRatio?: number;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

interface SwipeHandlers {
  onTouchStart: (event: React.TouchEvent<HTMLElement>) => void;
  onTouchMove: (event: React.TouchEvent<HTMLElement>) => void;
  onTouchEnd: () => void;
  onTouchCancel: () => void;
}

export function useSwipe({
  enabled = true,
  threshold = 40,
  intentRatio = 1.2,
  onSwipeLeft,
  onSwipeRight,
}: UseSwipeOptions): SwipeHandlers {
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const deltaXRef = useRef(0);
  const deltaYRef = useRef(0);

  function reset() {
    startXRef.current = null;
    startYRef.current = null;
    deltaXRef.current = 0;
    deltaYRef.current = 0;
  }

  return {
    onTouchStart(event) {
      if (!enabled || event.touches.length !== 1) {
        reset();
        return;
      }

      const touch = event.touches[0];
      startXRef.current = touch.clientX;
      startYRef.current = touch.clientY;
      deltaXRef.current = 0;
      deltaYRef.current = 0;
    },
    onTouchMove(event) {
      if (!enabled || startXRef.current === null || startYRef.current === null || event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];
      deltaXRef.current = touch.clientX - startXRef.current;
      deltaYRef.current = touch.clientY - startYRef.current;
    },
    onTouchEnd() {
      if (!enabled || startXRef.current === null || startYRef.current === null) {
        reset();
        return;
      }

      const dx = deltaXRef.current;
      const dy = deltaYRef.current;
      const horizontalIntent = Math.abs(dx) > Math.abs(dy) * intentRatio;

      if (horizontalIntent && Math.abs(dx) >= threshold) {
        if (dx < 0) {
          onSwipeLeft?.();
        } else {
          onSwipeRight?.();
        }
      }

      reset();
    },
    onTouchCancel() {
      reset();
    },
  };
}
