// Regenerate src/content/media.ts from the capture/render manifests.
//
//   node scripts/assets/write-media.mjs
//
// Inputs: scripts/assets/out/screens.json (capture-screens.mjs), scripts/assets/out/art.json (render-art.mjs).
// Alt text lives here, next to the asset list, so it stays accurate when assets are regenerated.
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const screens = JSON.parse(await readFile(join(HERE, "out", "screens.json"), "utf8"));
const art = JSON.parse(await readFile(join(HERE, "out", "art.json"), "utf8"));

/** Screenshot order per project (best first) + alt text. Keyed `${slug}/${name}-${device}`. */
const SHOTS = {
  jansehat: {
    "role-picker-desktop": "JanSehat live sign-in screen on desktop: the JanSehat logo above four role cards (Patient, Asha Didi, Doctor, Pharmacist), an English language toggle and a “Create an account” link.",
    "role-picker-hindi-mobile": "JanSehat sign-in screen on mobile after switching the language toggle to Hindi: the role cards read रोगी, आशा दीदी, डॉक्टर and फार्मासिस्ट.",
    "role-picker-mobile": "JanSehat live sign-in screen on mobile: logo, “Choose your account type to continue” and four stacked role cards for Patient, Asha Didi, Doctor and Pharmacist.",
    "role-picker-hindi-desktop": "JanSehat sign-in screen on desktop with the interface switched to Hindi, showing the four role cards and the हिन्दी language toggle.",
  },
  tripsync: {
    "home-desktop": "TripSync live landing page on desktop: the headline “Pack Together, Travel Without Stress.”, Start a New Trip and Join with Code buttons, and feature cards for Real-Time Sync, Multiplayer Mode and Smart Categories.",
    "create-trip-desktop": "TripSync “Create a Trip” form on desktop with empty fields for trip title or destination, your name, start and end dates, and a Generate Trip Workspace button.",
    "home-mobile": "TripSync live landing page on mobile: the stacked headline, full-width Start a New Trip and Join with Code buttons, and the first feature card, Real-Time Sync.",
  },
  variomex: {
    "landing-desktop": "VariomeX UI prototype landing page on desktop: a DNA-helix logo, the tagline “Secure. Scalable. Sovereign.” and Enter Platform and Documentation buttons.",
    "sign-in-desktop": "VariomeX UI prototype sign-in screen on desktop: User, Research and Admin role tabs above an empty Patient Login form with email, password and a Connect Wallet option.",
    "landing-mobile": "VariomeX UI prototype landing page on mobile: DNA-helix logo, product name, tagline and the Enter Platform and Documentation buttons.",
  },
  "school-website": {
    "home-desktop": "Believers Church Residential School website hero on desktop: a photo of the campus building behind the school name, the line “Nurturing Confident, Compassionate, and Capable Leaders”, and Explore Academics, Virtual Tour and Apply Now buttons.",
    "features-desktop": "Believers Church Residential School website section “Why Students Choose BCRS” on desktop, with four cards: Academic Excellence, Character & Values, Co-Curricular Activities and Safe Environment.",
    "home-mobile": "Believers Church Residential School website hero on mobile: the school name over the campus photo with stacked Explore Academics, Virtual Tour and Apply Now buttons.",
  },
};

const COVER_ALT = {
  crowdshield: "Illustration: a venue crowd-density terrain glowing amber where people cluster, with flow lines streaming toward the gates and a bright cyan evacuation route skirting the densest zone to an exit beacon.",
  jansehat: "Illustration: a calm green heartbeat waveform sweeping across a dark scene above a mesh of connected village points, with a few clinic nodes ringed in light.",
  victus: "Illustration: a constellation of glassy compute-node clusters linked by arcing cyan connections, with bright packets travelling along the links over a faint floor grid.",
  "di-ugmt": "Illustration: Wi-Fi signal rings radiating from three access points over a translucent architectural floor plan, the violet heat field fading with distance and walls.",
  "devdocs-ai": "Illustration: stacked translucent document sheets on the left feed citation threads through a teal embedding cloud into a single luminous answer node on the right.",
  tripsync: "Illustration: golden route arcs rising from several points on a dotted planet horizon and converging on one glowing destination beacon.",
  "uber-clone": "Illustration: a night-time city grid of low dark blocks seen from above, with an ivory route tracing the streets from a cyan pickup marker to a lit drop-off beacon.",
  variomex: "Illustration: a pink-violet DNA double helix receding diagonally through haze, with a few base pairs highlighted in amber and cyan as variants.",
  "e-learning-platform": "Illustration: a rising path of frosted glass plates connected by a blue light trail, climbing toward a bright source with light shafts falling back across the steps.",
  "school-website": "Illustration: a receding colonnade of arches in teal dawn light, with light shafts falling through the arches toward a glowing doorway at the far end.",
};

