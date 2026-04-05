"use client";

import { useMemo, useRef, useState } from "react";

import { StaticPageRichText } from "@/components/content/static-page-content";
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

interface SelectionTransformResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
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

function applyHeading(value: string, start: number, end: number): SelectionTransformResult {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = value.indexOf("\n", end);
  const safeLineEnd = lineEnd === -1 ? value.length : lineEnd;
  const selectedLine = value.slice(lineStart, safeLineEnd).trim();
  const updatedLine = selectedLine.startsWith("## ") ? selectedLine : `## ${selectedLine.replace(/^#+\s*/, "")}`;

  const nextValue = `${value.slice(0, lineStart)}${updatedLine}${value.slice(safeLineEnd)}`;
  return {
    value: nextValue,
    selectionStart: lineStart,
    selectionEnd: lineStart + updatedLine.length,
  };
}

function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder: string,
): SelectionTransformResult {
  const selected = value.slice(start, end) || placeholder;
  const replacement = `${before}${selected}${after}`;
  const nextValue = `${value.slice(0, start)}${replacement}${value.slice(end)}`;
  const hasSelection = end > start;

  return {
    value: nextValue,
    selectionStart: start + before.length,
    selectionEnd: start + before.length + (hasSelection ? selected.length : placeholder.length),
  };
}

function insertText(value: string, start: number, end: number, text: string): SelectionTransformResult {
  const nextValue = `${value.slice(0, start)}${text}${value.slice(end)}`;
  const cursor = start + text.length;
  return {
    value: nextValue,
    selectionStart: cursor,
    selectionEnd: cursor,
  };
}

export function AdminStaticPagesManager({ initialPages }: AdminStaticPagesManagerProps) {
  const [pages, setPages] = useState(() => buildEditablePages(initialPages));
  const [activeSlug, setActiveSlug] = useState<StaticPageSlug>("about");
  const [title, setTitle] = useState(pages.about.title);
  const [content, setContent] = useState(pages.about.content);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activePage = pages[activeSlug];
  const pageList = useMemo(() => STATIC_PAGE_SLUGS.map((slug) => pages[slug]), [pages]);

  function switchPage(slug: StaticPageSlug) {
    setActiveSlug(slug);
    setTitle(pages[slug].title);
    setContent(pages[slug].content);
    setMessage(null);
    setError(null);
  }

  function applySelectionTransform(
    transform: (value: string, start: number, end: number) => SelectionTransformResult,
  ) {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const nextState = transform(content, textarea.selectionStart, textarea.selectionEnd);
    setContent(nextState.value);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextState.selectionStart, nextState.selectionEnd);
    });
  }

  async function handleSave() {
    setMessage(null);
    setError(null);

    if (!title.trim()) {
      setError("სათაური სავალდებულოა.");
      return;
    }

    if (!content.trim()) {
      setError("კონტენტი სავალდებულოა.");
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
          content: content.trim(),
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
          content: resolved.content,
          route: resolved.route,
          label: resolved.label,
          existsInDb: false,
        },
      }));
      setTitle(resolved.title);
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
        <h2 className="font-editorial text-2xl text-black">საინფორმაციო გვერდები</h2>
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
                  {page.slug}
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
              საჯარო გვერდი:{" "}
              <AppLink href={activePage.route} className="no-underline hover:underline">
                {activePage.route}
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

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                className="border border-neutral-200 text-sm"
                onClick={() => applySelectionTransform((value, start, end) => wrapSelection(value, start, end, "**", "**", "გამუქებული ტექსტი"))}
              >
                გამუქება
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="border border-neutral-200 text-sm"
                onClick={() => applySelectionTransform((value, start, end) => applyHeading(value, start, end))}
              >
                სათაური H2
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="border border-neutral-200 text-sm"
                onClick={() => applySelectionTransform((value, start, end) => insertText(value, start, end, "\n\n"))}
              >
                ახალი აბზაცი
              </Button>
            </div>

            <p className="text-xs leading-6 text-neutral-500">
              მონიშნე ტექსტი და გამოიყენე ღილაკები. `##` იქცევა სათაურად, `**ტექსტი**` კი გამუქდება.
            </p>
          </div>

          <label className="block space-y-1 text-sm text-black">
            <span>კონტენტი</span>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className={textareaClassName}
              rows={18}
            />
          </label>

          <div className="space-y-3 border-t border-neutral-100 pt-4">
            <h3 className="text-sm font-medium text-black">წინასწარი ნახვა</h3>
            <div className="border border-neutral-200 bg-neutral-50 p-4">
              <StaticPageRichText content={content} />
            </div>
          </div>

          {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
        </div>
      </section>
    </div>
  );
}
