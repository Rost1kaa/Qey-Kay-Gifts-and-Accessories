import type { MetadataRoute } from "next";

import { getRepository } from "@/lib/data/repository";

const BASE_URL = "https://qey.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/products`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/privacy-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/rules`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    const repository = getRepository();
    const [productSlugs, categories] = await Promise.all([
      repository.listProductSlugs(),
      repository.getCategories(),
    ]);

    const categoryRoutes: MetadataRoute.Sitemap = [];
    const categoriesById = new Map(categories.map((category) => [category.id, category]));

    categories.forEach((category) => {
      if (!category.parent_id) {
        categoryRoutes.push({
          url: `${BASE_URL}/category/${category.slug}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
        return;
      }

      const parent = categoriesById.get(category.parent_id);
      if (!parent) {
        return;
      }

      categoryRoutes.push({
        url: `${BASE_URL}/category/${parent.slug}/${category.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    });

    const productRoutes: MetadataRoute.Sitemap = productSlugs.map((entry) => ({
      url: `${BASE_URL}/products/${entry.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