const SITE = {
  "hero-poster": "Illustration: a vast computational sculpture suspended in a fog-filled observatory, a diagrid of brushed-metal struts and frosted glass cells around a glowing cyan core, ringed by armillary bands and laced with light filaments.",
  "chamber-about": "Illustration: looking up from inside the metal-and-glass lattice core, with struts converging overhead, glowing filaments and a faint warm lamp in the lower right.",
  "chamber-research": "Illustration: a violet topographic terrain of Wi-Fi signal strength with contour lines, rising to bright peaks where access-point beacons stand inside concentric rings.",
  "chamber-contact": "Illustration: hundreds of fine light filaments spiralling inward from scattered metal fragments to converge on a single luminous node above a faint floor grid.",
  "texture-brushed": "",
  "texture-topo": "",
};

const SLUGS = ["crowdshield", "jansehat", "victus", "di-ugmt", "devdocs-ai", "tripsync", "uber-clone", "variomex", "e-learning-platform", "school-website"];

const asset = (o) => {
  const out = { src: o.src, width: o.width, height: o.height, alt: o.alt, kind: o.kind };
  if (o.device) out.device = o.device;
  if (o.capturedFrom) out.capturedFrom = o.capturedFrom;
  if (o.capturedAt) out.capturedAt = o.capturedAt;
  if (o.blurDataURL) out.blurDataURL = o.blurDataURL;
  return out;
};

const projectMedia = {};
for (const slug of SLUGS) {
  const a = art[`cover-${slug}`];
  const pm = { screenshots: [], artwork: [] };
  if (a) pm.cover = asset({ ...a, kind: "artwork", alt: COVER_ALT[slug] });
  for (const [key, alt] of Object.entries(SHOTS[slug] || {})) {
    const s = screens.shots.find((x) => `${x.name}-${x.device}` === key && x.slug === slug);
    if (s) pm.screenshots.push(asset({ ...s, kind: "screenshot", alt }));
  }
  projectMedia[slug] = { cover: pm.cover, screenshots: pm.screenshots, artwork: pm.artwork };
  if (!pm.cover) delete projectMedia[slug].cover;
}
const siteArtwork = {};
for (const [id, alt] of Object.entries(SITE)) if (art[id]) siteArtwork[id] = asset({ ...art[id], kind: "artwork", alt });

// --- serialise as readable TS (unquoted identifier keys) ---
const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));
const ser = (v, ind = "") => {
  const nx = ind + "  ";
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => nx + ser(x, nx)).join(",\n")},\n${ind}]` : "[]";
  if (v && typeof v === "object") return `{\n${Object.entries(v).map(([k, x]) => `${nx}${key(k)}: ${ser(x, nx)}`).join(",\n")},\n${ind}}`;
  return JSON.stringify(v);
};

const src = `/**
 * Media manifest: every image/video asset used to present projects.
 *
 * Honesty rule: \`kind\` says what an asset IS.
 *  - "screenshot": a real capture of a deployed interface (URL + capture date recorded).
 *  - "artwork": an illustration rendered from this site's own procedural scenes. Never evidence of implementation.
 * Components must show a small "Live capture" / "Illustration" label from \`kind\`.
 *
 * Files live in /public/assets/** (optimised AVIF/WebP). Populated by scripts/assets/*.
 * GENERATED by scripts/assets/write-media.mjs (see docs/ASSETS.md). Edit alt text there, then re-run.
 */
export interface MediaAsset {
  /** Public path, e.g. "/assets/projects/tripsync/desktop.webp". */
  src: string;
  width: number;
  height: number;
  alt: string;
  kind: "screenshot" | "artwork";
  /** Device frame the asset was captured for. */
  device?: "desktop" | "tablet" | "mobile";
  /** For screenshots: the URL that was captured and when (ISO date). */
  capturedFrom?: string;
  capturedAt?: string;
  /** Tiny blurred placeholder (data URL) to avoid layout/colour flash. */
  blurDataURL?: string;
}

export interface ProjectMedia {
  /** Wide cinematic cover (artwork or screenshot) for showcase + case-study intro. */
  cover?: MediaAsset;
  /** Real interface captures, best first. */
  screenshots: MediaAsset[];
  /** Additional illustrations. */
  artwork: MediaAsset[];
}

/** Keyed by project slug. Missing slugs mean "no media yet": components must degrade gracefully. */
export const projectMedia: Record<string, ProjectMedia> = ${ser(projectMedia)};

/**
 * Site-wide atmospheric artwork (hero poster, chamber backdrops, textures). Keyed by id.
 * Textures are decorative tiles (texture-topo has a transparent background): empty alt, use as CSS backgrounds.
 */
export const siteArtwork: Record<string, MediaAsset> = ${ser(siteArtwork)};
`;
await writeFile(join(ROOT, "src", "content", "media.ts"), src);
console.log("wrote src/content/media.ts:", Object.keys(projectMedia).length, "projects,", Object.keys(siteArtwork).length, "site artworks");
