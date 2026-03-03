"use client";

import { Pencil, Trash2, X } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input, selectClassName } from "@/components/ui/input";
import { HANDMADE_CATEGORY_SLUG, sortSubcategories, sortTopLevelCategories } from "@/lib/category-order";
import { slugifyKa } from "@/lib/slugifyKa";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AdminCategoryManagerProps {
  initialCategories: Category[];
}

type TabKey = "top" | "sub";
type CreateType = "top" | "sub";

function sortSubcategoriesWithParents(categories: Category[], parents: Category[]) {
  const parentById = new Map(parents.map((parent) => [parent.id, parent]));
  const orderedParents = sortTopLevelCategories(parents);

  const ordered = orderedParents.flatMap((parent) => {
    const childList = categories.filter((entry) => entry.parent_id === parent.id);
    return sortSubcategories(parent.slug, childList);
  });

  const orphans = categories
    .filter((entry) => entry.parent_id && !parentById.has(entry.parent_id))
    .sort((a, b) => a.name_ka.localeCompare(b.name_ka, "ka"));

  return [...ordered, ...orphans];
}

export function AdminCategoryManager({ initialCategories }: AdminCategoryManagerProps) {
  const [categories, setCategories] = useState(initialCategories);
  const [activeTab, setActiveTab] = useState<TabKey>("top");

  const [createType, setCreateType] = useState<CreateType>("top");
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editParentId, setEditParentId] = useState("");

  const [message, setMessage] = useState<string | null>(null);

  const topLevelCategories = useMemo(() => {
    return sortTopLevelCategories(categories.filter((category) => !category.parent_id));
  }, [categories]);

  const subcategories = useMemo(() => {
    const filtered = categories.filter((category) => {
      if (!category.parent_id) {
        return false;
      }
      const parent = topLevelCategories.find((top) => top.id === category.parent_id);
      return parent?.slug !== HANDMADE_CATEGORY_SLUG;
    });

    return sortSubcategoriesWithParents(filtered, topLevelCategories);
  }, [categories, topLevelCategories]);

  const parentById = useMemo(() => {
    return new Map(topLevelCategories.map((entry) => [entry.id, entry]));
  }, [topLevelCategories]);

  async function refreshCategories() {
    const response = await fetch("/api/admin/categories");
    const json = (await response.json().catch(() => ({}))) as { categories?: Category[]; error?: string };

    if (!response.ok) {
      setMessage(json.error || "კატეგორიების განახლება ვერ შესრულდა.");
      return;
    }

    setCategories(json.categories ?? []);
  }

  function resetCreateForm() {
    setName("");
    setParentId("");
    setCreateType("top");
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!name.trim()) {
      setMessage("სახელი სავალდებულოა.");
      return;
    }

    if (createType === "sub" && !parentId) {
      setMessage("ქვექატეგორიისთვის აირჩიე კატეგორია.");
      return;
    }

    const parent = parentById.get(parentId);
    if (createType === "sub" && parent?.slug === HANDMADE_CATEGORY_SLUG) {
      setMessage("ამ კატეგორიას ქვექატეგორიები არ აქვს.");
      return;
    }

    const response = await fetch("/api/admin/categories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name_ka: name.trim(),
        parent_id: createType === "sub" ? parentId : null,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (!response.ok) {
      setMessage(payload.error || "კატეგორიის შექმნა ვერ შესრულდა.");
      return;
    }

    resetCreateForm();
    setMessage(createType === "top" ? "კატეგორია დაემატა." : "ქვექატეგორია დაემატა.");
    await refreshCategories();
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setEditName(category.name_ka);
    setEditParentId(category.parent_id ?? "");
    setMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditParentId("");
  }

  async function saveEdit(category: Category) {
    setMessage(null);

    if (!editName.trim()) {
      setMessage("სახელი სავალდებულოა.");
      return;
    }

    if (category.parent_id && !editParentId) {
      setMessage("ქვექატეგორიას მშობელი კატეგორია უნდა ჰქონდეს.");
      return;
    }

    const parent = parentById.get(editParentId);
    if (category.parent_id && parent?.slug === HANDMADE_CATEGORY_SLUG) {
      setMessage("ამ კატეგორიას ქვექატეგორიები არ აქვს.");
      return;
    }

    const response = await fetch(`/api/admin/categories/${category.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name_ka: editName.trim(),
        parent_id: category.parent_id ? editParentId : null,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (!response.ok) {
      setMessage(payload.error || "კატეგორიის განახლება ვერ შესრულდა.");
      return;
    }

    cancelEdit();
    setMessage("ცვლილება შენახულია.");
    await refreshCategories();
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      category.parent_id ? "ნამდვილად გსურს ქვექატეგორიის წაშლა?" : "ნამდვილად გსურს კატეგორიის წაშლა?",
    );

    if (!confirmed) {
      return;
    }

    const response = await fetch(`/api/admin/categories/${category.id}`, {
      method: "DELETE",
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (!response.ok) {
      setMessage(payload.error || "წაშლა ვერ შესრულდა.");
      return;
    }

    setMessage(category.parent_id ? "ქვექატეგორია წაიშალა." : "კატეგორია წაიშალა.");
    await refreshCategories();
  }

  return (
    <div className="space-y-5">
      <section className="border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap gap-2 border-b border-neutral-100 pb-3">
          <Button
            type="button"
            variant={activeTab === "top" ? "primary" : "outline-light"}
            className="h-9 px-4 text-xs uppercase tracking-[0.1em]"
            onClick={() => setActiveTab("top")}
          >
            კატეგორიები
          </Button>
          <Button
            type="button"
            variant={activeTab === "sub" ? "primary" : "outline-light"}
            className="h-9 px-4 text-xs uppercase tracking-[0.1em]"
            onClick={() => setActiveTab("sub")}
          >
            ქვექატეგორიები
          </Button>
        </div>

        {activeTab === "top" ? (
          <div className="mt-4 space-y-2">
            {topLevelCategories.map((category) => {
              const isEditing = editingId === category.id;

              return (
                <article key={category.id} className="border border-neutral-200 bg-white p-3 shadow-sm">
                  <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto] md:items-center">
                    {isEditing ? (
                      <>
                        <Input value={editName} onChange={(event) => setEditName(event.target.value)} />
                        <p className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-600">
                          /{slugifyKa(editName)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-black">{category.name_ka}</p>
                        <p className="text-sm text-neutral-600">/{category.slug}</p>
                      </>
                    )}

                    <div className="flex items-center gap-2 justify-self-start md:justify-self-end">
                      {isEditing ? (
                        <>
                          <Button type="button" variant="primary" size="sm" onClick={() => void saveEdit(category)}>
                            შენახვა
                          </Button>
                          <Button type="button" variant="outline-light" size="sm" onClick={cancelEdit}>
                            <X size={14} />
                            გაუქმება
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button type="button" variant="outline-light" size="sm" onClick={() => startEdit(category)}>
                            <Pencil size={14} />
                            რედაქტირება
                          </Button>
                          <Button
                            type="button"
                            variant="outline-light"
                            size="sm"
                            className="hover:bg-black hover:text-white"
                            onClick={() => void deleteCategory(category)}
                          >
                            <Trash2 size={14} />
                            წაშლა
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {topLevelCategories.length === 0 ? (
              <p className="text-sm text-neutral-600">კატეგორიები არ არის.</p>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {subcategories.map((category) => {
              const isEditing = editingId === category.id;
              const parent = category.parent_id ? parentById.get(category.parent_id) : null;

              return (
                <article key={category.id} className="border border-neutral-200 bg-white p-3 shadow-sm">
                  <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center">
                    {isEditing ? (
                      <>
                        <Input value={editName} onChange={(event) => setEditName(event.target.value)} />
                        <p className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-600">
                          /{slugifyKa(editName)}
                        </p>
                        <select
                          value={editParentId}
                          onChange={(event) => setEditParentId(event.target.value)}
                          className={cn(selectClassName)}
                        >
                          <option value="">აირჩიე კატეგორია</option>
                          {topLevelCategories.map((top) => (
                            <option key={top.id} value={top.id} disabled={top.slug === HANDMADE_CATEGORY_SLUG}>
                              {top.name_ka}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-black">{category.name_ka}</p>
                        <p className="text-sm text-neutral-600">/{category.slug}</p>
                        <p className="text-sm text-neutral-700">{parent?.name_ka || "—"}</p>
                      </>
                    )}

                    <div className="flex items-center gap-2 justify-self-start md:justify-self-end">
                      {isEditing ? (
                        <>
                          <Button type="button" variant="primary" size="sm" onClick={() => void saveEdit(category)}>
                            შენახვა
                          </Button>
                          <Button type="button" variant="outline-light" size="sm" onClick={cancelEdit}>
                            <X size={14} />
                            გაუქმება
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button type="button" variant="outline-light" size="sm" onClick={() => startEdit(category)}>
                            <Pencil size={14} />
                            რედაქტირება
                          </Button>
                          <Button
                            type="button"
                            variant="outline-light"
                            size="sm"
                            className="hover:bg-black hover:text-white"
                            onClick={() => void deleteCategory(category)}
                          >
                            <Trash2 size={14} />
                            წაშლა
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {subcategories.length === 0 ? (
              <p className="text-sm text-neutral-600">ქვექატეგორიები არ არის.</p>
            ) : null}
          </div>
        )}
      </section>

      <section className="border border-neutral-200 bg-white p-4">
        <h3 className="font-editorial text-2xl text-black">ახალი ჩანაწერი</h3>

        <form className="mt-3 space-y-3" onSubmit={(event) => void handleCreate(event)}>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={createType === "top" ? "primary" : "outline-light"}
              className="h-9 px-4 text-xs uppercase tracking-[0.1em]"
              onClick={() => {
                setCreateType("top");
                setParentId("");
              }}
            >
              კატეგორია
            </Button>
            <Button
              type="button"
              variant={createType === "sub" ? "primary" : "outline-light"}
              className="h-9 px-4 text-xs uppercase tracking-[0.1em]"
              onClick={() => setCreateType("sub")}
            >
              ქვექატეგორია
            </Button>
          </div>

          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="სახელი" />
          <p className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-600">
            /{slugifyKa(name)}
          </p>

          {createType === "sub" ? (
            <select value={parentId} onChange={(event) => setParentId(event.target.value)} className={cn(selectClassName)}>
              <option value="">აირჩიე კატეგორია</option>
              {topLevelCategories.map((category) => (
                <option key={category.id} value={category.id} disabled={category.slug === HANDMADE_CATEGORY_SLUG}>
                  {category.name_ka}
                </option>
              ))}
            </select>
          ) : null}

          <Button type="submit" variant="primary" fullWidth className="uppercase tracking-[0.12em]">
            დამატება
          </Button>

          {message ? <p className="text-sm text-neutral-700">{message}</p> : null}
        </form>
      </section>
    </div>
  );
}
