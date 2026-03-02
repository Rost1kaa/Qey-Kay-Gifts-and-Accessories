"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input, selectClassName } from "@/components/ui/input";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AdminCategoryManagerProps {
  initialCategories: Category[];
}

export function AdminCategoryManager({ initialCategories }: AdminCategoryManagerProps) {
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const parents = categories.filter((category) => !category.parent_id);

  async function refreshCategories() {
    const response = await fetch("/api/admin/categories");
    const json = (await response.json()) as { categories: Category[] };
    setCategories(json.categories ?? []);
  }

  async function handleCreate() {
    if (!name.trim()) {
      setMessage("სახელი სავალდებულოა");
      return;
    }

    const response = await fetch("/api/admin/categories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name_ka: name.trim(),
        slug: slug.trim() || undefined,
        parent_id: parentId || null,
      }),
    });

    if (!response.ok) {
      setMessage("კატეგორია ვერ შეიქმნა");
      return;
    }

    setName("");
    setSlug("");
    setParentId("");
    setMessage("კატეგორია დაემატა");
    await refreshCategories();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="border border-[#ececec] bg-white p-4">
        <h3 className="font-editorial text-2xl text-[#111111]">კატეგორიები</h3>
        <div className="mt-3 space-y-2">
          {categories.map((category) => (
            <div key={category.id} className="border border-[#efefef] px-3 py-2 text-sm">
              <p className="font-medium text-[#111111]">{category.name_ka}</p>
              <p className="text-[#666666]">/{category.slug}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="border border-[#ececec] bg-white p-4">
        <h3 className="font-editorial text-2xl text-[#111111]">ახალი კატეგორია</h3>
        <form
          className="mt-3 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void handleCreate();
          }}
        >
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="სახელი" />
          <Input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="ლათინური მისამართი" />
          <select value={parentId} onChange={(event) => setParentId(event.target.value)} className={cn(selectClassName)}>
            <option value="">მშობელი კატეგორია (არასავალდებულო)</option>
            {parents.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name_ka}
              </option>
            ))}
          </select>

          <Button type="submit" variant="primary" fullWidth className="uppercase tracking-[0.12em]">
            დამატება
          </Button>

          {message ? <p className="text-sm text-[#555555]">{message}</p> : null}
        </form>
      </div>
    </div>
  );
}

