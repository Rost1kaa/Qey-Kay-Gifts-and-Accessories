import { cn } from "@/lib/utils";

interface ProductBadgesProps {
  isNew: boolean;
  isSale: boolean;
  salePercent: number | null;
  className?: string;
}

const chipClassName =
  "inline-flex items-center border border-black bg-white px-2 py-1 text-[10px] font-semibold uppercase text-black";

export function ProductBadges({ isNew, isSale, salePercent, className }: ProductBadgesProps) {
  if (!isNew && !isSale) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {isNew ? <span className={cn(chipClassName, "badge-pulse")}>ახალი</span> : null}
      {isSale && salePercent ? <span className={chipClassName}>ფასდაკლება -{salePercent}%</span> : null}
    </div>
  );
}
