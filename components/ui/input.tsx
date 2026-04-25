import { forwardRef } from "react";

import { cn } from "@/lib/utils";

export type InputTone = "default" | "inverse";

const toneClasses: Record<InputTone, string> = {
  default:
    "border-neutral-200 bg-white text-black placeholder:text-neutral-400 hover:border-neutral-400 focus:border-black focus:ring-black/10",
  inverse:
    "border-neutral-700 bg-neutral-900 text-white placeholder:text-neutral-400 hover:border-neutral-500 focus:border-white focus:ring-white/20",
};

export function inputClassName(tone: InputTone = "default") {
  return cn(
    "h-11 w-full border px-3 text-base outline-none transition-[border-color,box-shadow,background-color,color] duration-300 ease-out",
    "focus:ring-2 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:placeholder:text-neutral-400",
    toneClasses[tone],
  );
}

export const selectClassName = cn(inputClassName("default"), "appearance-none pr-10");
export const textareaClassName = cn(
  "min-h-[120px] w-full border px-3 py-2 text-base outline-none transition-[border-color,box-shadow,background-color,color] duration-300 ease-out focus:ring-2",
  "border-neutral-200 bg-white text-black placeholder:text-neutral-400 hover:border-neutral-400 focus:border-black focus:ring-black/10",
  "disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:placeholder:text-neutral-400",
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  tone?: InputTone;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, tone = "default", ...props },
  ref,
) {
  return <input ref={ref} className={cn(inputClassName(tone), className)} {...props} />;
});
