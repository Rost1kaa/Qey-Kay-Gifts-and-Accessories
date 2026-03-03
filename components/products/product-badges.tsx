import { cn } from "@/lib/utils";

interface ProductBadgesProps {
  featured: boolean;
  isNew: boolean;
  isSale: boolean;
  salePercent: number | null;
  className?: string;
}

const chipClassName =
  "inline-flex items-center border border-black bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-black";

export function ProductBadges({ featured, isNew, isSale, salePercent, className }: ProductBadgesProps) {
  if (!featured && !isNew && !isSale) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {isNew ? <span className={chipClassName}>ახალი</span> : null}
      {isSale && salePercent ? <span className={chipClassName}>ფასდაკლება -{salePercent}%</span> : null}
      {featured ? <span className={chipClassName}>ჰიტი</span> : null}
    </div>
  );
}
