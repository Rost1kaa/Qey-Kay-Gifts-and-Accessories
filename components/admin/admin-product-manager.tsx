"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input, selectClassName, textareaClassName } from "@/components/ui/input";
import { HANDMADE_CATEGORY_SLUG, sortSubcategories, sortTopLevelCategories } from "@/lib/category-order";
import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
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
    image_url: z.string().optional(),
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
    stock: 10,
    image_url: "",
  };
}

function normalizePayload(values: FormValues) {
  const rawImageUrl = values.image_url?.trim();
  const normalizedImage = rawImageUrl ? normalizeImageUrl(rawImageUrl) : null;

  if (rawImageUrl && !normalizedImage) {
    return {
      error: "სურათის ბმული არასწორია. გამოიყენეთ პირდაპირი სურათის URL (jpg/png/webp).",
      payload: null,
    };
  }

  return {
    error: null,
    payload: {
      ...values,
      slug: values.slug?.trim() || undefined,
      subcategory_id: values.subcategory_id || null,
      sale_percent: values.is_sale ? values.sale_percent ?? null : null,
      image_url: normalizedImage ?? undefined,
    },
  };
}

export function AdminProductManager({ categories, initialProducts }: AdminProductManagerProps) {
  const [products, setProducts] = useState(initialProducts);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const topCategories = useMemo(
    () => sortTopLevelCategories(categories.filter((category) => !category.parent_id)),
    [categories],
  );
  const defaultValues = useMemo(() => buildDefaultValues(topCategories[0]?.id), [topCategories]);

  const topCategoryById = useMemo(
    () => new Map(topCategories.map((category) => [category.id, category])),
    [topCategories],
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const selectedProduct = products.find((product) => product.id === selectedId) ?? null;
  const selectedCategoryId = useWatch({ control: form.control, name: "category_id" });
  const selectedImageUrl = useWatch({ control: form.control, name: "image_url" });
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
    const currentSubcategory = form.getValues("subcategory_id");
    if (!currentSubcategory) {
      return;
    }

    const exists = subcategories.some((category) => category.id === currentSubcategory);
    if (!exists) {
      form.setValue("subcategory_id", "");
    }
  }, [form, subcategories]);

  useEffect(() => {
    if (slugTouched || selectedProduct) {
      return;
    }

    const generated = slugifyKa(nameValue || "");
    form.setValue("slug", generated, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  }, [form, nameValue, selectedProduct, slugTouched]);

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
    form.reset(defaultValues);
  }

  async function handleCreate(values: FormValues) {
    const normalized = normalizePayload(values);
    if (normalized.error || !normalized.payload) {
      setMessage(normalized.error);
      return;
    }

    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalized.payload),
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setMessage(payload.error || "პროდუქტის შექმნა ვერ შესრულდა.");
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

    const normalized = normalizePayload(values);
    if (normalized.error || !normalized.payload) {
      setMessage(normalized.error);
      return;
    }

    const response = await fetch(`/api/admin/products/${selectedProduct.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalized.payload),
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setMessage(payload.error || "პროდუქტის განახლება ვერ შესრულდა.");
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

    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setMessage(payload.error || "პროდუქტის წაშლა ვერ შესრულდა.");
      return;
    }

    setMessage("პროდუქტი წაიშალა.");
    if (selectedId === id) {
      resetForm();
    }
    await reloadProducts();
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setMessage(null);
    setIsUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/uploads/image", {
        method: "POST",
        body: formData,
      });

      const json = (await response.json().catch(() => ({}))) as { error?: string; detail?: string; url?: string };
      if (!response.ok || !json.url) {
        throw new Error(json.error || json.detail || "სურათის ატვირთვა ვერ შესრულდა.");
      }

      form.setValue("image_url", json.url, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
      setMessage("სურათი წარმატებით აიტვირთა.");
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "სურათის ატვირთვა ვერ შესრულდა.");
    } finally {
      setIsUploadingImage(false);
      event.target.value = "";
    }
  }

  function selectProduct(product: ProductWithImages) {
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
      image_url: product.images[0]?.url ?? "",
    });
    setMessage(null);
    setUploadError(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_2fr]">
      <aside className="space-y-3 border border-neutral-200 bg-white p-4">
        <h3 className="font-editorial text-2xl text-black">პროდუქტები</h3>

        <div className="max-h-[560px] space-y-2 overflow-auto pr-1">
          {products.length === 0 ? (
            <p className="border border-dashed border-neutral-300 px-3 py-6 text-center text-sm text-neutral-600">
              პროდუქტები ჯერ არ არის.
            </p>
          ) : null}

          {products.map((product) => {
            const isActive = selectedId === product.id;

            return (
              <Button
                key={product.id}
                type="button"
                variant="ghost"
                onClick={() => selectProduct(product)}
                className={cn(
                  "h-auto w-full items-start justify-between border px-3 py-2 text-left text-sm font-normal",
                  isActive
                    ? "border-black bg-black text-white hover:bg-neutral-900 hover:text-white"
                    : "border-neutral-200 text-black hover:border-black hover:bg-neutral-50 hover:text-black",
                )}
              >
                <span className="space-y-1">
                  <span className="block font-medium">{product.name_ka}</span>
                  <span className={cn("block text-xs", isActive ? "text-white/80" : "text-neutral-500")}>
                    {product.slug}
                  </span>
                  <span className="flex flex-wrap gap-1 pt-1 text-[10px] uppercase tracking-[0.08em]">
                    {product.featured ? <span className="border border-current px-1.5 py-0.5">მთავარ გვერდზე</span> : null}
                    {product.is_new ? <span className="border border-current px-1.5 py-0.5">ახალი</span> : null}
                    {product.is_sale && product.sale_percent ? (
                      <span className="border border-current px-1.5 py-0.5">-{product.sale_percent}%</span>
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
      </aside>

      <section className="border border-neutral-200 bg-white p-5">
        <h3 className="font-editorial text-2xl text-black">
          {selectedProduct ? "პროდუქტის რედაქტირება" : "ახალი პროდუქტის დამატება"}
        </h3>

        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={form.handleSubmit(selectedProduct ? handleUpdate : handleCreate)}
        >
          <label className="text-sm text-black">
            სახელი
            <Input {...form.register("name_ka")} className="mt-1" />
          </label>

          <label className="text-sm text-black">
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

          <label className="text-sm text-black sm:col-span-2">
            აღწერა
            <textarea {...form.register("description_ka")} className={cn(textareaClassName, "mt-1")} rows={4} />
          </label>

          <label className="text-sm text-black">
            ფასი (GEL)
            <Input type="number" step="0.01" {...form.register("price_gel", { valueAsNumber: true })} className="mt-1" />
          </label>

          <label className="text-sm text-black">
            მარაგი
            <Input type="number" {...form.register("stock", { valueAsNumber: true })} className="mt-1" />
          </label>

          <label className="text-sm text-black">
            კატეგორია
            <select {...form.register("category_id")} className={cn(selectClassName, "mt-1")}>
              {topCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_ka}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm text-black">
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

          <label className="text-sm text-black sm:col-span-2">
            სურათის ბმული
            <Input {...form.register("image_url")} className="mt-1" placeholder="https://i.imgur.com/example.jpg" />
          </label>

          <label className="text-sm text-black sm:col-span-2">
            სურათის ატვირთვა
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              className="mt-1 cursor-pointer"
              disabled={isUploadingImage}
            />
            <span className="mt-1 block text-xs text-neutral-500">მაქს. 5MB. ფორმატები: JPG, PNG, WEBP.</span>
          </label>

          {selectedImageUrl ? (
            <p className="text-xs text-neutral-600 sm:col-span-2">
              მიმდინარე სურათი: <span className="font-medium text-black">{selectedImageUrl}</span>
            </p>
          ) : null}

          {uploadError ? <p className="text-sm text-red-700 sm:col-span-2">{uploadError}</p> : null}

          <label className="flex items-center gap-2 text-sm text-black sm:col-span-2">
            <input type="checkbox" {...form.register("featured")} className="h-4 w-4 accent-black" />
            <span>გამორჩეული არჩევანი (მთავარი გვერდი)</span>
          </label>
          <p className="text-xs text-neutral-500 sm:col-span-2">
            მონიშნული პროდუქტი გამოჩნდება მთავარ გვერდზე სექციაში „გამორჩეული არჩევანი“.
          </p>

          <label className="flex items-center gap-2 text-sm text-black sm:col-span-2">
            <input type="checkbox" {...form.register("is_new")} className="h-4 w-4 accent-black" />
            <span>ახალი</span>
          </label>

          <label className="flex items-center gap-2 text-sm text-black sm:col-span-2">
            <input type="checkbox" {...form.register("is_sale")} className="h-4 w-4 accent-black" />
            <span>ფასდაკლება</span>
          </label>

          {isSale ? (
            <label className="text-sm text-black sm:col-span-2">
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
            <Button type="submit" variant="primary" size="sm" className="uppercase tracking-[0.12em]">
              {selectedProduct ? "განახლება" : "დამატება"}
            </Button>

            {selectedProduct ? (
              <Button
                type="button"
                variant="outline-light"
                size="sm"
                className="uppercase tracking-[0.12em]"
                onClick={resetForm}
              >
                გაუქმება
              </Button>
            ) : null}

            {selectedProduct ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border border-neutral-300 uppercase tracking-[0.12em] text-neutral-700 hover:border-black hover:text-black"
                onClick={() => void handleDelete(selectedProduct.id)}
              >
                წაშლა
              </Button>
            ) : null}
          </div>
        </form>

        {message ? <p className="mt-3 text-sm text-neutral-700">{message}</p> : null}
      </section>
    </div>
  );
}
