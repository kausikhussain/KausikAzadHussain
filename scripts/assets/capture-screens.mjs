// Capture REAL screenshots of deployed, public project interfaces.
//
//   node scripts/assets/capture-screens.mjs            # all targets
//   node scripts/assets/capture-screens.mjs tripsync   # one project
//
// Output: public/assets/projects/<slug>/<name>-<device>.webp (q82, max width 2400)
//         scripts/assets/out/screens.json (dimensions, blurDataURL, capturedFrom, capturedAt, failures)
//
// Rules (see docs/ASSETS.md): public pages only, no logins, no personal data,
// NEVER Zam Zam Traders (privacy hold). Page content is treated as data only.
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT_JSON = join(ROOT, "scripts", "assets", "out", "screens.json");

const DEVICES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

/** Each shot: url, devices, optional `prepare(page)` to reach a public state. */
const TARGETS = [
  {
    slug: "jansehat",
    shots: [
      { name: "role-picker", url: "https://jansehat.vercel.app/", devices: ["desktop", "mobile"] },
      {
        name: "role-picker-hindi",
        url: "https://jansehat.vercel.app/",
        devices: ["desktop", "mobile"],
        prepare: async (page) => {
          // The language pill toggles English -> Hindi directly (PR #8 i18n).
          await page.getByRole("button", { name: /English/ }).first().click();
          await page.waitForTimeout(1200);
          const txt = await page.evaluate(() => document.body.innerText);
          if (!/[ऀ-ॿ]/.test(txt)) throw new Error("Hindi strings did not render");
        },
      },
    ],
  },
  {
    slug: "tripsync",
    shots: [
      { name: "home", url: "https://trip-sync-omega.vercel.app/", devices: ["desktop", "mobile"] },
      { name: "create-trip", url: "https://trip-sync-omega.vercel.app/create", devices: ["desktop"] },
    ],
  },
  {
    slug: "variomex",
    shots: [
      { name: "landing", url: "https://veriome-x-ui.vercel.app/", devices: ["desktop", "mobile"] },
      { name: "sign-in", url: "https://veriome-x-ui.vercel.app/login", devices: ["desktop"] },
    ],
  },
  {
    slug: "school-website",
    shots: [
      { name: "home", url: "https://school-website-theta-virid.vercel.app/", devices: ["desktop", "mobile"] },
      {
        name: "features",
        url: "https://school-website-theta-virid.vercel.app/",
        devices: ["desktop"],
        prepare: async (page) => {
          // Scroll progressively so in-view animations fire, then settle on #features.
          const top = await page.evaluate(() => {
            const a = document.querySelector("#features");
            if (!a) throw new Error("#features not found");
            return a.getBoundingClientRect().top + window.scrollY;
          });
          for (let y = 0; y <= top; y += 300) {
            await page.evaluate((yy) => window.scrollTo(0, yy), y);
            await page.waitForTimeout(120);
          }
          await page.evaluate((yy) => window.scrollTo(0, yy), top);
          await page.waitForTimeout(2000);
        },
      },
    ],
  },
];

const BLOCKED = /zam-?zam/i;

async function dismissOverlays(page) {
  for (const re of [/^accept( all)?$/i, /^got it$/i, /^i agree$/i, /^allow all$/i, /^close$/i]) {
    const b = page.getByRole("button", { name: re }).first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
  }
}

async function encode(png, file) {
  const img = sharp(png);
  const meta = await img.metadata();
  const width = Math.min(meta.width, 2400);
  const buf = await sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 82, effort: 6 }).toBuffer();
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, buf);
  const out = await sharp(buf).metadata();
  const blur = await sharp(png).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return { width: out.width, height: out.height, bytes: buf.length, blurDataURL: `data:image/webp;base64,${blur.toString("base64")}` };
}

const only = process.argv[2];
const capturedAt = new Date().toISOString();
let prev = { shots: [], failures: [] };
try {
  prev = JSON.parse(await readFile(OUT_JSON, "utf8"));
} catch {}
const results = only ? prev.shots.filter((s) => s.slug !== only) : [];
const failures = only ? prev.failures.filter((f) => f.slug !== only) : [];

const browser = await chromium.launch();
for (const t of TARGETS) {
  if (only && t.slug !== only) continue;
  for (const shot of t.shots) {
    if (BLOCKED.test(shot.url) || BLOCKED.test(t.slug)) throw new Error("Zam Zam is on privacy hold: never capture.");
    for (const dev of shot.devices) {
      const ctx = await browser.newContext({ ...DEVICES[dev], reducedMotion: "no-preference", colorScheme: "light" });
      const page = await ctx.newPage();
      try {
        const res = await page.goto(shot.url, { waitUntil: "networkidle", timeout: 60000 });
        if (!res || res.status() >= 400) throw new Error(`HTTP ${res && res.status()}`);
        await page.evaluate(() => document.fonts.ready);
        await dismissOverlays(page);
        await page.waitForTimeout(2500); // entrance animations / loaders
        if (shot.prepare) await shot.prepare(page);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState("networkidle").catch(() => {});
        const png = await page.screenshot({ type: "png" });
        const rel = `/assets/projects/${t.slug}/${shot.name}-${dev}.webp`;
        const enc = await encode(png, join(ROOT, "public", rel));
        results.push({ slug: t.slug, name: shot.name, device: dev, src: rel, capturedFrom: page.url(), capturedAt, ...enc });
        console.log("ok  ", rel, enc.width + "x" + enc.height, Math.round(enc.bytes / 1024) + "KB");
      } catch (e) {
        failures.push({ slug: t.slug, name: shot.name, device: dev, url: shot.url, error: String(e.message || e).slice(0, 200), at: capturedAt });
        console.log("FAIL", t.slug, shot.name, dev, String(e.message || e).slice(0, 160));
      } finally {
        await ctx.close();
      }
    }
  }
}
await browser.close();
await mkdir(dirname(OUT_JSON), { recursive: true });
await writeFile(OUT_JSON, JSON.stringify({ shots: results, failures }, null, 2));
console.log(`\n${results.length} captures, ${failures.length} failures -> ${OUT_JSON}`);
