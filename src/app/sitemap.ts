import type { MetadataRoute } from "next";
import { projects, siteConfig } from "@/content";

/**
 * Static sitemap built from content. No `lastModified`: computing it from the clock would make
 * every build claim every page changed, which is noise for crawlers.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url;
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/projects`, changeFrequency: "monthly", priority: 0.9 },
    ...projects.map((project) => ({
      url: `${base}/projects/${project.slug}`,
      changeFrequency: "monthly" as const,
      priority: project.featured ? 0.8 : 0.6,
    })),
    { url: `${base}/resume`, changeFrequency: "monthly", priority: 0.7 },
  ];
}
