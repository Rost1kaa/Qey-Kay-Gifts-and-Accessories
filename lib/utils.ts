import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { slugifyKa } from "@/lib/slugifyKa";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatGel(value: number) {
  const amount = Number.isFinite(value) ? value : 0;
  const sign = amount < 0 ? "-" : "";
  const absolute = Math.abs(amount);
  const [wholePart, decimalPart] = absolute.toFixed(2).split(".");
  const groupedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${sign}${groupedWhole}.${decimalPart} ₾`;
}

export function toSlug(input: string) {
  return slugifyKa(input);
}

export function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
