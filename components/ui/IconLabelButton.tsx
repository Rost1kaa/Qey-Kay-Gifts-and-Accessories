import type { ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface IconLabelButtonBaseProps {
  icon: ReactNode;
  label: string;
  className?: string;
  "aria-label"?: string;
}

interface IconLabelButtonAsButton extends IconLabelButtonBaseProps {
  href?: never;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  disabled?: boolean;
}

interface IconLabelButtonAsLink extends IconLabelButtonBaseProps {
  href: string;
  onClick?: never;
}

type IconLabelButtonProps = IconLabelButtonAsButton | IconLabelButtonAsLink;

const baseClassName = cn(
  "group/button relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full sm:h-12 sm:w-12",
  "border border-black/10 bg-white/90 text-black shadow-sm",
  "transition-all duration-[250ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
  "hover:-translate-y-0.5 hover:border-black/20 hover:bg-white hover:text-black hover:shadow-md hover:ring-1 hover:ring-black/10",
  "active:scale-95 active:bg-neutral-50 active:text-black",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2",
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:border-black/10 disabled:hover:bg-white/90 disabled:hover:shadow-sm disabled:hover:ring-0",
);

function Label({ text }: { text: string }) {
  return (
    <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-black/10 bg-white px-2.5 py-1 text-xs text-black opacity-0 shadow-sm transition-all duration-[250ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/button:translate-y-0 group-hover/button:opacity-100 group-focus-visible/button:translate-y-0 group-focus-visible/button:opacity-100">
      {text}
    </span>
  );
}

export function IconLabelButton(props: IconLabelButtonProps) {
  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={cn(baseClassName, props.className)} aria-label={props["aria-label"] ?? props.label}>
        <span className="flex items-center justify-center text-black transition-transform duration-[250ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/button:scale-110 group-focus-visible/button:scale-110">
          {props.icon}
        </span>
        <Label text={props.label} />
      </Link>
    );
  }

  const buttonProps = props as IconLabelButtonAsButton;

  return (
    <button
      type={buttonProps.type ?? "button"}
      onClick={buttonProps.onClick}
      disabled={buttonProps.disabled}
      className={cn(baseClassName, buttonProps.className)}
      aria-label={buttonProps["aria-label"] ?? buttonProps.label}
    >
      <span className="flex items-center justify-center text-black transition-transform duration-[250ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/button:scale-110 group-focus-visible/button:scale-110">
        {buttonProps.icon}
      </span>
      <Label text={buttonProps.label} />
    </button>
  );
}
