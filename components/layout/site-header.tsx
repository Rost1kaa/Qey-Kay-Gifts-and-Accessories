"use client";

import { ChevronDown, Heart, Menu, Search, Shield, ShoppingBag, UserRound, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CartSummaryBadge } from "@/components/cart/cart-summary-badge";
import { BrandLockup } from "@/components/header/BrandLockup";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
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
  "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-transparent text-black no-underline transition-colors hover:border-neutral-300 hover:bg-neutral-100 hover:text-black";

const mobileNavItemClass =
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg px-4 text-base font-semibold text-black transition-colors hover:bg-neutral-50 hover:text-black hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:ring-offset-2";

const mobileSubItemClass =
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg px-4 text-sm text-black transition-colors hover:bg-neutral-50 hover:text-black hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:ring-offset-2";

export function SiteHeader({ categories, accountHref, accountLabel, isAdmin }: SiteHeaderProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMobileDropdown, setOpenMobileDropdown] = useState<string | null>(null);
  const [openDesktopDropdown, setOpenDesktopDropdown] = useState<string | null>(null);

  const navCategories = useMemo(() => normalizeCategoryTree(categories), [categories]);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const mobileDialogRef = useRef<HTMLDivElement | null>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement | null>(null);

  const closeMobileMenu = useCallback(() => {
    setIsMobileOpen(false);
    setOpenMobileDropdown(null);
  }, []);

  useEffect(() => {
    function handleGlobalClick(event: MouseEvent) {
      if (!desktopNavRef.current) {
        return;
      }

      const target = event.target as Node | null;
      if (!target || desktopNavRef.current.contains(target)) {
        return;
      }

      setOpenDesktopDropdown(null);
    }

    function handleGlobalKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenDesktopDropdown(null);
      }
    }

    document.addEventListener("mousedown", handleGlobalClick);
    document.addEventListener("keydown", handleGlobalKeydown);

    return () => {
      document.removeEventListener("mousedown", handleGlobalClick);
      document.removeEventListener("keydown", handleGlobalKeydown);
    };
  }, []);

  useEffect(() => {
    if (!isMobileOpen) {
      return;
    }

    const previousActiveElement = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileCloseButtonRef.current?.focus();

    function handleMobileKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialog = mobileDialogRef.current;
      if (!dialog) {
        return;
      }

      const focusableElements = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );

      if (focusableElements.length === 0) {
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleMobileKeydown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleMobileKeydown);
      previousActiveElement?.focus();
    };
  }, [closeMobileMenu, isMobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid h-[92px] grid-cols-3 items-center border-b border-neutral-100 sm:h-24 lg:h-28 lg:grid-cols-[1fr_auto_1fr]">
          <div className="justify-self-start">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileOpen(true)}
              className="border border-neutral-200 lg:hidden"
              aria-label="მენიუს გახსნა"
              aria-expanded={isMobileOpen}
              aria-controls="mobile-menu-sheet"
            >
              <Menu size={20} />
            </Button>
            <div className="hidden h-10 w-10 lg:block" aria-hidden="true" />
          </div>

          <AppLink href="/" className="justify-self-center no-underline hover:text-black" aria-label={`${BRAND.alt} მთავარი`}>
            <BrandLockup
              logoSrc={BRAND.logoSrc}
              brandAlt={BRAND.alt}
              tagline={BRAND.tagline}
              logoClassName="h-7 w-auto sm:h-8 lg:h-10"
              taglineClassName="max-w-[12.5rem] whitespace-normal text-center text-sm leading-tight tracking-wide text-neutral-600 md:text-base"
            />
          </AppLink>

          <div className="flex items-center justify-self-end gap-1 sm:gap-1.5">
            <AppLink href="/products" className={iconButtonClass} aria-label="ძიება">
              <Search size={20} />
            </AppLink>

            {isAdmin ? (
              <AppLink href="/admin" className={`${iconButtonClass} hidden lg:inline-flex`} aria-label="ადმინ პანელი">
                <Shield size={20} />
              </AppLink>
            ) : null}

            <AppLink href={accountHref} className={`${iconButtonClass} hidden md:inline-flex`} aria-label={accountLabel}>
              <UserRound size={20} />
            </AppLink>

            <AppLink href="/wishlist" className={`${iconButtonClass} relative`} aria-label="რჩეულები">
              <Heart size={20} />
              <WishlistSummaryBadge />
            </AppLink>

            <AppLink href="/cart" className={`${iconButtonClass} relative`} aria-label="კალათა">
              <ShoppingBag size={20} />
              <CartSummaryBadge />
            </AppLink>
          </div>
        </div>

        <nav ref={desktopNavRef} className="hidden lg:block" aria-label="მთავარი ნავიგაცია">
          <ul className="flex h-14 items-center justify-center gap-8 text-sm leading-7 text-black xl:gap-10">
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
                        className="block rounded-lg px-3 py-2.5 text-sm font-medium no-underline hover:bg-neutral-50 hover:text-black"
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
                          className="block rounded-lg px-3 py-2.5 text-sm no-underline hover:bg-neutral-50 hover:text-black"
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
      </div>

      <div
        className={`fixed inset-0 z-[70] transition-all duration-300 lg:hidden ${
          isMobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!isMobileOpen}
      >
        <div
          className={`absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-300 ${
            isMobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={closeMobileMenu}
        />

        <div
          id="mobile-menu-sheet"
          ref={mobileDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="მობილური მენიუ"
          className={`absolute inset-0 overflow-y-auto bg-white transition-transform duration-300 ${
            isMobileOpen ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <div className="mx-auto flex min-h-full w-full max-w-sm flex-col px-6 pb-10 pt-6 text-center">
            <button
              ref={mobileCloseButtonRef}
              type="button"
              onClick={closeMobileMenu}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center self-end rounded-full border border-neutral-200 text-black transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:ring-offset-2"
              aria-label="მენიუს დახურვა"
            >
              <X size={20} />
            </button>

            <div className="mt-2 border-b border-neutral-200 pb-5">
              <BrandLockup
                logoSrc={BRAND.logoSrc}
                brandAlt={BRAND.alt}
                tagline={BRAND.tagline}
                logoClassName="h-8 w-auto"
                taglineClassName="mt-2 whitespace-normal text-sm leading-tight tracking-wide text-neutral-600"
              />
            </div>

            <div className="mx-auto w-full max-w-sm text-center">
              <nav className="mt-8 flex flex-col items-center gap-4" aria-label="მობილური ნავიგაცია">
                <ul className="w-full divide-y divide-neutral-200 border-y border-neutral-200">
                  <li className="py-1">
                    <AppLink href="/" className={mobileNavItemClass} onClick={closeMobileMenu}>
                      მთავარი
                    </AppLink>
                  </li>
                  <li className="py-1">
                    <AppLink href="/products" className={mobileNavItemClass} onClick={closeMobileMenu}>
                      პროდუქტები
                    </AppLink>
                  </li>

                  {navCategories.map((category) => {
                    const isOpen = openMobileDropdown === category.slug;
                    const hasChildren = category.children.length > 0;

                    if (!hasChildren) {
                      return (
                        <li key={category.id} className="py-1">
                          <AppLink href={`/category/${category.slug}`} className={mobileNavItemClass} onClick={closeMobileMenu}>
                            {category.name_ka}
                          </AppLink>
                        </li>
                      );
                    }

                    return (
                      <li key={category.id} className="py-1">
                        <button
                          type="button"
                          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg px-4 text-left text-base font-semibold text-black transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:ring-offset-2"
                          aria-expanded={isOpen}
                          onClick={() => setOpenMobileDropdown((current) => (current === category.slug ? null : category.slug))}
                        >
                          <span className="w-full text-center">{category.name_ka}</span>
                          <ChevronDown size={16} className={`shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                        </button>

                        <div className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                          <div className="overflow-hidden">
                            <div className="space-y-1 px-2 pb-2 pt-1">
                              <AppLink
                                href={`/category/${category.slug}`}
                                className={mobileSubItemClass}
                                onClick={closeMobileMenu}
                              >
                                {category.name_ka}
                              </AppLink>
                              {category.children.map((child) => (
                                <AppLink
                                  key={child.id}
                                  href={`/category/${category.slug}/${child.slug}`}
                                  className={mobileSubItemClass}
                                  onClick={closeMobileMenu}
                                >
                                  {child.name_ka}
                                </AppLink>
                              ))}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}

                  <li className="py-1">
                    <AppLink href="/#contact" className={mobileNavItemClass} onClick={closeMobileMenu}>
                      კონტაქტი
                    </AppLink>
                  </li>
                  <li className="py-1">
                    <AppLink href={accountHref} className={mobileNavItemClass} onClick={closeMobileMenu}>
                      {accountLabel}
                    </AppLink>
                  </li>
                  {isAdmin ? (
                    <li className="py-1">
                      <AppLink href="/admin" className={mobileNavItemClass} onClick={closeMobileMenu}>
                        ადმინ პანელი
                      </AppLink>
                    </li>
                  ) : null}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
