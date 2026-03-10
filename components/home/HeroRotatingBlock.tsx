"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { AppLink } from "@/components/ui/AppLink";
import { MouseParallax } from "@/components/ui/MouseParallax";
import { SmartImage } from "@/components/ui/smart-image";
import type { HeroProductImage } from "@/lib/data/hero";
import { HERO_CTA_CLASS } from "@/lib/hero-cta";
import { CDN_MEDIA_DEFAULTS, LEGACY_MEDIA_FALLBACKS, resolveMediaUrl } from "@/lib/media-url";

interface HeroRotatingBlockProps {
  images: HeroProductImage[];
  excludedImageUrls?: string[];
  excludedProductIds?: string[];
}

function randomIndex(length: number) {
  if (length <= 0) {
    return 0;
  }

  return Math.floor(Math.random() * length);
}

function nextRandomIndex(current: number, length: number) {
  if (length <= 1) {
    return 0;
  }

  const normalized = ((current % length) + length) % length;
  let next = normalized;

  while (next === normalized) {
    next = randomIndex(length);
  }

  return next;
}

export function HeroRotatingBlock({
  images,
  excludedImageUrls = [],
  excludedProductIds = [],
}: HeroRotatingBlockProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [priorityImageUrl, setPriorityImageUrl] = useState<string | null>(null);
  const excludedImageSet = useMemo(
    () =>
      new Set(
        excludedImageUrls
          .map((url) => resolveMediaUrl(url) ?? url)
          .filter(Boolean),
      ),
    [excludedImageUrls],
  );
  const excludedProductSet = useMemo(() => new Set(excludedProductIds), [excludedProductIds]);

  const normalizedImages = useMemo(
    () =>
      images
        .map((entry) => ({
          ...entry,
          imageUrl: resolveMediaUrl(entry.imageUrl) ?? entry.imageUrl,
        }))
        .filter((entry) => Boolean(entry.imageUrl)),
    [images],
  );

  const filteredImages = useMemo(
    () =>
      normalizedImages.filter(
        (entry) =>
          !failedUrls.includes(entry.imageUrl) &&
          !excludedImageSet.has(entry.imageUrl) &&
          !excludedProductSet.has(entry.productId),
      ),
    [excludedImageSet, excludedProductSet, failedUrls, normalizedImages],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const safeIndex =
    filteredImages.length > 0
      ? ((currentIndex % filteredImages.length) + filteredImages.length) % filteredImages.length
      : 0;
  const currentImage = filteredImages[safeIndex] ?? null;

  const { scrollYProgress } = useScroll({
    target: rootRef,
    offset: ["start end", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ["-2.5%", "2.5%"]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (filteredImages.length === 0) {
        setCurrentIndex(0);
        setPriorityImageUrl(null);
        return;
      }

      const startIndex = randomIndex(filteredImages.length);
      setCurrentIndex(startIndex);
      setPriorityImageUrl(filteredImages[startIndex]?.imageUrl ?? null);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [filteredImages]);

  useEffect(() => {
    if (filteredImages.length <= 1) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setCurrentIndex((index) => nextRandomIndex(index, filteredImages.length));
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [filteredImages.length]);

  useEffect(() => {
    if (filteredImages.length <= 1) {
      return;
    }

    const upcomingIndex = nextRandomIndex(safeIndex, filteredImages.length);
    const upcomingImage = filteredImages[upcomingIndex];
    if (!upcomingImage) {
      return;
    }

    new window.Image().src = upcomingImage.imageUrl;
  }, [filteredImages, safeIndex]);

  function handleNavigateToProducts() {
    router.push("/products");
  }

  function handleImageError(imageUrl: string) {
    setFailedUrls((previous) => (previous.includes(imageUrl) ? previous : [...previous, imageUrl]));
    setCurrentIndex((index) => index + 1);
  }

  return (
    <MouseParallax
      as="article"
      ref={rootRef}
      intensity={12}
      className="group relative min-h-[540px] cursor-pointer overflow-hidden border border-neutral-200"
      role="link"
      tabIndex={0}
      onClick={handleNavigateToProducts}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleNavigateToProducts();
        }
      }}
      aria-label="კოლექციის ნახვა"
    >
      <div data-parallax-layer="background" data-parallax-factor="1" className="absolute -inset-4">
        <motion.div className="absolute inset-0 will-change-transform" style={{ y: reduceMotion ? 0 : parallaxY }}>
          <AnimatePresence initial={false} mode="sync">
            {currentImage ? (
              <motion.div
                key={currentImage.imageUrl}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
              >
                <SmartImage
                  src={currentImage.imageUrl}
                  fallbackSrc={LEGACY_MEDIA_FALLBACKS.heroMain}
                  alt="მთავარი კოლექცია"
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                  priority={currentImage.imageUrl === priorityImageUrl}
                  onError={() => handleImageError(currentImage.imageUrl)}
                />
              </motion.div>
            ) : (
              <motion.div
                key="hero-fallback"
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
              >
                <SmartImage
                  src={CDN_MEDIA_DEFAULTS.heroMain}
                  fallbackSrc={LEGACY_MEDIA_FALLBACKS.heroMain}
                  alt="მთავარი კოლექცია"
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                  priority
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

      </div>

      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-100 transition-opacity duration-700 ease-out group-hover:opacity-0" />

      <div
        data-parallax-layer="content"
        data-parallax-factor="0.5"
        className="absolute bottom-10 left-8 right-8 z-10 space-y-5 text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.28)] sm:left-12 sm:right-12"
      >
        <p className="text-sm text-white/90">ქეი საჩუქრებისა და აქსესუარები კოლექცია</p>
        <h1 className="max-w-2xl font-sans text-4xl leading-tight md:text-5xl lg:text-6xl">
          ელეგანტური საჩუქრები დახვეწილი ცხოვრებისათვის
        </h1>
        <p className="max-w-lg text-base text-white/95">
          მინიმალისტური ფორმა, მაღალი ხარისხის მასალა და თანამედროვე ქართული ხასიათი ერთ სივრცეში.
        </p>
        <AppLink
          href="/products"
          variant="plain"
          className={HERO_CTA_CLASS}
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          კოლექციის ნახვა
        </AppLink>
      </div>
    </MouseParallax>
  );
}
