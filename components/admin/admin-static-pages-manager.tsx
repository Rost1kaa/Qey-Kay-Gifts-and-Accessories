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
  content: string;
  route: string;
  label: string;
  existsInDb: boolean;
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
  const [content, setContent] = useState(pages.about.content);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const activePage = pages[activeSlug];
  const pageList = useMemo(() => STATIC_PAGE_SLUGS.map((slug) => pages[slug]), [pages]);

  function switchPage(slug: StaticPageSlug) {
    setActiveSlug(slug);
    setTitle(pages[slug].title);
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
          content,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        page?: StaticPage;
      };

      if (!response.ok || !payload.page) {
        setError(payload.error || "გვერდის შენახვა ვერ შესრულდა.");
        return;
      }

      const resolved = resolveStaticPageContent(activeSlug, payload.page);
      setPages((current) => ({
        ...current,
        [activeSlug]: {
          slug: activeSlug,
          title: resolved.title,
          content: resolved.content,
          route: resolved.route,
          label: resolved.label,
          existsInDb: true,
        },
      }));
      setTitle(resolved.title);
      setContent(resolved.content);
      setMessage("ცვლილება შენახულია.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "გვერდის შენახვა ვერ შესრულდა.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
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
                  "w-full border px-4 py-3 text-left transition-colors",
                  active
                    ? "border-black bg-black text-white"
                    : "border-neutral-200 bg-white text-black hover:bg-neutral-100",
                )}
              >
                <span className="block text-sm font-medium">{page.label}</span>
                <span className={cn("mt-1 block text-xs", active ? "text-white/75" : "text-neutral-500")}>
                  {page.existsInDb ? "შენახული კონტენტი" : "გამოიყენება საწყისი ტექსტი"}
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
              <AppLink href={activePage.route} className="no-underline hover:underline">
                {activePage.route}
              </AppLink>
            </p>
          </div>

          <Button type="button" variant="primary" onClick={() => void handleSave()} disabled={isSaving}>
            {isSaving ? "ინახება..." : "შენახვა"}
          </Button>
        </div>

        <div className="mt-4 space-y-4">
          <label className="block space-y-1 text-sm text-black">
            <span>სათაური</span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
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
