"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input, selectClassName, textareaClassName } from "@/components/ui/input";
import type { Category, ProductWithImages } from "@/lib/types";
import { cn } from "@/lib/utils";

const schema = z.object({
  name_ka: z.string().min(2),
  slug: z.string().min(2),
  description_ka: z.string().min(10),
  price_gel: z.number().positive(),
  category_id: z.string().uuid(),
  subcategory_id: z.string().uuid().or(z.literal("")).optional(),
  featured: z.boolean(),
  stock: z.number().int().min(0),
  image_url: z.string().url().or(z.string().startsWith("/")).or(z.literal("")).optional(),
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
    stock: 10,
    image_url: "",
  };
}

function normalizeFormValues(values: FormValues) {
  return {
    ...values,
    subcategory_id: values.subcategory_id || null,
    image_url: values.image_url || undefined,
  };
}

export function AdminProductManager({ categories, initialProducts }: AdminProductManagerProps) {
  const [products, setProducts] = useState(initialProducts);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const parents = useMemo(() => categories.filter((category) => !category.parent_id), [categories]);
  const defaultValues = useMemo(() => buildDefaultValues(parents[0]?.id), [parents]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const selectedProduct = products.find((product) => product.id === selectedId) ?? null;
  const selectedCategoryId = useWatch({ control: form.control, name: "category_id" });
  const selectedImageUrl = useWatch({ control: form.control, name: "image_url" });
  const subcategories = useMemo(
    () => categories.filter((category) => category.parent_id === selectedCategoryId),
    [categories, selectedCategoryId],
  );

  async function reloadProducts() {
    const response = await fetch("/api/admin/products");
    const json = (await response.json()) as { products: ProductWithImages[] };
    setProducts(json.products ?? []);
  }

  async function handleCreate(values: FormValues) {
    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalizeFormValues(values)),
    });

    if (!response.ok) {
      setMessage("პროდუქტის შექმნა ვერ მოხერხდა");
      return;
    }

    setMessage("პროდუქტი შეიქმნა");
    setSelectedId(null);
    form.reset(defaultValues);
    await reloadProducts();
  }

  async function handleUpdate(values: FormValues) {
    if (!selectedProduct) {
      return;
    }

    const response = await fetch(`/api/admin/products/${selectedProduct.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalizeFormValues(values)),
    });

    if (!response.ok) {
      setMessage("განახლება ვერ მოხერხდა");
      return;
    }

    setMessage("პროდუქტი განახლდა");
    await reloadProducts();
  }

  async function handleDelete(id: string) {
    const response = await fetch(`/api/admin/products/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      setMessage("წაშლა ვერ მოხერხდა");
      return;
    }

    setMessage("პროდუქტი წაიშალა");
    if (selectedId === id) {
      setSelectedId(null);
      form.reset(defaultValues);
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

      const json = (await response.json().catch(() => ({}))) as { error?: string; url?: string };
      if (!response.ok || !json.url) {
        throw new Error(
          json.error || "\u10e1\u10e3\u10e0\u10d0\u10d7\u10d8\u10e1 \u10d0\u10e2\u10d5\u10d8\u10e0\u10d7\u10d5\u10d0 \u10d5\u10d4\u10e0 \u10e8\u10d4\u10e1\u10e0\u10e3\u10da\u10d3\u10d0",
        );
      }

      form.setValue("image_url", json.url, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
      setMessage("\u10e1\u10e3\u10e0\u10d0\u10d7\u10d8 \u10d0\u10e2\u10d5\u10d8\u10e0\u10d7\u10e3\u10da\u10d8\u10d0");
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "\u10e1\u10e3\u10e0\u10d0\u10d7\u10d8\u10e1 \u10d0\u10e2\u10d5\u10d8\u10e0\u10d7\u10d5\u10d0 \u10d5\u10d4\u10e0 \u10e8\u10d4\u10e1\u10e0\u10e3\u10da\u10d3\u10d0",
      );
    } finally {
      setIsUploadingImage(false);
      event.target.value = "";
    }
  }

  function selectProduct(product: ProductWithImages) {
    setSelectedId(product.id);
    form.reset({
      name_ka: product.name_ka,
      slug: product.slug,
      description_ka: product.description_ka,
      price_gel: Number(product.price_gel),
      category_id: product.category_id,
      subcategory_id: product.subcategory_id ?? "",
      featured: product.featured,
      stock: product.stock,
      image_url: product.images[0]?.url ?? "",
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_2fr]">
      <aside className="space-y-3 border border-[#ececec] bg-white p-4">
        <h3 className="font-editorial text-2xl text-[#111111]">პროდუქტები</h3>

        <div className="max-h-[520px] space-y-2 overflow-auto pr-1">
          {products.length === 0 ? (
            <p className="border border-dashed border-[#d8d8d8] px-3 py-6 text-center text-sm text-[#555555]">
              პროდუქტები არ არის.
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
                    ? "border-black bg-black text-white hover:bg-[#222222] hover:text-white"
                    : "border-[#e4e4e4] text-[#111111] hover:border-black hover:bg-[#f7f7f7] hover:text-black",
                )}
              >
                <span>
                  <span className="block font-medium">{product.name_ka}</span>
                  <span className={cn("text-xs", isActive ? "text-white/80" : "text-[#666666]")}>{product.slug}</span>
                </span>
                <span className={cn("text-sm", isActive ? "text-white" : "text-[#111111]")}>â‚¾{product.price_gel}</span>
              </Button>
            );
          })}
        </div>
      </aside>

      <section className="border border-[#ececec] bg-white p-5">
        <h3 className="font-editorial text-2xl text-[#111111]">
          {selectedProduct ? "პროდუქტის რედაქტირება" : "ახალი პროდუქტი"}
        </h3>

        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={form.handleSubmit(selectedProduct ? handleUpdate : handleCreate)}
        >
          <label className="text-sm text-[#111111]">
            სახელი
            <Input {...form.register("name_ka")} className="mt-1" />
          </label>

          <label className="text-sm text-[#111111]">
            ლათინური მისამართი
            <Input {...form.register("slug")} className="mt-1" />
          </label>

          <label className="text-sm text-[#111111] sm:col-span-2">
            აღწერა
            <textarea {...form.register("description_ka")} className={cn(textareaClassName, "mt-1")} rows={4} />
          </label>

          <label className="text-sm text-[#111111]">
            ფასი (ლარი)
            <Input type="number" step="0.01" {...form.register("price_gel", { valueAsNumber: true })} className="mt-1" />
          </label>

          <label className="text-sm text-[#111111]">
            მარაგი
            <Input type="number" {...form.register("stock", { valueAsNumber: true })} className="mt-1" />
          </label>

          <label className="text-sm text-[#111111]">
            კატეგორია
            <select {...form.register("category_id")} className={cn(selectClassName, "mt-1")}>
              {parents.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_ka}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm text-[#111111]">
            ქვეკატეგორია
            <select {...form.register("subcategory_id")} className={cn(selectClassName, "mt-1")}>
              <option value="">არ არის</option>
              {subcategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_ka}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm text-[#111111] sm:col-span-2">
            სურათის ბმული
            <Input {...form.register("image_url")} className="mt-1" placeholder="https://example.com/image.jpg" />
          </label>

          <label className="text-sm text-[#111111] sm:col-span-2">
            {"\u10e1\u10e3\u10e0\u10d0\u10d7\u10d8\u10e1 \u10d0\u10e2\u10d5\u10d8\u10e0\u10d7\u10d5\u10d0"}
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              className="mt-1 cursor-pointer"
              disabled={isUploadingImage}
            />
            <span className="mt-1 block text-xs text-[#666666]">
              {"\u10db\u10d0\u10e5\u10e1. \u10d6\u10dd\u10db\u10d0 5MB. \u10e4\u10dd\u10e0\u10db\u10d0\u10e2\u10d4\u10d1\u10d8: JPG, PNG, WEBP."}
            </span>
          </label>

          {selectedImageUrl ? (
            <p className="text-xs text-[#555555] sm:col-span-2">
              {"\u10db\u10d8\u10db\u10d3\u10d8\u10dc\u10d0\u10e0\u10d4 \u10e1\u10e3\u10e0\u10d0\u10d7\u10d8:"}{" "}
              <span className="font-medium text-black">{selectedImageUrl}</span>
            </p>
          ) : null}

          {uploadError ? <p className="text-sm text-red-700 sm:col-span-2">{uploadError}</p> : null}

          <label className="flex items-center gap-2 text-sm text-[#111111] sm:col-span-2">
            <input type="checkbox" {...form.register("featured")} className="h-4 w-4 accent-black" />
            <span>გამორჩეულ კოლექციაში გამოჩენა</span>
          </label>

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" variant="primary" size="sm" className="uppercase tracking-[0.12em]">
              {selectedProduct ? "განახლება" : "შექმნა"}
            </Button>

            {selectedProduct ? (
              <Button
                type="button"
                variant="outline-light"
                size="sm"
                className="uppercase tracking-[0.12em]"
                onClick={() => {
                  form.reset(defaultValues);
                  setSelectedId(null);
                }}
              >
                გაუქმება
              </Button>
            ) : null}

            {selectedProduct ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border border-[#cbcbcb] text-[#555555] uppercase tracking-[0.12em] hover:border-black hover:text-black"
                onClick={() => handleDelete(selectedProduct.id)}
              >
                წაშლა
              </Button>
            ) : null}
          </div>
        </form>

        {message ? <p className="mt-3 text-sm text-[#555555]">{message}</p> : null}
      </section>
    </div>
  );
}

