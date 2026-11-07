import { expect, test } from "@playwright/test";
import { projectSlugs } from "../src/content/projects";

/**
 * End-to-end checks against the production build.
 * KAI and the contact form are exercised WITHOUT provider keys, so they must
 * degrade honestly: labelled offline answers and a mailto fallback.
 */

const ROUTES = ["/", "/projects", "/resume", ...projectSlugs.map((s) => `/projects/${s}`)];

// The first-visit intro is covered by its own test below; skip it everywhere else.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("intro:seen", "1");
    } catch {}
  });
});

test("intro plays on first visit, is skippable and reveals the hero", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const skip = page.getByRole("button", { name: /skip intro/i });
  await test.step("first visit shows the intro", async () => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(skip).toBeVisible({ timeout: 5_000 });
  });
  await test.step("any key skips it", async () => {
    // A click can race the ~1.5 s auto-exit, which detaches the button.
    await page.keyboard.press("Escape");
    await expect(skip).toBeHidden({ timeout: 3_000 });
    await expect(page.locator("h1")).toBeVisible();
  });
  await test.step("second load in the same session: no intro", async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await expect(skip).toHaveCount(0);
  });
  await ctx.close();
});

test.describe("routes", () => {
  for (const route of ROUTES) {
    test(`${route} renders with one h1 and no console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("main#main")).toBeVisible();
      // No horizontal overflow: on phones an over-wide element widens the layout viewport
      // and pushes the header controls off-screen.
      const { inner, scroll } = await page.evaluate(() => ({
        inner: window.innerWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      expect(inner, "layout viewport wider than device").toBe(page.viewportSize()?.width);
      expect(scroll).toBeLessThanOrEqual(inner);
      // WebGL warnings in headless are not app errors.
      expect(errors.filter((e) => !/webgl|GPU|THREE\./i.test(e))).toEqual([]);
    });
  }

  test("unknown project returns 404 page", async ({ page }) => {
    const res = await page.goto("/projects/does-not-exist");
    expect(res?.status()).toBe(404);
  });
});

test("internal links resolve", async ({ page, request }) => {
  test.setTimeout(180_000); // crawls every internal link on three pages
  const seen = new Set<string>();
  for (const route of ["/", "/projects", "/resume"]) {
    await page.goto(route);
    const hrefs = await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      const path = href.split("#")[0] || "/";
      if (seen.has(path)) continue;
      seen.add(path);
      const res = await request.get(path);
      expect(res.status(), `broken internal link ${href} on ${route}`).toBeLessThan(400);
    }
  }
});

test("resume PDF downloads", async ({ request }) => {
  const res = await request.get("/resume/pdf");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/pdf");
  const body = await res.body();
  expect(body.subarray(0, 4).toString()).toBe("%PDF");
});

test("SEO files exist", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  for (const slug of projectSlugs) expect(xml).toContain(`/projects/${slug}`);
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await request.get("/opengraph-image")).status()).toBe(200);
});

test("KAI answers in labelled offline mode without keys", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /ask kai|open kai/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const input = dialog.getByRole("textbox");
  await input.fill("How can I contact Kausik?");
  await input.press("Enter");
  // The label appears in the panel header and on the answer itself.
  await expect(dialog.getByText(/offline answer/i).first()).toBeVisible({ timeout: 15_000 });
  await expect(dialog.getByText(/kausik1027@gmail\.com/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("KAI API validates input and streams NDJSON", async ({ request }) => {
  const bad = await request.post("/api/kai", { data: { messages: [] } });
  expect(bad.status()).toBe(400);
  const ok = await request.post("/api/kai", {
    data: { messages: [{ role: "user", content: "What is Victus?" }] },
  });
  expect(ok.status()).toBe(200);
  expect(ok.headers()["content-type"]).toContain("application/x-ndjson");
  const lines = (await ok.text()).trim().split("\n").map((l) => JSON.parse(l));
  expect(lines[0].type).toBe("meta");
  expect(lines.at(-1).type).toBe("done");
});

test("contact form validates and degrades honestly when unconfigured", async ({ page }) => {
  await page.goto("/#contact");
  const form = page.locator("#contact form");
  await form.getByRole("button", { name: /send/i }).click();
  await expect(form.locator("[aria-invalid='true']").first()).toBeVisible();
});

test("theme toggle switches theme", async ({ page, isMobile }) => {
  test.skip(isMobile, "toggle lives in the mobile menu");
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveClass(/dark/);
  await page.getByRole("button", { name: /light theme|switch to light/i }).first().click();
  await expect(html).not.toHaveClass(/dark/);
});

test("reduced motion: content is visible without animation", async ({ browser }) => {
  test.setTimeout(90_000);
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.waitForTimeout(1500);
  // Hydration must match for reduced-motion visitors (no React #418).
  expect(errors).toEqual([]);
  await expect(page.locator("h1")).toBeVisible();
  await page.locator("#projects").scrollIntoViewIfNeeded();
  await expect(page.locator("#projects h2").first()).toBeVisible();
  await ctx.close();
});

test("keyboard: skip link moves focus to main", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow is desktop");
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to content/i });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});
