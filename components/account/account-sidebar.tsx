"use client";

import { LayoutDashboard, LogOut, Lock, MessageSquareText, Package, UserCircle2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { AppLink } from "@/components/ui/AppLink";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

interface AccountSidebarProps {
  userLabel: string;
  userInitials: string;
}

const items = [
  { href: "/account", label: "მიმოხილვა", icon: LayoutDashboard },
  { href: "/account/profile", label: "პროფილი", icon: UserCircle2 },
  { href: "/account/security", label: "უსაფრთხოება", icon: Lock },
  { href: "/account/orders", label: "შეკვეთები", icon: Package },
  { href: "/account/reviews", label: "შეფასებები", icon: MessageSquareText },
];

export function AccountSidebar({ userLabel, userInitials }: AccountSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <aside className="space-y-5">
      <section className="hidden border border-neutral-200 bg-white p-5 md:block">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-black bg-black text-sm font-semibold uppercase text-white">
            {userInitials}
          </span>
          <div>
            <p className="text-sm text-neutral-600">ანგარიში</p>
            <p className="text-sm font-semibold text-black">{userLabel}</p>
          </div>
        </div>
      </section>

      <nav className="hidden space-y-1 border border-neutral-200 bg-white p-3 md:block">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <AppLink
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded px-3 py-2 text-sm no-underline",
                active ? "bg-black text-white hover:text-white" : "text-black hover:bg-neutral-100 hover:text-black",
              )}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </AppLink>
          );
        })}

        <Button type="button" variant="ghost" onClick={() => void handleLogout()} className="mt-2 w-full justify-start">
          <LogOut size={16} />
          გასვლა
        </Button>
      </nav>

      <nav className="grid grid-cols-3 gap-2 md:hidden" aria-label="ანგარიშის მენიუ">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <AppLink
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 border px-2 py-2 text-xs",
                active
                  ? "border-black bg-black text-white hover:text-white"
                  : "border-neutral-200 bg-white text-black hover:bg-neutral-100 hover:text-black",
              )}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </AppLink>
          );
        })}
      </nav>
    </aside>
  );
}
