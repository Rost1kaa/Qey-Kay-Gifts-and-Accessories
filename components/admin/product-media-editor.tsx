"use client";

import { GripVertical, ImageIcon, Play, Trash2, Upload, Video } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeVideoMediaUrl } from "@/lib/media";
import { resolveMediaUrl } from "@/lib/media-url";
import type { ProductMediaType } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface ProductMediaDraftItem {
  id: string;
  url: string;
  type: ProductMediaType;
  position: number;
}

interface ProductMediaEditorProps {
  items: ProductMediaDraftItem[];
  onChange: (next: ProductMediaDraftItem[]) => void;
  productId?: string | null;
}

function reorderItems(items: ProductMediaDraftItem[], from: number, to: number) {
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);

  return copy.map((item, index) => ({
    ...item,
    position: index + 1,
  }));
}

export function ProductMediaEditor({ items, onChange, productId }: ProductMediaEditorProps) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function updateItems(next: ProductMediaDraftItem[]) {
    onChange(
      next.map((item, index) => ({
        ...item,
        position: index + 1,
      })),
    );
  }

  async function uploadFile(file: File, route: "/api/uploads/image" | "/api/uploads/video") {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("name", file.name);

    if (productId) {
      formData.append("productId", productId);
    }

    if (route === "/api/uploads/image") {
      formData.append("scope", "products");
    }

    const response = await fetch(route, {
      method: "POST",
      body: formData,
    });

    const payload = (await response.json().catch(() => ({}))) as {
      url?: string;
      key?: string;
      error?: string;
      detail?: string;
    };

    const uploadedUrl = payload.url ?? (payload.key ? resolveMediaUrl(payload.key) : null);

    if (!response.ok || !uploadedUrl) {
      throw new Error(payload.error || payload.detail || "ატვირთვა ვერ შესრულდა.");
    }

    return uploadedUrl;
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setIsUploadingImage(true);

    try {
      const url = await uploadFile(file, "/api/uploads/image");
      updateItems([
        ...items,
        {
          id: crypto.randomUUID(),
          url,
          type: "image",
          position: items.length + 1,
        },
      ]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "სურათის ატვირთვა ვერ შესრულდა.");
    } finally {
      setIsUploadingImage(false);
      event.target.value = "";
    }
  }

  async function handleVideoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setIsUploadingVideo(true);

    try {
      const url = await uploadFile(file, "/api/uploads/video");
      updateItems([
        ...items,
        {
          id: crypto.randomUUID(),
          url,
          type: "video",
          position: items.length + 1,
        },
      ]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "ვიდეოს ატვირთვა ვერ შესრულდა.");
    } finally {
      setIsUploadingVideo(false);
      event.target.value = "";
    }
  }

  function handleAddVideoUrl() {
    const normalized = normalizeVideoMediaUrl(videoUrl);
    if (!normalized) {
      setError("ვიდეოს ბმული არასწორია. გამოიყენე YouTube ან პირდაპირი mp4 ბმული.");
      return;
    }

    updateItems([
      ...items,
      {
        id: crypto.randomUUID(),
        url: normalized,
        type: "video",
        position: items.length + 1,
      },
    ]);

    setVideoUrl("");
    setError(null);
  }

  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4">
      <div className="space-y-1">
        <h4 className="text-base font-semibold text-black">მედია გალერეა</h4>
        <p className="text-sm text-neutral-600">ატვირთე სურათები ან ვიდეოები და drag & drop-ით დაალაგე რიგი.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-black">
          სურათის ატვირთვა
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageUpload}
            className="mt-1 cursor-pointer"
            disabled={isUploadingImage}
          />
        </label>

        <label className="text-sm text-black">
          ვიდეოს ატვირთვა (mp4)
          <Input
            type="file"
            accept="video/mp4"
            onChange={handleVideoUpload}
            className="mt-1 cursor-pointer"
            disabled={isUploadingVideo}
          />
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
          placeholder="ვიდეო ბმული (YouTube ან mp4)"
        />
        <Button type="button" variant="outline-light" onClick={handleAddVideoUrl} className="shrink-0">
          <Upload size={16} />
          დამატება
        </Button>
      </div>

      {error ? <p className="text-sm text-black">{error}</p> : null}

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600">
          მედია ჯერ არ არის დამატებული.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item, index) => {
            const isVideo = item.type === "video";

            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragIndex === null || dragIndex === index) {
                    return;
                  }
                  updateItems(reorderItems(items, dragIndex, index));
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={cn(
                  "flex cursor-move items-center gap-3 rounded-lg border border-neutral-200 bg-white p-2",
                  dragIndex === index && "border-black",
                )}
              >
                <button type="button" className="inline-flex h-9 w-9 cursor-grab items-center justify-center text-neutral-500">
                  <GripVertical size={16} />
                </button>

                <div className="relative h-16 w-16 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                  {isVideo ? (
                    <div className="flex h-full w-full items-center justify-center bg-black/85 text-white">
                      <Play size={18} />
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveMediaUrl(item.url) ?? item.url} alt="მედია" className="h-full w-full object-cover" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-black">{item.url}</p>
                  <p className="mt-1 text-xs text-neutral-600">
                    პოზიცია #{item.position} · {isVideo ? "ვიდეო" : "სურათი"}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 text-neutral-700">
                    {isVideo ? <Video size={15} /> : <ImageIcon size={15} />}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateItems(items.filter((entry) => entry.id !== item.id))}
                    aria-label="მედიის წაშლა"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
