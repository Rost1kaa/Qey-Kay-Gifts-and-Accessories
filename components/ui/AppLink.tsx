import Link, { type LinkProps } from "next/link";

import type { Tone } from "@/lib/tone";
import { cn } from "@/lib/utils";

export type AppLinkVariant = "plain" | "pill" | "outline";

export interface AppLinkProps extends LinkProps, Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  variant?: AppLinkVariant;
  tone?: Tone;
}

const interactiveBase =
  "cursor-pointer transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2 aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const variantClasses: Record<AppLinkVariant, Record<Tone, string>> = {
  plain: {
    light: "text-black hover:text-neutral-700 hover:underline active:text-black",
    dark: "text-white hover:text-white hover:underline active:text-white",
  },
  pill: {
    light:
      "inline-flex h-10 items-center justify-center rounded border border-black bg-white px-4 font-semibold text-black hover:bg-black hover:text-white active:bg-black active:text-white",
    dark:
      "inline-flex h-10 items-center justify-center rounded border border-white bg-transparent px-4 font-semibold text-white hover:bg-white hover:text-black active:bg-white active:text-black",
  },
  outline: {
    light:
      "inline-flex h-10 items-center justify-center rounded border border-black bg-transparent px-4 font-semibold text-black hover:bg-black hover:text-white active:bg-black active:text-white",
    dark:
      "inline-flex h-10 items-center justify-center rounded border border-white bg-transparent px-4 font-semibold text-white hover:bg-white hover:text-black active:bg-white active:text-black",
  },
};

export function AppLink({ className, variant = "plain", tone = "light", ...props }: AppLinkProps) {
  return <Link className={cn(interactiveBase, variantClasses[variant][tone], className)} {...props} />;
}
