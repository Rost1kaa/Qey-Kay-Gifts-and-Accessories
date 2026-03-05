"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { MouseParallax } from "@/components/ui/MouseParallax";
import type { HeroProductImage } from "@/lib/data/hero";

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
  const excludedImageSet = useMemo(() => new Set(excludedImageUrls), [excludedImageUrls]);
  const excludedProductSet = useMemo(() => new Set(excludedProductIds), [excludedProductIds]);
  const filteredImages = useMemo(
    () =>
      images.filter(
        (entry) =>
          !failedUrls.includes(entry.imageUrl) &&
          !excludedImageSet.has(entry.imageUrl) &&
          !excludedProductSet.has(entry.productId),
      ),
    [excludedImageSet, excludedProductSet, failedUrls, images],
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
      className="relative min-h-[540px] cursor-pointer overflow-hidden border border-neutral-200"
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
                <Image
                  src={currentImage.imageUrl}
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
                <Image
                  src="/images/products/linen-gold.svg"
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

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
      </div>

      <div
        data-parallax-layer="content"
        data-parallax-factor="0.5"
        className="absolute bottom-10 left-8 right-8 z-10 space-y-5 text-white sm:left-12 sm:right-12"
      >
        <p className="text-[11px] uppercase text-white/75">ქართული ბუტიკური კოლექცია</p>
        <h1 className="max-w-2xl font-serif text-4xl leading-tight md:text-5xl lg:text-6xl">
          ელეგანტური საჩუქრები დახვეწილი ცხოვრებისათვის
        </h1>
        <p className="max-w-lg text-base text-neutral-200">
          მინიმალისტური ფორმა, მაღალი ხარისხის მასალა და თანამედროვე ქართული ხასიათი ერთ სივრცეში.
        </p>
        <Button
          type="button"
          variant="outline-dark"
          className="premium-fill !border-white !bg-transparent !text-white uppercase hover:!bg-transparent hover:!text-white"
          onClick={(event) => {
            event.stopPropagation();
            handleNavigateToProducts();
          }}
        >
          კოლექციის ნახვა
        </Button>
      </div>
    </MouseParallax>
  );
}
