import { test } from "@playwright/test";

/**
 * Visual QA capture (not an assertion suite). Enable with SCREENSHOTS_DIR=<abs path>.
 * Captures viewport-sized frames down each page so motion has settled per frame.
 */
const OUT = process.env.SCREENSHOTS_DIR;
const PAGES = (process.env.SCREENSHOT_PAGES ?? "/,/projects,/projects/crowdshield,/projects/di-ugmt,/resume").split(",");

test.describe("visual capture", () => {
  test.skip(!OUT, "set SCREENSHOTS_DIR to capture");

  for (const theme of ["dark", "light"] as const) {
    for (const route of PAGES) {
      test(`${theme} ${route}`, async ({ page }, info) => {
        await page.addInitScript((t) => {
          try {
            localStorage.setItem("theme", t);
          } catch {}
        }, theme);
        await page.goto(route, { waitUntil: "networkidle" });
        await page.waitForTimeout(1800);
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        const vh = page.viewportSize()?.height ?? 900;
        const name = `${info.project.name}-${theme}-${route.replace(/\//g, "_") || "home"}`;
        const frames = Math.min(Math.ceil(height / vh), 14);
        for (let i = 0; i < frames; i++) {
          await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior }), i * vh);
          await page.waitForTimeout(900);
          await page.screenshot({ path: `${OUT}/${name}-${String(i).padStart(2, "0")}.png` });
        }
      });
    }
  }
});
