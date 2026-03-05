import { AppLink } from "@/components/ui/AppLink";
import { cn } from "@/lib/utils";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  const normalizedItems: BreadcrumbItem[] = [
    { label: "საწყისი", href: "/" },
    ...items.filter((item) => item.label !== "საწყისი"),
  ];

  return (
    <nav aria-label="ბრედქრამბი" className={cn("text-xs uppercase tracking-[0.12em] text-neutral-600", className)}>
      <ol className="flex flex-wrap items-center gap-2">
        {normalizedItems.map((item, index) => {
          const isLast = index === normalizedItems.length - 1;

          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
              {isLast || !item.href ? (
                <span className="text-neutral-700">{item.label}</span>
              ) : (
                <AppLink href={item.href} className="text-neutral-600 hover:text-black hover:underline">
                  {item.label}
                </AppLink>
              )}
              {!isLast ? <span className="text-neutral-400">/</span> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
