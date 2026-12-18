import type { MetadataRoute } from "next";
import { getCategories } from "@/lib/categories";
import { many } from "@/lib/db";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();

  const [categories, articles] = await Promise.all([
    getCategories(),
    many<{ slug: string; updatedAt: Date | string }>(
      `SELECT slug, updated_at AS "updatedAt"
       FROM articles
       WHERE status = 'PUBLISHED'
         AND published_at IS NOT NULL
         AND published_at <= NOW()
       ORDER BY published_at DESC
       LIMIT 5000`,
    ),
  ]);

  const now = new Date();

  return [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${base}/latest`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${base}/search`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.4,
    },
    ...categories.map((category) => ({
      url: `${base}/category/${category.slug}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
    ...articles.map((article) => ({
      url: `${base}/article/${article.slug}`,
      lastModified: new Date(article.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
