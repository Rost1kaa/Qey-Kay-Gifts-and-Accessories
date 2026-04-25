"use client";

import { resolveMediaUrl } from "@/lib/media-url";

export function animateImageToCart(imageUrl: string, sourceEl?: HTMLElement | null) {
  const resolvedImageUrl = resolveMediaUrl(imageUrl);

  if (typeof window === "undefined" || typeof document === "undefined" || !resolvedImageUrl) {
    return;
  }

  const cartTarget = document.querySelector<HTMLElement>("[data-cart-icon='true']");
  if (!cartTarget) {
    return;
  }

  const targetRect = cartTarget.getBoundingClientRect();
  const sourceRect = sourceEl?.getBoundingClientRect() ?? {
    left: window.innerWidth / 2 - 24,
    top: window.innerHeight / 2 - 24,
    width: 48,
    height: 48,
  };

  const ghost = document.createElement("div");
  ghost.style.position = "fixed";
  ghost.style.left = `${sourceRect.left}px`;
  ghost.style.top = `${sourceRect.top}px`;
  ghost.style.width = `${Math.max(40, Math.min(72, sourceRect.width || 56))}px`;
  ghost.style.height = `${Math.max(40, Math.min(72, sourceRect.height || 56))}px`;
  ghost.style.borderRadius = "9999px";
  ghost.style.backgroundImage = `url("${resolvedImageUrl}")`;
  ghost.style.backgroundSize = "cover";
  ghost.style.backgroundPosition = "center";
  ghost.style.boxShadow = "0 12px 28px rgba(17,17,17,0.2)";
  ghost.style.zIndex = "120";
  ghost.style.pointerEvents = "none";
  ghost.style.willChange = "transform, opacity";
  ghost.style.transform = "translate3d(0,0,0) scale(1)";
  ghost.style.transition = "transform 700ms cubic-bezier(0.16,1,0.3,1), opacity 700ms cubic-bezier(0.16,1,0.3,1)";

  document.body.appendChild(ghost);

  const deltaX = targetRect.left + targetRect.width / 2 - (sourceRect.left + sourceRect.width / 2);
  const deltaY = targetRect.top + targetRect.height / 2 - (sourceRect.top + sourceRect.height / 2);

  requestAnimationFrame(() => {
    ghost.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.25)`;
    ghost.style.opacity = "0.35";
  });

  window.setTimeout(() => {
    if (ghost.parentNode) {
      ghost.parentNode.removeChild(ghost);
    }
  }, 750);
}
