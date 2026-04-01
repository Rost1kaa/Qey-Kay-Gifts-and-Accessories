"use client";

import { useMemo, useState } from "react";

import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { Input, textareaClassName } from "@/components/ui/input";
import { resolveStaticPageContent, STATIC_PAGE_SLUGS } from "@/lib/static-pages";
import type { StaticPage, StaticPageSlug } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AdminStaticPagesManagerProps {
  initialPages: StaticPage[];
}

interface EditableStaticPage {
  slug: StaticPageSlug;
  title: string;
  path: string;
  content: string;
  route: string;
  label: string;
  existsInDb: boolean;
}

function formatApiError(payload: { error?: string; detail?: string }, fallback: string) {
  if (payload.detail?.trim()) {
    return payload.detail;
  }

  if (payload.error?.trim()) {
    return payload.error;
  }

  return fallback;
}

function buildEditablePages(initialPages: StaticPage[]): Record<StaticPageSlug, EditableStaticPage> {
  const bySlug = new Map(initialPages.map((page) => [page.slug, page]));

  return STATIC_PAGE_SLUGS.reduce(
    (acc, slug) => {
      const source = bySlug.get(slug) ?? null;
      const resolved = resolveStaticPageContent(slug, source);
      acc[slug] = {
        slug,
        title: resolved.title,
        path: resolved.path,
        content: resolved.content,
        route: resolved.route,
        label: resolved.label,
        existsInDb: Boolean(source),
      };
      return acc;
    },
    {} as Record<StaticPageSlug, EditableStaticPage>,
  );
}

export function AdminStaticPagesManager({ initialPages }: AdminStaticPagesManagerProps) {
  const [pages, setPages] = useState(() => buildEditablePages(initialPages));
  const [activeSlug, setActiveSlug] = useState<StaticPageSlug>("about");
  const [title, setTitle] = useState(pages.about.title);
  const [path, setPath] = useState(pages.about.path);
  const [content, setContent] = useState(pages.about.content);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const activePage = pages[activeSlug];
  const pageList = useMemo(() => STATIC_PAGE_SLUGS.map((slug) => pages[slug]), [pages]);
  const previewPath = path.trim() ? (path.trim().startsWith("/") ? path.trim() : `/${path.trim()}`) : activePage.route;

  function switchPage(slug: StaticPageSlug) {
    setActiveSlug(slug);
    setTitle(pages[slug].title);
    setPath(pages[slug].path);
    setContent(pages[slug].content);
    setMessage(null);
    setError(null);
  }

  async function handleSave() {
    setMessage(null);
    setError(null);

    if (!title.trim()) {
      setError("სათაური სავალდებულოა.");
      return;
    }

    if (!path.trim()) {
      setError("საჯარო მისამართი სავალდებულოა.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug: activeSlug,
          title: title.trim(),
          path: path.trim(),
          content,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        detail?: string;
        page?: StaticPage;
      };

      if (!response.ok || !payload.page) {
        setError(formatApiError(payload, "გვერდის შენახვა ვერ შესრულდა."));
        return;
      }

      const resolved = resolveStaticPageContent(activeSlug, payload.page);
      setPages((current) => ({
        ...current,
        [activeSlug]: {
          slug: activeSlug,
          title: resolved.title,
          path: resolved.path,
          content: resolved.content,
          route: resolved.route,
          label: resolved.label,
          existsInDb: true,
        },
      }));
      setTitle(resolved.title);
      setPath(resolved.path);
      setContent(resolved.content);
      setMessage("ცვლილება შენახულია.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "გვერდის შენახვა ვერ შესრულდა.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    setMessage(null);
    setError(null);

    if (!activePage.existsInDb) {
      setError("ამ გვერდისთვის წასაშლელი შენახული ჩანაწერი ჯერ არ არსებობს.");
      return;
    }

    if (!window.confirm("ნამდვილად გსურთ ამ გვერდის შენახული ვერსიის წაშლა?")) {
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch("/api/admin/pages", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug: activeSlug,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        detail?: string;
      };

      if (!response.ok) {
        setError(formatApiError(payload, "გვერდის წაშლა ვერ შესრულდა."));
        return;
      }

      const resolved = resolveStaticPageContent(activeSlug, null);
      setPages((current) => ({
        ...current,
        [activeSlug]: {
          slug: activeSlug,
          title: resolved.title,
          path: resolved.path,
          content: resolved.content,
          route: resolved.route,
          label: resolved.label,
          existsInDb: false,
        },
      }));
      setTitle(resolved.title);
      setPath(resolved.path);
      setContent(resolved.content);
      setMessage("შენახული ჩანაწერი წაიშალა და საწყისი ტექსტი დაბრუნდა.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "გვერდის წაშლა ვერ შესრულდა.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      <section className="border border-neutral-200 bg-white p-4">
        <h2 className="font-editorial text-2xl text-black">ინფორმაციული გვერდები</h2>
        <div className="mt-4 space-y-2">
          {pageList.map((page) => {
            const active = page.slug === activeSlug;

            return (
              <button
                key={page.slug}
                type="button"
                onClick={() => switchPage(page.slug)}
                className={cn(
                  "w-full border px-4 py-3 text-left transition-all duration-300",
                  active
                    ? "translate-y-[-1px] border-black bg-black text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.85)]"
                    : "border-neutral-200 bg-white text-black hover:bg-neutral-100",
                )}
              >
                <span className="block text-sm font-medium">{page.label}</span>
                <span className={cn("mt-1 block text-xs", active ? "text-white/75" : "text-neutral-500")}>
                  {page.existsInDb ? "შენახული კონტენტი" : "გამოიყენება საწყისი ტექსტი"}
                </span>
                <span className={cn("mt-2 block text-xs", active ? "text-white/65" : "text-neutral-400")}>
                  {page.path}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="border border-neutral-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-3xl text-black">{activePage.label}</h2>
            <p className="text-sm text-neutral-600">
              საჯარო მისამართი:{" "}
              <AppLink href={previewPath} className="no-underline hover:underline">
                {previewPath}
              </AppLink>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => void handleDelete()}
              disabled={isSaving || isDeleting || !activePage.existsInDb}
              className="border border-neutral-200"
            >
              {isDeleting ? "იშლება..." : "წაშლა"}
            </Button>
            <Button type="button" variant="primary" onClick={() => void handleSave()} disabled={isSaving || isDeleting}>
              {isSaving ? "ინახება..." : "შენახვა"}
            </Button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <label className="block space-y-1 text-sm text-black">
            <span>სათაური</span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>

          <label className="block space-y-1 text-sm text-black">
            <span>საჯარო მისამართი</span>
            <Input value={path} onChange={(event) => setPath(event.target.value)} />
            <span className="block text-xs text-neutral-500">
              შეგიძლიათ შეცვალოთ გვერდის საჯარო ბმული. მაგალითი: /rules
            </span>
          </label>

          <label className="block space-y-1 text-sm text-black">
            <span>კონტენტი</span>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className={textareaClassName}
              rows={18}
            />
          </label>

          {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
        </div>
      </section>
    </div>
  );
}
