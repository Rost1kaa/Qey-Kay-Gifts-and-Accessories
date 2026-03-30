import { AppLink } from "@/components/ui/AppLink";
import { cn } from "@/lib/utils";

interface AdminNavProps {
  currentPath: string;
}

const links = [
  { href: "/admin", label: "მიმოხილვა" },
  { href: "/admin/products", label: "პროდუქტები" },
  { href: "/admin/categories", label: "კატეგორიები" },
  { href: "/admin/orders", label: "შეკვეთები" },
  { href: "/admin/reviews", label: "შეფასებები" },
  { href: "/admin/pages", label: "გვერდები" },
  { href: "/admin/analytics", label: "ანალიტიკა" },
  { href: "/admin/monitoring", label: "მონიტორინგი" },
];

export function AdminNav({ currentPath }: AdminNavProps) {
  return (
    <nav className="flex flex-wrap gap-2">
      {links.map((link) => {
        const active = currentPath === link.href;
        return (
          <AppLink
            key={link.href}
            href={link.href}
            className={cn(
              "rounded border px-3 py-2 text-sm",
              active
                ? "border-black bg-black text-white hover:text-white"
                : "border-neutral-200 bg-white text-black hover:bg-neutral-100 hover:text-black",
            )}
          >
            {link.label}
          </AppLink>
        );
      })}
    </nav>
  );
}
