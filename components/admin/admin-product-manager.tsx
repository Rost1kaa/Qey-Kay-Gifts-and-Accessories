"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ProductMediaEditor, type ProductMediaDraftItem } from "@/components/admin/product-media-editor";
import { Button } from "@/components/ui/button";
import { Input, selectClassName, textareaClassName } from "@/components/ui/input";
import { HANDMADE_CATEGORY_SLUG, sortSubcategories, sortTopLevelCategories } from "@/lib/category-order";
import { slugifyKa } from "@/lib/slugifyKa";
import type { Category, ProductWithImages } from "@/lib/types";
import { cn, formatGel } from "@/lib/utils";

const schema = z
  .object({
    name_ka: z.string().min(2),
    slug: z.string().min(2).optional(),
    description_ka: z.string().min(10),
    price_gel: z.number().positive(),
    category_id: z.string().uuid(),
    subcategory_id: z.string().uuid().or(z.literal("")).optional(),
    featured: z.boolean(),
    is_new: z.boolean(),
    is_sale: z.boolean(),
    sale_percent: z.number().int().min(1).max(90).nullable().optional(),
    stock: z.number().int().min(0),
  })
  .superRefine((value, ctx) => {
    if (value.is_sale && !value.sale_percent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sale_percent"],
        message: "ფასდაკლების პროცენტი სავალდებულოა.",
      });
    }
  });

type FormValues = z.infer<typeof schema>;

interface AdminProductManagerProps {
  categories: Category[];
  initialProducts: ProductWithImages[];
}

const UNCATEGORIZED_GROUP_ID = "__uncategorized";
const ADMIN_PRODUCTS_LABELS = {
  title: "\u10de\u10e0\u10dd\u10d3\u10e3\u10e5\u10e2\u10d4\u10d1\u10d8",
  searchPlaceholder: "\u10de\u10e0\u10dd\u10d3\u10e3\u10e5\u10e2\u10d8\u10e1 \u10eb\u10d4\u10d1\u10dc\u10d0 (\u10e1\u10d0\u10ee\u10d4\u10da\u10d8, slug)",
  emptyState: "\u10de\u10e0\u10dd\u10d3\u10e3\u10e5\u10e2\u10d4\u10d1\u10d8 \u10ef\u10d4\u10e0 \u10d0\u10e0 \u10d0\u10e0\u10d8\u10e1.",
  noResults: "\u10e8\u10d4\u10d3\u10d4\u10d2\u10d8 \u10d0\u10e0 \u10db\u10dd\u10d8\u10eb\u10d4\u10d1\u10dc\u10d0.",
  fallbackCategoryName: "\u10e1\u10ee\u10d5\u10d0",
  featuredBadge: "\u10db\u10d7\u10d0\u10d5\u10d0\u10e0 \u10d2\u10d5\u10d4\u10e0\u10d3\u10d6\u10d4",
  newBadge: "\u10d0\u10ee\u10d0\u10da\u10d8",
  saleBadgePrefix: "\u10e4\u10d0\u10e1\u10d3\u10d0\u10d9\u10da\u10d4\u10d1\u10d0",
} as const;

function buildDefaultValues(firstParentId?: string): FormValues {
  return {
    name_ka: "",
    slug: "",
    description_ka: "",
    price_gel: 10,
    category_id: firstParentId ?? "",
    subcategory_id: "",
    featured: false,
    is_new: false,
    is_sale: false,
    sale_percent: null,
    stock: 0,
  };
}

function normalizePayload(values: FormValues) {
  return {
    ...values,
    slug: values.slug?.trim() || undefined,
    subcategory_id: values.subcategory_id || null,
    sale_percent: values.is_sale ? values.sale_percent ?? null : null,
  };
}

