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
}

interface IconLabelButtonAsLink extends IconLabelButtonBaseProps {
  href: string;
  onClick?: never;
}

type IconLabelButtonProps = IconLabelButtonAsButton | IconLabelButtonAsLink;

const baseClassName = cn(
  "group inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-black/10 px-3",
  "bg-white/90 text-black shadow-sm transition-all duration-200",
  "hover:bg-white hover:text-black active:bg-neutral-50 active:text-black",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2",
);

function Label({ text }: { text: string }) {
  return (
    <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm text-black opacity-0 transition-all duration-200 ease-out group-hover:max-w-[120px] group-hover:opacity-100 group-focus-visible:max-w-[120px] group-focus-visible:opacity-100">
      {text}
    </span>
  );
}

export function IconLabelButton(props: IconLabelButtonProps) {
  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={cn(baseClassName, props.className)} aria-label={props["aria-label"] ?? props.label}>
        {props.icon}
        <Label text={props.label} />
      </Link>
    );
  }

  const buttonProps = props as IconLabelButtonAsButton;

  return (
    <button
      type={buttonProps.type ?? "button"}
      onClick={buttonProps.onClick}
      className={cn(baseClassName, buttonProps.className)}
      aria-label={buttonProps["aria-label"] ?? buttonProps.label}
    >
      {buttonProps.icon}
      <Label text={buttonProps.label} />
    </button>
  );
}
