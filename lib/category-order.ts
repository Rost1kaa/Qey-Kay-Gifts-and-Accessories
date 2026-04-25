import type { CategoryTreeNode } from "@/lib/types";

export const HANDMADE_CATEGORY_SLUG = "xelnaketi-suvenirebi-da-naxatebi";

const topLevelOrder = new Map([
  ["sakopatsxovrebo-nivtebi", 0],
  ["aqsesuarebi", 1],
  [HANDMADE_CATEGORY_SLUG, 2],
]);

const subcategoryOrder: Record<string, Map<string, number>> = {
  "sakopatsxovrebo-nivtebi": new Map([
    ["supra", 0],
    ["chika", 1],
  ]),
  aqsesuarebi: new Map([
    ["sharfi", 0],
    ["chanta", 1],
  ]),
};

function compareByName(aName: string, bName: string) {
  return aName.localeCompare(bName, "ka");
}

export function sortTopLevelCategories<T extends { slug: string; name_ka: string }>(categories: T[]) {
  return [...categories].sort((a, b) => {
    const aOrder = topLevelOrder.get(a.slug) ?? Number.MAX_SAFE_INTEGER;
    const bOrder = topLevelOrder.get(b.slug) ?? Number.MAX_SAFE_INTEGER;

    if (aOrder !== bOrder) {
      return aOrder - bOrder;
    }

    return compareByName(a.name_ka, b.name_ka);
  });
}

export function sortSubcategories<T extends { slug: string; name_ka: string }>(
  parentSlug: string,
  categories: T[],
) {
  const orderMap = subcategoryOrder[parentSlug];

  return [...categories].sort((a, b) => {
    const aOrder = orderMap?.get(a.slug) ?? Number.MAX_SAFE_INTEGER;
    const bOrder = orderMap?.get(b.slug) ?? Number.MAX_SAFE_INTEGER;

    if (aOrder !== bOrder) {
      return aOrder - bOrder;
    }

    return compareByName(a.name_ka, b.name_ka);
  });
}

export function normalizeCategoryTree(categories: CategoryTreeNode[]): CategoryTreeNode[] {
  return sortTopLevelCategories(categories).map((category) => ({
    ...category,
    children:
      category.slug === HANDMADE_CATEGORY_SLUG
        ? []
        : sortSubcategories(category.slug, category.children).map((child) => ({ ...child, children: [] })),
  }));
}

