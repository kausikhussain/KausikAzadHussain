// Render ORIGINAL procedural artwork (Canvas2D generator pages in ./art) headlessly and encode it.
//
//   node scripts/assets/render-art.mjs                 # everything
//   node scripts/assets/render-art.mjs hero-poster     # one or more ids
//   node scripts/assets/render-art.mjs --png <dir> id  # also keep the lossless PNG for review
//
// Output: public/assets/{site,projects/<slug>}/*.webp + scripts/assets/out/art.json
// Nothing here is AI-generated: every pixel comes from the seeded code in ./art.
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const OUT_JSON = join(HERE, "out", "art.json");

const COVER = { w: 2400, h: 1350 };
export const JOBS = [
  { id: "hero-poster", page: "site.html", ...COVER, out: "/assets/site/hero-poster.webp" },
  { id: "chamber-about", page: "site.html", ...COVER, out: "/assets/site/chamber-about.webp" },
  { id: "chamber-research", page: "site.html", ...COVER, out: "/assets/site/chamber-research.webp" },
  { id: "chamber-contact", page: "site.html", ...COVER, out: "/assets/site/chamber-contact.webp" },
  { id: "texture-brushed", page: "site.html", w: 1024, h: 1024, out: "/assets/site/texture-brushed.webp", q: 80 },
  { id: "texture-topo", page: "site.html", w: 1024, h: 1024, out: "/assets/site/texture-topo.webp", q: 88, alpha: true },
  ...["crowdshield", "jansehat", "victus", "di-ugmt", "devdocs-ai", "tripsync", "uber-clone", "variomex", "e-learning-platform", "school-website"].map(
    (slug) => ({ id: `cover-${slug}`, slug, page: "covers.html", piece: slug, ...COVER, out: `/assets/projects/${slug}/cover.webp` }),
  ),
];

const args = process.argv.slice(2);
let pngDir = null;
const pi = args.indexOf("--png");
if (pi >= 0) {
  pngDir = args[pi + 1];
  args.splice(pi, 2);
}
const ids = new Set(args);
const jobs = JOBS.filter((j) => !ids.size || ids.has(j.id));

let manifest = {};
try {
  manifest = JSON.parse(await readFile(OUT_JSON, "utf8"));
} catch {}

const browser = await chromium.launch();
for (const job of jobs) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  page.on("pageerror", (e) => console.log(`  [${job.id}] page error:`, e.message));
  page.on("console", (m) => console.log(`  [${job.id}]`, m.text()));
  const url = pathToFileURL(join(HERE, "art", job.page)).href + `?piece=${encodeURIComponent(job.piece || job.id)}&w=${job.w}&h=${job.h}`;
  const t0 = Date.now();
  // Heavy pieces can start in rAF before "load" fires; completion is signalled by window.__ART_DONE.
  await page.goto(url, { waitUntil: "commit", timeout: 120000 });
  await page.waitForFunction(() => window.__ART_DONE === true, null, { timeout: 900000, polling: 500 });
  const dataUrl = await page.evaluate(() => document.getElementById("art").toDataURL("image/png"));
  await page.close();
  const png = Buffer.from(dataUrl.split(",")[1], "base64");
  if (pngDir) {
    await mkdir(pngDir, { recursive: true });
    await writeFile(join(pngDir, `${job.id}.png`), png);
  }
  const webp = await sharp(png)
    .resize({ width: Math.min(job.w, 2400), withoutEnlargement: true })
    .webp({ quality: job.q ?? 82, effort: 6, alphaQuality: 90, smartSubsample: true })
    .toBuffer();
  const file = join(ROOT, "public", job.out);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, webp);
  const meta = await sharp(webp).metadata();
  const blur = await sharp(png).resize({ width: 16 }).webp({ quality: 45 }).toBuffer();
  manifest[job.id] = {
    id: job.id,
    slug: job.slug,
    src: job.out,
    width: meta.width,
    height: meta.height,
    bytes: webp.length,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
    generator: `scripts/assets/art/${job.page}?piece=${job.piece || job.id}`,
    renderedAt: new Date().toISOString(),
  };
  console.log(`ok  ${job.out}  ${meta.width}x${meta.height}  ${Math.round(webp.length / 1024)}KB  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
await browser.close();
await mkdir(dirname(OUT_JSON), { recursive: true });
await writeFile(OUT_JSON, JSON.stringify(manifest, null, 2));
