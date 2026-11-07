import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import manifest from "@/app/manifest";
import { projectSlugs, siteConfig } from "@/content";

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("includes every project case study", () => {
    expect(projectSlugs.length).toBeGreaterThan(0);
    for (const slug of projectSlugs) expect(urls).toContain(`${siteConfig.url}/projects/${slug}`);
  });

  it("includes the top-level pages on the canonical origin", () => {
    expect(urls).toEqual(
      expect.arrayContaining([`${siteConfig.url}/`, `${siteConfig.url}/projects`, `${siteConfig.url}/resume`]),
    );
    for (const url of urls) expect(url.startsWith(siteConfig.url)).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("does not fabricate lastModified dates", () => {
    for (const entry of entries) expect(entry.lastModified).toBeUndefined();
  });
});

describe("robots and manifest", () => {
  it("allows crawling, blocks the API and points at the sitemap", () => {
    const r = robots();
    expect(r.sitemap).toBe(`${siteConfig.url}/sitemap.xml`);
    expect(JSON.stringify(r.rules)).toContain("/api/");
  });

  it("uses the dark brand colours and a short name", () => {
    const m = manifest();
    expect(m.short_name).toBe("Kausik");
    expect(m.theme_color).toBe("#05070d");
    expect(m.background_color).toBe("#05070d");
  });
});
