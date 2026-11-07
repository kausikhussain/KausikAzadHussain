import { expect, test } from "@playwright/test";

/**
 * Visual regression baselines (Playwright `toHaveScreenshot`).
 * Deterministic by construction: reduced motion (static lattice, no reveals),
 * the intro skipped, live/dynamic regions masked.
 *
 * Update baselines intentionally with: npx playwright test e2e/visual-regression.spec.ts --update-snapshots
 */
test.use({ contextOptions: { reducedMotion: "reduce" } });

const SHOTS: { name: string; path: string; fullPage?: boolean }[] = [
  { name: "home-hero", path: "/" },
  { name: "projects-index", path: "/projects" },
  { name: "case-study-crowdshield", path: "/projects/crowdshield" },
  { name: "case-study-di-ugmt", path: "/projects/di-ugmt" },
  { name: "resume", path: "/resume" },
  { name: "not-found", path: "/projects/unknown-project" },
];

for (const shot of SHOTS) {
  test(`visual: ${shot.name}`, async ({ page }) => {
    await page.addInitScript(() => {
      try {
        sessionStorage.setItem("intro:seen", "1");
      } catch {}
    });
    await page.goto(shot.path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await expect(page).toHaveScreenshot(`${shot.name}.png`, {
      fullPage: shot.fullPage ?? false,
      mask: [page.locator("canvas"), page.locator("[data-visual-live]"), page.locator("[data-github-live]")],
    });
  });
}
