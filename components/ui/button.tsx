import { forwardRef } from "react";

import { hoverInversionClasses, toneClasses } from "@/lib/tone";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "outline-light" | "outline-dark" | "ghost";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

interface ButtonClassOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-base",
  lg: "h-12 px-6 text-base",
  icon: "h-10 w-10 p-0",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-black text-white hover:bg-neutral-900 hover:text-white active:bg-neutral-900 active:text-white disabled:border-transparent disabled:bg-neutral-300 disabled:text-white",
  "outline-light": cn("bg-white", toneClasses("light"), hoverInversionClasses("light"), "disabled:border-neutral-200 disabled:bg-white disabled:text-neutral-400"),
  "outline-dark": cn("bg-transparent", toneClasses("dark"), hoverInversionClasses("dark"), "disabled:border-white/40 disabled:bg-transparent disabled:text-white/60"),
  ghost:
    "border-transparent bg-transparent text-black hover:bg-neutral-100 hover:text-black active:bg-neutral-100 active:text-black disabled:bg-transparent disabled:text-neutral-400",
};

export function buttonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: ButtonClassOptions = {}) {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 border text-base font-semibold transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-black/25",
    "disabled:cursor-not-allowed disabled:pointer-events-none",
    sizeClasses[size],
    variantClasses[variant],
    fullWidth && "w-full",
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", fullWidth = false, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonClassName({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
});
