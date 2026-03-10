"use client";

import { ChevronDown, Heart, Menu, Search, Shield, ShoppingBag, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { CartSummaryBadge } from "@/components/cart/cart-summary-badge";
import { BrandLockup } from "@/components/header/BrandLockup";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WishlistSummaryBadge } from "@/components/wishlist/wishlist-summary-badge";
import { BRAND } from "@/lib/brand";
import { normalizeCategoryTree } from "@/lib/category-order";
import type { CategoryTreeNode } from "@/lib/types";

interface SiteHeaderProps {
  categories: CategoryTreeNode[];
  accountHref: string;
  accountLabel: string;
  isAdmin: boolean;
}

const iconButtonClass =
  "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-transparent text-black no-underline hover:border-neutral-300 hover:bg-neutral-100 hover:text-black";

export function SiteHeader({ categories, accountHref, accountLabel, isAdmin }: SiteHeaderProps) {
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMobileDropdown, setOpenMobileDropdown] = useState<string | null>(null);
  const [openDesktopDropdown, setOpenDesktopDropdown] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const navCategories = useMemo(() => normalizeCategoryTree(categories), [categories]);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const searchPanelRef = useRef<HTMLDivElement | null>(null);
  const searchToggleRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isSearchOpen) {
      return;
    }
    searchInputRef.current?.focus();
  }, [isSearchOpen]);

  useEffect(() => {
    function handleGlobalClick(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }

      if (desktopNavRef.current && !desktopNavRef.current.contains(target)) {
        setOpenDesktopDropdown(null);
      }

      if (
        isSearchOpen &&
        searchPanelRef.current &&
        !searchPanelRef.current.contains(target) &&
        searchToggleRef.current &&
        !searchToggleRef.current.contains(target)
      ) {
        setIsSearchOpen(false);
      }
    }

    function handleGlobalKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenDesktopDropdown(null);
        setIsSearchOpen(false);
      }
    }

    document.addEventListener("mousedown", handleGlobalClick);
    document.addEventListener("keydown", handleGlobalKeydown);

    return () => {
      document.removeEventListener("mousedown", handleGlobalClick);
      document.removeEventListener("keydown", handleGlobalKeydown);
    };
  }, [isSearchOpen]);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchQuery.trim();

    if (!query) {
      router.push("/products");
      setIsSearchOpen(false);
      return;
    }

    const params = new URLSearchParams({ q: query });
    router.push(`/products?${params.toString()}`);
    setIsSearchOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid h-20 grid-cols-[1fr_auto_1fr] items-center border-b border-neutral-100 sm:h-24 lg:h-28">
          <div className="justify-self-start">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileOpen((current) => !current)}
              className="border border-neutral-200 lg:hidden"
              aria-label={isMobileOpen ? "მენიუს დახურვა" : "მენიუს გახსნა"}
              aria-expanded={isMobileOpen}
            >
              {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
            <div className="hidden h-10 w-10 lg:block" aria-hidden="true" />
          </div>

          <AppLink href="/" className="justify-self-center no-underline hover:text-black" aria-label={`${BRAND.alt} საწყისი`}>
            <BrandLockup
              logoSrc={BRAND.logoSrc}
              logoFallbackSrc={BRAND.logoFallbackSrc}
              brandAlt={BRAND.alt}
              tagline={BRAND.tagline}
              taglineClassName="hidden whitespace-nowrap sm:block"
            />
          </AppLink>

          <div className="flex items-center justify-self-end gap-1.5 sm:gap-2">
            <button
              ref={searchToggleRef}
              type="button"
              onClick={() => setIsSearchOpen((current) => !current)}
              aria-label={isSearchOpen ? "ძიების დახურვა" : "ძიების გახსნა"}
              aria-expanded={isSearchOpen}
              aria-controls="header-search-panel"
              className={iconButtonClass}
            >
              <Search size={20} />
            </button>

            {isAdmin ? (
              <AppLink href="/admin" className={`${iconButtonClass} hidden sm:inline-flex`} aria-label="ადმინ პანელი">
                <Shield size={20} />
              </AppLink>
            ) : null}

            <AppLink href={accountHref} className={iconButtonClass} aria-label={accountLabel}>
              <UserRound size={20} />
            </AppLink>

            <AppLink href="/wishlist" className={`${iconButtonClass} relative`} aria-label="რჩეულები">
              <Heart size={20} />
              <WishlistSummaryBadge />
            </AppLink>

            <AppLink href="/cart" className={`${iconButtonClass} relative`} aria-label="კალათა" data-cart-icon="true">
              <ShoppingBag size={20} />
              <CartSummaryBadge />
            </AppLink>
          </div>
        </div>

        <div
          id="header-search-panel"
          ref={searchPanelRef}
          className={`overflow-hidden border-b border-neutral-100 transition-all duration-300 ${
            isSearchOpen ? "max-h-32 py-4 opacity-100" : "max-h-0 py-0 opacity-0"
          }`}
          aria-hidden={!isSearchOpen}
        >
          <form onSubmit={handleSearchSubmit} className="mx-auto flex w-full max-w-2xl items-center gap-3">
            <Input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="პროდუქტის ძიება"
              aria-label="პროდუქტის ძიება"
            />
            <Button type="submit" variant="primary" className="h-11 shrink-0 px-5">
              ძიება
            </Button>
          </form>
        </div>

        <nav ref={desktopNavRef} className="hidden lg:block" aria-label="მთავარი ნავიგაცია">
          <ul className="flex h-14 items-center justify-center gap-8 text-base leading-7 text-black xl:gap-10">
            <li>
              <AppLink href="/" className="no-underline hover:text-neutral-600">
                საწყისი
              </AppLink>
            </li>
            <li>
              <AppLink href="/products" className="no-underline hover:text-neutral-600">
                პროდუქტები
              </AppLink>
            </li>

            {navCategories.map((category) => {
              const hasChildren = category.children.length > 0;
              const isOpen = openDesktopDropdown === category.slug;
              const panelId = `desktop-category-panel-${category.slug}`;

              if (!hasChildren) {
                return (
                  <li key={category.id} className="relative">
                    <AppLink href={`/category/${category.slug}`} className="inline-flex h-14 items-center no-underline hover:text-neutral-600">
                      {category.name_ka}
                    </AppLink>
                  </li>
                );
              }

              return (
                <li
                  key={category.id}
                  className="relative"
                  onMouseEnter={() => setOpenDesktopDropdown(category.slug)}
                  onMouseLeave={() => setOpenDesktopDropdown((current) => (current === category.slug ? null : current))}
                  onBlur={(event) => {
                    const nextTarget = event.relatedTarget as Node | null;
                    if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
                      setOpenDesktopDropdown((current) => (current === category.slug ? null : current));
                    }
                  }}
                >
                  <button
                    type="button"
                    className="inline-flex h-14 cursor-pointer items-center gap-1.5 text-black transition-colors hover:text-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:ring-offset-2"
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenDesktopDropdown((current) => (current === category.slug ? null : category.slug))}
                    onFocus={() => setOpenDesktopDropdown(category.slug)}
                    onKeyDown={(event) => {
                      if (event.key === " " || event.key === "Enter") {
                        event.preventDefault();
                        setOpenDesktopDropdown((current) => (current === category.slug ? null : category.slug));
                      }
                      if (event.key === "Escape") {
                        event.preventDefault();
                        setOpenDesktopDropdown(null);
                      }
                    }}
                  >
                    {category.name_ka}
                    <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                  </button>

                  <div
                    id={panelId}
                    role="menu"
                    aria-label={category.name_ka}
                    className={`absolute left-1/2 top-full z-40 w-80 -translate-x-1/2 pt-3 transition-all duration-200 ${
                      isOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
                    }`}
                  >
                    <div className="rounded-xl border border-neutral-200 bg-white p-2.5 shadow-sm">
                      <AppLink
                        href={`/category/${category.slug}`}
                        role="menuitem"
                        className="block rounded-lg px-3 py-2.5 text-base font-medium no-underline hover:bg-neutral-50 hover:text-black"
                        onClick={() => setOpenDesktopDropdown(null)}
                      >
                        {category.name_ka}
                      </AppLink>

                      <div className="my-1 border-t border-neutral-100" />

                      {category.children.map((child) => (
                        <AppLink
                          key={child.id}
                          href={`/category/${category.slug}/${child.slug}`}
                          role="menuitem"
                          className="block rounded-lg px-3 py-2.5 text-base no-underline hover:bg-neutral-50 hover:text-black"
                          onClick={() => setOpenDesktopDropdown(null)}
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
                <AppLink href="/" className="block rounded-lg px-3 py-2 text-base no-underline hover:bg-neutral-50" onClick={() => setIsMobileOpen(false)}>
                  საწყისი
                </AppLink>
              </li>
              <li>
                <AppLink href="/products" className="block rounded-lg px-3 py-2 text-base no-underline hover:bg-neutral-50" onClick={() => setIsMobileOpen(false)}>
                  პროდუქტები
                </AppLink>
              </li>

              {navCategories.map((category) => {
                const isOpen = openMobileDropdown === category.slug;
                const hasChildren = category.children.length > 0;

                if (!hasChildren) {
                  return (
                    <li key={category.id}>
                      <AppLink
                        href={`/category/${category.slug}`}
                        className="block rounded-lg px-3 py-2 text-base no-underline hover:bg-neutral-50"
                        onClick={() => {
                          setIsMobileOpen(false);
                          setOpenMobileDropdown(null);
                        }}
                      >
                        {category.name_ka}
                      </AppLink>
                    </li>
                  );
                }

                return (
                  <li key={category.id} className="rounded-lg border border-neutral-200">
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-base text-black transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:ring-offset-2"
                      aria-expanded={isOpen}
                      onClick={() => setOpenMobileDropdown((current) => (current === category.slug ? null : category.slug))}
                    >
                      {category.name_ka}
                      <ChevronDown size={15} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                    </button>

                    <div className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <ul className="overflow-hidden border-t border-neutral-100 px-3 py-2">
                        <li>
                          <AppLink
                            href={`/category/${category.slug}`}
                            className="block rounded-lg px-3 py-2 text-base font-medium no-underline hover:bg-neutral-50"
                            onClick={() => {
                              setIsMobileOpen(false);
                              setOpenMobileDropdown(null);
                            }}
                          >
                            {category.name_ka}
                          </AppLink>
                        </li>
                        {category.children.map((child) => (
                          <li key={child.id}>
                            <AppLink
                              href={`/category/${category.slug}/${child.slug}`}
                              className="block rounded-lg px-6 py-2 text-base no-underline text-neutral-700 hover:bg-neutral-50 hover:text-black"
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
                <AppLink href="/#contact" className="block rounded-lg px-3 py-2 text-base no-underline hover:bg-neutral-50" onClick={() => setIsMobileOpen(false)}>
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
