import { cn } from "@/lib/utils";

interface ProductBadgesProps {
  isNew: boolean;
  isSale: boolean;
  salePercent: number | null;
  soldOut?: boolean;
  className?: string;
}

const chipClassName = "inline-flex items-center border border-black bg-white px-2 py-1 text-[10px] font-semibold text-black";
const soldOutChipClassName = "inline-flex items-center border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-700";

export function ProductBadges({ isNew, isSale, salePercent, soldOut = false, className }: ProductBadgesProps) {
  if (!soldOut && !isNew && !isSale) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {soldOut ? <span className={soldOutChipClassName}>გაყიდულია</span> : null}
      {isNew ? <span className={cn(chipClassName, "badge-pulse")}>ახალი</span> : null}
      {isSale && salePercent ? <span className={chipClassName}>ფასდაკლება -{salePercent}%</span> : null}
    </div>
  );
}
