import type { MetadataRoute } from "next";
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { SITE_URL } from "@/lib/seo";

function parseFrontmatterDate(value: unknown, fallbackPath: string): Date {
  if (typeof value === "string") {
    const [day, month, year] = value.split("-").map(Number);
    if (day && month && year) {
      return new Date(Date.UTC(year, month - 1, day));
    }
  }

  return fs.statSync(fallbackPath).mtime;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const articlesPath = path.join(process.cwd(), "articles");

  const articleEntries = fs
    .readdirSync(articlesPath)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const slug = file.replace(/\.md$/, "");
      const fullPath = path.join(articlesPath, file);
      const { data } = matter(fs.readFileSync(fullPath, "utf8"));
      const lastModified = parseFrontmatterDate(data.date, fullPath);

      return {
        url: `${SITE_URL}/${slug}`,
        lastModified,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      };
    })
    .sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());

  const latestArticleDate = articleEntries[0]?.lastModified ?? new Date("2026-02-02T00:00:00Z");

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/services/custom-video-platform`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/services/web-design-and-development`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/services/business-automation`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pricing`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/services/custom-video-platform/release-notes`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/about-us`,
      lastModified: latestArticleDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: latestArticleDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified: new Date("2026-02-02T00:00:00Z"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/attribution`,
      lastModified: new Date("2026-02-02T00:00:00Z"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  return [...staticRoutes, ...articleEntries];
}
