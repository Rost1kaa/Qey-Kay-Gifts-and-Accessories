"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input, selectClassName } from "@/components/ui/input";
import { normalizeCategoryTree } from "@/lib/category-order";
import type { CategoryTreeNode } from "@/lib/types";

interface ProductFiltersFormProps {
  categories: CategoryTreeNode[];
}

export function ProductFiltersForm({ categories }: ProductFiltersFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const normalizedCategories = useMemo(() => normalizeCategoryTree(categories), [categories]);

  const selectedCategoryValue = useMemo(() => {
    const category = searchParams.get("category");
    const subcategory = searchParams.get("subcategory");

    if (!category) {
      return "";
    }

    return subcategory ? `${category}:${subcategory}` : category;
  }, [searchParams]);

  function update(params: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());

    Object.entries(params).forEach(([key, value]) => {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });

    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="border border-neutral-200 bg-white p-4 sm:p-5">
      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              update({ q: search || null });
            }
          }}
          placeholder="ძიება"
        />

        <select
          value={selectedCategoryValue}
          onChange={(event) => {
            const value = event.target.value;
            if (!value) {
              update({ category: null, subcategory: null });
              return;
            }

            if (!value.includes(":")) {
              update({ category: value, subcategory: null });
              return;
            }

            const [category, subcategory] = value.split(":");
            update({ category, subcategory });
          }}
          className={selectClassName}
        >
          <option value="">ყველა კატეგორია</option>
          {normalizedCategories.map((category) => {
            if (category.children.length === 0) {
              return (
                <option key={category.id} value={category.slug}>
                  {category.name_ka}
                </option>
              );
            }

            return (
              <optgroup key={category.id} label={category.name_ka}>
                <option value={category.slug}>{category.name_ka}</option>
                {category.children.map((child) => (
                  <option key={child.id} value={`${category.slug}:${child.slug}`}>
                    {child.name_ka}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>

        <select
          value={searchParams.get("sort") ?? "newest"}
          onChange={(event) => update({ sort: event.target.value })}
          className={selectClassName}
        >
          <option value="newest">უახლესი</option>
          <option value="price_asc">ფასი ზრდადობით</option>
          <option value="price_desc">ფასი კლებადობით</option>
        </select>

        <Button type="button" variant="primary" className="uppercase tracking-[0.12em]" onClick={() => update({ q: search || null })}>
          ფილტრი
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-sm text-black">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 cursor-pointer accent-black"
            checked={searchParams.get("new") === "1"}
            onChange={(event) => update({ new: event.target.checked ? "1" : null })}
          />
          <span>ახალი</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 cursor-pointer accent-black"
            checked={searchParams.get("sale") === "1"}
            onChange={(event) => update({ sale: event.target.checked ? "1" : null })}
          />
          <span>ფასდაკლება</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 cursor-pointer accent-black"
            checked={searchParams.get("hit") === "1"}
            onChange={(event) => update({ hit: event.target.checked ? "1" : null })}
          />
          <span>ჰიტი</span>
        </label>
      </div>
    </div>
  );
}

