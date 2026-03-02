"use client";

import { ChevronDown, Heart, Menu, Search, Shield, ShoppingBag, UserRound, X } from "lucide-react";
import { useMemo, useState } from "react";

import { CartSummaryBadge } from "@/components/cart/cart-summary-badge";
import { Button } from "@/components/ui/button";
import { AppLink } from "@/components/ui/AppLink";
import { HANDMADE_CATEGORY_SLUG, sortSubcategories, sortTopLevelCategories } from "@/lib/category-order";
import type { CategoryTreeNode } from "@/lib/types";

interface SiteHeaderProps {
  categories: CategoryTreeNode[];
  accountHref: string;
  accountLabel: string;
  isAdmin: boolean;
}

const iconButtonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-transparent text-black no-underline hover:border-neutral-300 hover:bg-neutral-100 hover:text-black";

export function SiteHeader({ categories, accountHref, accountLabel, isAdmin }: SiteHeaderProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMobileDropdown, setOpenMobileDropdown] = useState<string | null>(null);

  const dropdownCategories = useMemo(() => {
    return sortTopLevelCategories(categories).map((category) => ({
      ...category,
      children:
        category.slug === HANDMADE_CATEGORY_SLUG ? [] : sortSubcategories(category.slug, category.children),
    }));
  }, [categories]);

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="relative flex h-20 items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileOpen((current) => !current)}
            className="border border-neutral-200 lg:hidden"
            aria-label={isMobileOpen ? "მენიუს დახურვა" : "მენიუს გახსნა"}
            aria-expanded={isMobileOpen}
          >
            {isMobileOpen ? <X size={18} /> : <Menu size={18} />}
          </Button>

          <div className="hidden h-10 w-10 lg:block" aria-hidden="true" />

          <AppLink
            href="/"
            className="absolute left-1/2 -translate-x-1/2 text-2xl font-semibold tracking-[0.28em] text-black no-underline hover:text-black sm:text-[2rem]"
            aria-label="QEY მთავარი"
          >
            QEY
          </AppLink>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <AppLink href="/products" className={iconButtonClass} aria-label="ძიება">
              <Search size={18} />
            </AppLink>

            {isAdmin ? (
              <AppLink href="/admin" className={iconButtonClass} aria-label="ადმინ პანელი">
                <Shield size={18} />
              </AppLink>
            ) : null}

            <AppLink href={accountHref} className={iconButtonClass} aria-label={accountLabel}>
              <UserRound size={18} />
            </AppLink>

            <AppLink href="/wishlist" className={iconButtonClass} aria-label="რჩეულები">
              <Heart size={18} />
            </AppLink>

            <AppLink href="/cart" className={`${iconButtonClass} relative`} aria-label="კალათა">
              <ShoppingBag size={18} />
              <CartSummaryBadge />
            </AppLink>
          </div>
        </div>

        <nav className="hidden border-t border-neutral-100 lg:block" aria-label="მთავარი ნავიგაცია">
          <ul className="flex h-14 items-center justify-center gap-8 text-sm text-black xl:gap-10">
            <li>
              <AppLink href="/" className="no-underline hover:text-neutral-600">
                მთავარი
              </AppLink>
            </li>
            <li>
              <AppLink href="/products" className="no-underline hover:text-neutral-600">
                პროდუქტები
              </AppLink>
            </li>

            {dropdownCategories.map((category) => {
              const hasChildren = category.children.length > 0;

              if (!hasChildren) {
                return (
                  <li key={category.id} className="relative h-full">
                    <AppLink href={`/category/${category.slug}`} className="flex h-full items-center no-underline hover:text-neutral-600">
                      {category.name_ka}
                    </AppLink>
                  </li>
                );
              }

              return (
                <li key={category.id} className="group relative h-full">
                  <AppLink href={`/category/${category.slug}`} className="flex h-full items-center gap-1 no-underline hover:text-neutral-600">
                    {category.name_ka}
                    <ChevronDown size={14} />
                  </AppLink>

                  <div className="pointer-events-none absolute left-1/2 top-full z-40 w-72 -translate-x-1/2 translate-y-2 pt-3 opacity-0 transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="border border-neutral-200 bg-white p-2 shadow-[0_16px_36px_rgba(17,17,17,0.08)]">
                      {category.children.map((child) => (
                        <AppLink
                          key={child.id}
                          href={`/category/${category.slug}/${child.slug}`}
                          className="block px-3 py-2 text-sm no-underline hover:bg-neutral-100 hover:text-black"
                        >
                          {child.name_ka}
                        </AppLink>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}

            <li>
              <AppLink href="/#contact" className="no-underline hover:text-neutral-600">
                კონტაქტი
              </AppLink>
            </li>
          </ul>
        </nav>

        <div
          className={`overflow-hidden border-t border-neutral-100 transition-all duration-300 lg:hidden ${
            isMobileOpen ? "max-h-[38rem] opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <nav className="px-1 pb-5 pt-4" aria-label="მობილური ნავიგაცია">
            <ul className="space-y-1">
              <li>
                <AppLink href="/" className="block px-3 py-2 text-sm no-underline" onClick={() => setIsMobileOpen(false)}>
                  მთავარი
                </AppLink>
              </li>
              <li>
                <AppLink href="/products" className="block px-3 py-2 text-sm no-underline" onClick={() => setIsMobileOpen(false)}>
                  პროდუქტები
                </AppLink>
              </li>

              {dropdownCategories.map((category) => {
                const isOpen = openMobileDropdown === category.slug;
                const hasChildren = category.children.length > 0;

                if (!hasChildren) {
                  return (
                    <li key={category.id}>
                      <AppLink
                        href={`/category/${category.slug}`}
                        className="block px-3 py-2 text-sm no-underline"
                        onClick={() => setIsMobileOpen(false)}
                      >
                        {category.name_ka}
                      </AppLink>
                    </li>
                  );
                }

                return (
                  <li key={category.id}>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setOpenMobileDropdown((current) => (current === category.slug ? null : category.slug))}
                      className="flex h-auto w-full items-center justify-between border-transparent px-3 py-2 text-left text-sm font-normal"
                      aria-expanded={isOpen}
                    >
                      {category.name_ka}
                      <ChevronDown size={14} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </Button>

                    <div className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <ul className="overflow-hidden border-l border-neutral-200 pl-4">
                        {category.children.map((child) => (
                          <li key={child.id}>
                            <AppLink
                              href={`/category/${category.slug}/${child.slug}`}
                              className="block px-3 py-2 text-sm no-underline text-neutral-600"
                              onClick={() => {
                                setIsMobileOpen(false);
                                setOpenMobileDropdown(null);
                              }}
                            >
                              {child.name_ka}
                            </AppLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}

              <li>
                <AppLink href="/#contact" className="block px-3 py-2 text-sm no-underline" onClick={() => setIsMobileOpen(false)}>
                  კონტაქტი
                </AppLink>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