function toDraftMedia(product: ProductWithImages): ProductMediaDraftItem[] {
  const normalized =
    product.media.length > 0
      ? product.media
      : product.images.map((image, index) => ({
          id: image.id,
          product_id: image.product_id,
          url: image.url,
          type: "image" as const,
          position: index + 1,
          created_at: new Date().toISOString(),
        }));

  return normalized
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((item, index) => ({
      id: item.id,
      url: item.url,
      type: item.type,
      position: index + 1,
    }));
}

export function AdminProductManager({ categories, initialProducts }: AdminProductManagerProps) {
  const [products, setProducts] = useState(initialProducts);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mediaItems, setMediaItems] = useState<ProductMediaDraftItem[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState<string[]>([]);

  const topCategories = useMemo(
    () => sortTopLevelCategories(categories.filter((category) => !category.parent_id)),
    [categories],
  );
  const defaultValues = useMemo(() => buildDefaultValues(topCategories[0]?.id), [topCategories]);
  const categoryById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);

  const topCategoryById = useMemo(
    () => new Map(topCategories.map((category) => [category.id, category])),
    [topCategories],
  );
  const topCategoryIdByCategoryId = useMemo(() => {
    const resolved = new Map<string, string>();

    function resolveTopCategoryId(categoryId: string): string {
      const existing = resolved.get(categoryId);
      if (existing) {
        return existing;
      }

      const category = categoryById.get(categoryId);
      if (!category) {
        resolved.set(categoryId, UNCATEGORIZED_GROUP_ID);
        return UNCATEGORIZED_GROUP_ID;
      }

      if (!category.parent_id) {
        resolved.set(category.id, category.id);
        return category.id;
      }

      const parentTopId = resolveTopCategoryId(category.parent_id);
      resolved.set(category.id, parentTopId);
      return parentTopId;
    }

    categories.forEach((category) => {
      resolveTopCategoryId(category.id);
    });

    return resolved;
  }, [categories, categoryById]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const selectedProduct = products.find((product) => product.id === selectedId) ?? null;
  const normalizedProductSearch = productSearch.trim().toLocaleLowerCase("ka");
  const visibleProducts = useMemo(() => {
    if (!normalizedProductSearch) {
      return products;
    }

    return products.filter((product) => {
      const nameMatch = product.name_ka.toLocaleLowerCase("ka").includes(normalizedProductSearch);
      const slugMatch = product.slug.toLocaleLowerCase().includes(normalizedProductSearch);
      return nameMatch || slugMatch;
    });
  }, [normalizedProductSearch, products]);

  const groupedProducts = useMemo(() => {
    const groups = new Map<string, ProductWithImages[]>();

    visibleProducts.forEach((product) => {
      const topCategoryId = topCategoryIdByCategoryId.get(product.category_id) ?? UNCATEGORIZED_GROUP_ID;
      const current = groups.get(topCategoryId) ?? [];
      current.push(product);
      groups.set(topCategoryId, current);
    });

    return groups;
  }, [topCategoryIdByCategoryId, visibleProducts]);

  const groupedSections = useMemo(() => {
    const sections: Array<{ id: string; name: string; products: ProductWithImages[] }> = [];

    topCategories.forEach((category) => {
      const categoryProducts = groupedProducts.get(category.id);
      if (!categoryProducts || categoryProducts.length === 0) {
        return;
      }

      sections.push({
        id: category.id,
        name: category.name_ka,
        products: categoryProducts,
      });
    });

    groupedProducts.forEach((categoryProducts, categoryId) => {
      if (categoryProducts.length === 0 || topCategoryById.has(categoryId)) {
        return;
      }

      sections.push({
        id: categoryId,
        name: categoryById.get(categoryId)?.name_ka ?? ADMIN_PRODUCTS_LABELS.fallbackCategoryName,
        products: categoryProducts,
      });
    });

    return sections;
  }, [categoryById, groupedProducts, topCategories, topCategoryById]);

  const selectedCategoryId = useWatch({ control: form.control, name: "category_id" });
  const isSale = useWatch({ control: form.control, name: "is_sale" });
  const nameValue = useWatch({ control: form.control, name: "name_ka" });

  const selectedTopCategory = topCategoryById.get(selectedCategoryId);
  const subcategories = useMemo(() => {
    if (selectedTopCategory?.slug === HANDMADE_CATEGORY_SLUG) {
      return [];
    }

    const list = categories.filter((category) => category.parent_id === selectedCategoryId);
    return selectedTopCategory ? sortSubcategories(selectedTopCategory.slug, list) : list;
  }, [categories, selectedCategoryId, selectedTopCategory]);

  useEffect(() => {
    if (selectedId || slugTouched) {
      return;
    }

    form.setValue("slug", slugifyKa(nameValue || ""), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  }, [form, nameValue, selectedId, slugTouched]);

  useEffect(() => {
    const currentSubcategory = form.getValues("subcategory_id");
    if (!currentSubcategory) {
      return;
    }

    const exists = subcategories.some((category) => category.id === currentSubcategory);
    if (!exists) {
      form.setValue("subcategory_id", "");
    }
  }, [form, subcategories]);

  async function reloadProducts() {
    const response = await fetch("/api/admin/products");
    const json = (await response.json().catch(() => ({}))) as { products?: ProductWithImages[]; error?: string };

    if (!response.ok) {
      setMessage(json.error || "პროდუქტების განახლება ვერ შესრულდა.");
      return;
    }

    setProducts(json.products ?? []);
  }

  function resetForm() {
    setSelectedId(null);
    setSlugTouched(false);
    setMediaItems([]);
    form.reset(defaultValues);
  }

  function toggleCategorySection(categoryId: string) {
    setCollapsedCategoryIds((previous) =>
      previous.includes(categoryId) ? previous.filter((id) => id !== categoryId) : [...previous, categoryId],
    );
  }

  async function handleCreate(values: FormValues) {
    const payload = normalizePayload(values);
    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        media: mediaItems.map((item, index) => ({
          url: item.url,
          type: item.type,
          position: index + 1,
        })),
      }),
    });

    const json = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setMessage(json.error || "პროდუქტის დამატება ვერ შესრულდა.");
      return;
    }

    setMessage("პროდუქტი დაემატა.");
    resetForm();
    await reloadProducts();
  }

  async function handleUpdate(values: FormValues) {
    if (!selectedProduct) {
      return;
    }

    const payload = normalizePayload(values);
    const response = await fetch(`/api/admin/products/${selectedProduct.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        media: mediaItems.map((item, index) => ({
          url: item.url,
          type: item.type,
          position: index + 1,
        })),
      }),
    });

    const json = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setMessage(json.error || "პროდუქტის განახლება ვერ შესრულდა.");
      return;
    }

    setMessage("ცვლილება შენახულია.");
    await reloadProducts();
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm("ნამდვილად გსურს პროდუქტის წაშლა?");
    if (!confirmed) {
      return;
    }

    const response = await fetch(`/api/admin/products/${id}`, {
      method: "DELETE",
    });

    const json = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setMessage(json.error || "პროდუქტის წაშლა ვერ შესრულდა.");
      return;
    }

    setMessage("პროდუქტი წაიშალა.");
    if (selectedId === id) {
      resetForm();
    }
    await reloadProducts();
  }

  function selectProduct(product: ProductWithImages) {
    const topCategoryId = topCategoryIdByCategoryId.get(product.category_id) ?? UNCATEGORIZED_GROUP_ID;
    setCollapsedCategoryIds((previous) => previous.filter((id) => id !== topCategoryId));
    setSelectedId(product.id);
    setSlugTouched(false);
    form.reset({
      name_ka: product.name_ka,
      slug: product.slug,
      description_ka: product.description_ka,
      price_gel: Number(product.price_gel),
      category_id: product.category_id,
      subcategory_id: product.subcategory_id ?? "",
      featured: product.featured,
      is_new: product.is_new,
      is_sale: product.is_sale,
      sale_percent: product.sale_percent,
      stock: product.stock,
    });
    setMediaItems(toDraftMedia(product));
    setMessage(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_2fr]">
            <aside className="flex min-h-[640px] flex-col border border-neutral-200 bg-white">
        <div className="space-y-3 border-b border-neutral-100 p-4">
          <h3 className="font-editorial text-2xl text-black">{ADMIN_PRODUCTS_LABELS.title}</h3>
          <Input
            value={productSearch}
            onChange={(event) => setProductSearch(event.target.value)}
            placeholder={ADMIN_PRODUCTS_LABELS.searchPlaceholder}
            className="h-10"
          />
        </div>

        <div className="flex-1 overflow-auto px-3 py-3">
          {products.length === 0 ? (
            <p className="border border-dashed border-neutral-300 px-3 py-6 text-center text-base text-neutral-600">
              {ADMIN_PRODUCTS_LABELS.emptyState}
            </p>
          ) : null}

          {products.length > 0 && groupedSections.length === 0 ? (
            <p className="border border-dashed border-neutral-300 px-3 py-6 text-center text-sm text-neutral-600">
              {ADMIN_PRODUCTS_LABELS.noResults}
            </p>
          ) : null}

          {groupedSections.length > 0 ? (
            <div className="space-y-2">
              {groupedSections.map((section) => {
                const isExpanded = !collapsedCategoryIds.includes(section.id);

                return (
                  <section key={section.id} className="overflow-hidden rounded-md border border-neutral-200 bg-neutral-50/40">
                    <button
                      type="button"
                      onClick={() => toggleCategorySection(section.id)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-black transition-colors hover:bg-neutral-100"
                    >
                      <span className="truncate font-medium">{section.name}</span>
                      <span className="ml-auto rounded-full border border-neutral-300 bg-white px-2 py-0.5 text-xs text-neutral-600">
                        {section.products.length}
                      </span>
                      <ChevronDown className={cn("h-4 w-4 text-neutral-600 transition-transform", isExpanded ? "rotate-180" : "")} />
                    </button>

                    {isExpanded ? (
                      <div className="space-y-1 border-t border-neutral-200 bg-white px-2 py-2">
                        {section.products.map((product) => {
                          const isActive = selectedId === product.id;

                          return (
                            <Button
                              key={product.id}
                              type="button"
                              variant="ghost"
                              onClick={() => selectProduct(product)}
                              className={cn(
                                "h-auto w-full items-start justify-between rounded-md border px-3 py-2 text-left text-sm font-normal transition-colors",
                                isActive
                                  ? "border-black bg-black text-white hover:bg-neutral-900 hover:text-white"
                                  : "border-neutral-200 bg-white text-black hover:border-black hover:bg-neutral-50 hover:text-black",
                              )}
                            >
                              <span className="space-y-1">
                                <span className="block font-medium">{product.name_ka}</span>
                                <span className={cn("block text-xs", isActive ? "text-white/80" : "text-neutral-500")}>{product.slug}</span>
                                <span className="flex flex-wrap gap-1 pt-1 text-[10px]">
                                  {product.featured ? <span className="border border-current px-1.5 py-0.5">{ADMIN_PRODUCTS_LABELS.featuredBadge}</span> : null}
                                  {product.is_new ? <span className="border border-current px-1.5 py-0.5">{ADMIN_PRODUCTS_LABELS.newBadge}</span> : null}
                                  {product.is_sale && product.sale_percent ? (
                                    <span className="border border-current px-1.5 py-0.5">
                                      {ADMIN_PRODUCTS_LABELS.saleBadgePrefix} -{product.sale_percent}%
                                    </span>
                                  ) : null}
                                </span>
                              </span>
                              <span className={cn("text-sm font-semibold", isActive ? "text-white" : "text-black")}>
                                {formatGel(Number(product.price_gel))}
                              </span>
                            </Button>
                          );
                        })}
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </div>
          ) : null}
        </div>
      </aside>

      <section className="border border-neutral-200 bg-white p-5">
        <h3 className="font-editorial text-2xl text-black">
          {selectedProduct ? "პროდუქტის რედაქტირება" : "ახალი პროდუქტის დამატება"}
        </h3>

        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={form.handleSubmit(selectedProduct ? handleUpdate : handleCreate)}
        >
          <label className="text-base text-black">
            სახელი
            <Input {...form.register("name_ka")} className="mt-1" />
          </label>

          <label className="text-base text-black">
            ლათინური მისამართი
            <Input
              {...form.register("slug")}
              className="mt-1"
              onChange={(event) => {
                setSlugTouched(true);
                form.setValue("slug", event.target.value, {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: true,
                });
              }}
            />
          </label>

          <label className="text-base text-black sm:col-span-2">
            აღწერა
            <textarea {...form.register("description_ka")} className={cn(textareaClassName, "mt-1")} rows={4} />
          </label>

          <label className="text-base text-black">
            ფასი (GEL)
            <Input type="number" step="0.01" {...form.register("price_gel", { valueAsNumber: true })} className="mt-1" />
          </label>

          <label className="text-base text-black">
            მარაგი
            <Input type="number" {...form.register("stock", { valueAsNumber: true })} className="mt-1" />
          </label>

          <label className="text-base text-black">
            კატეგორია
            <select {...form.register("category_id")} className={cn(selectClassName, "mt-1")}>
              {topCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_ka}
                </option>
              ))}
            </select>
          </label>

          <label className="text-base text-black">
            ქვექატეგორია
            <select
              {...form.register("subcategory_id")}
              className={cn(selectClassName, "mt-1")}
              disabled={selectedTopCategory?.slug === HANDMADE_CATEGORY_SLUG || subcategories.length === 0}
            >
              <option value="">არ არის</option>
              {subcategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_ka}
                </option>
              ))}
            </select>
            {selectedTopCategory?.slug === HANDMADE_CATEGORY_SLUG ? (
              <span className="mt-1 block text-xs text-neutral-500">ამ კატეგორიას ქვექატეგორიები არ აქვს.</span>
            ) : null}
          </label>

          <div className="sm:col-span-2">
            <ProductMediaEditor items={mediaItems} onChange={setMediaItems} productId={selectedProduct?.id ?? null} />
          </div>

          <label className="flex items-center gap-2 text-base text-black sm:col-span-2">
            <input type="checkbox" {...form.register("featured")} className="h-4 w-4 accent-black" />
            <span>გამორჩეული არჩევანი (მთავარი გვერდი)</span>
          </label>

          <label className="flex items-center gap-2 text-base text-black sm:col-span-2">
            <input type="checkbox" {...form.register("is_new")} className="h-4 w-4 accent-black" />
            <span>ახალი</span>
          </label>

          <label className="flex items-center gap-2 text-base text-black sm:col-span-2">
            <input type="checkbox" {...form.register("is_sale")} className="h-4 w-4 accent-black" />
            <span>ფასდაკლება</span>
          </label>

          {isSale ? (
            <label className="text-base text-black sm:col-span-2">
              ფასდაკლების პროცენტი
              <Input
                type="number"
                min={1}
                max={90}
                {...form.register("sale_percent", {
                  setValueAs: (value) => (value === "" ? null : Number(value)),
                })}
                className="mt-1"
              />
            </label>
          ) : null}

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" variant="primary" size="sm">
              {selectedProduct ? "განახლება" : "დამატება"}
            </Button>

            {selectedProduct ? (
              <Button type="button" variant="outline-light" size="sm" onClick={resetForm}>
                გაუქმება
              </Button>
            ) : null}

            {selectedProduct ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border border-neutral-300 text-neutral-700 hover:border-black hover:text-black"
                onClick={() => void handleDelete(selectedProduct.id)}
              >
                წაშლა
              </Button>
            ) : null}
          </div>
        </form>

        {message ? <p className="mt-3 text-base text-neutral-700">{message}</p> : null}
      </section>
    </div>
  );
}

