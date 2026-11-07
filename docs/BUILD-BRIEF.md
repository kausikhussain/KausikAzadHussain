# Build brief: SK Kausik Hussain portfolio

This is the shared spec for every engineer working on this repo in parallel. Read all of it before writing code.
Owners must stay inside their own files. Cross-owner integration happens only through the **contracts** below.

## 1. Stack (already installed; do NOT run `npm install`)
- Next.js **16.4.5** (App Router, Turbopack, `cacheComponents: true`), React 19.3, TypeScript strict, Tailwind CSS v4 (tokens in `src/app/globals.css`).
- shadcn/ui on **Base UI** (`@base-ui/react`, not Radix). Components already in `src/components/ui/`: button, input, textarea, label, sheet, tooltip, badge, tabs, separator, dialog. Read the file before using one: Base UI APIs differ from Radix (e.g. `render` prop instead of `asChild`).
- `motion` (import from `motion/react`) is the ONLY animation library. There is no GSAP and no Lenis. Use native scroll.
- 3D: `three`, `@react-three/fiber` v9, `@react-three/drei` v10.
- `next-themes`, `zod` v4, `lucide-react`, `@react-pdf/renderer`, `cn` (via `@/lib/utils`).
- Tests: Vitest + Testing Library (jsdom) in `tests/**`, setup in `tests/setup.ts`. Playwright in `e2e/**`.
- If you believe you need a new package, do not install it. Find another way or note it in your final report.

### Next 16 rules (read `node_modules/next/dist/docs/` when unsure)
- `params` / `searchParams` are **Promises**: `const { slug } = await params`. Use `PageProps<"/projects/[slug]">` / `LayoutProps` global helper types.
- With `cacheComponents`, anything reading request data (`headers()`, `cookies()`, `searchParams`) must sit under `<Suspense>` or the build fails. Prefer static pages and do filtering client-side.
- Do **not** export `runtime` from any route. Route handlers that read `request` are dynamic automatically.
- `next/dynamic` with `{ ssr: false }` only works inside a `"use client"` file.
- Metadata: `export const metadata` / `generateMetadata`; file conventions `sitemap.ts`, `robots.ts`, `manifest.ts`, `opengraph-image.tsx` (`ImageResponse` from `next/og`).

## 2. Content is the single source of truth
- All facts come from `@/content` (`src/content/*`). Never hard-code names, dates, metrics, links or project claims in components.
- Types: `src/content/types.ts`. Project slugs: `crowdshield`, `jansehat`, `victus`, `di-ugmt`, `tripsync`, `uber-clone`, `e-learning-platform`, `zam-zam-traders`, `school-website`.
- Helpers: `projects`, `getProject(slug)`, `featuredProjects`, `projectSlugs`, `categoryLabels`, `statusLabels`, `profile`, `skillClusters`, `siteConfig`, `navItems`, `kaiCopy`.
- Verified evidence: `docs/research/verified-facts.json` (raw research), `docs/research/summary.txt` (digest).

### Honesty rules (non-negotiable)
1. No fabricated metrics, users, testimonials, performance numbers, accuracy figures or deployment claims.
2. Every feature has a status (`implemented` | `simulated` | `prototype` | `planned`). The UI must render that status visibly wherever features are listed.
3. Team projects must say so. Describe Kausik's **own** contribution precisely (see the research).
4. DI-UGMT is an **unpublished, lead-authored IEEE-format manuscript**. Never say published, accepted or "IEEE paper". Show no result numbers.
5. Illustrative visuals must be captioned as illustrative.
6. The phone number stays private. The public email is `profile.email`.

## 3. Design system ("Signal → System")
- Dark-first: `bg-background` (#05070d), ivory `text-foreground`, `text-muted-foreground`, `text-ink-soft`. Accent: `text-signal` / `bg-signal` (cyan) and `signal-2` (electric blue), with `text-signal-ink` on signal backgrounds. Lines: `border-hairline`. Surfaces: `bg-surface`, `bg-surface-2`, `bg-card`. Status colours: `text-success`, `text-warning`, `text-planned`. Light theme is automatic via tokens; never hard-code hex in components except per-project `project.accent`.
- Type: `.display` (Instrument Serif, editorial headlines; use *italic* for one emphasised word), `font-sans` (Geist) for body, `.label-mono` (Geist Mono uppercase, tracked) for technical labels and indices like `03 / PROJECTS`.
- Layout: `.container-x` for page width. Generous whitespace. Hairline borders (`border-hairline`), radius `rounded-xl`/`rounded-2xl`. Use `.glass` only on floating chrome (header, KAI, popovers). Use `.hairline-grid` sparingly as a technical backdrop.
- Glow: very controlled (`shadow-[var(--glow)]` on at most one hero element per view). No neon, no rainbow gradients, no gradient-card spam.
- Motion: reuse `src/components/motion/reveal.tsx` (`Reveal`, `RevealGroup`, `RevealItem`, `RevealText`, `EASE_OUT_EXPO`, `DURATION`). Durations of 0.35–1.1s, ease-out-expo. No scroll hijacking, no infinite loops on large elements. Every animated component must honour `useReducedMotion()` (render the final state). Animate only `transform` and `opacity` in loops.
- Section shell: `src/components/layout/section.tsx` (`<Section id index eyebrow title intro>`).
- Capabilities: `useCapabilities()` from `src/lib/hooks/use-capabilities.ts` (`allow3D`, `compact`, `coarsePointer`, `reducedMotion`, `lowPower`, `ready`).
- Accessibility: semantic landmarks and headings (one `h1` per page), visible focus (global `:focus-visible` already styled), every interactive element keyboard-operable, `aria-*` on custom widgets, decorative SVG/3D marked `aria-hidden`, colour contrast AA on both themes, touch targets ≥ 40px.
- Mobile-first: design the 360px layout intentionally. It should not just be a shrunken desktop.

## 4. Page map
```
/                      Hero → About → Expertise → Featured Projects → Research → Achievements → Journey → KAI → Contact
/projects              All projects, filterable by category (client-side filter, static page)
/projects/[slug]       Case study (generateStaticParams over projectSlugs)
/resume                Web resume rendered from content + "Download PDF"
/resume/pdf            GET → application/pdf generated from content (no phone number)
/api/kai               POST → KAI streaming answer
/api/contact           POST → contact form submission
sitemap.xml robots.txt manifest.webmanifest opengraph-image
```
Section ids on `/` (used by nav, scene choreography and tests): `hero`, `about`, `expertise`, `projects`, `research`, `achievements`, `journey`, `kai`, `contact`.

## 5. Integration contracts (exact paths and exports)

### Layout (already written: `src/app/layout.tsx`)
Imports these. Owners must export exactly these names:
- `@/components/layout/site-header` → `export function SiteHeader()`
- `@/components/layout/site-footer` → `export function SiteFooter()`
- `@/components/scene/scene-root` → `export function SceneRoot()`: fixed full-viewport background canvas, lazy-loaded, with a static fallback.
- `@/components/kai/kai-context` → `export function KaiProvider({children})`, `export function useKai(): KaiApi`
- `@/components/kai/kai-root` → `export function KaiRoot()`: floating launcher + chat panel.
- `@/lib/seo` → `personJsonLd()`, `projectJsonLd(project)` (already written)

### KAI client API (`@/components/kai/kai-context`)
```ts
export interface KaiApi {
  isOpen: boolean;
  open(): void;
  close(): void;
  toggle(): void;
  /** Opens the panel and immediately sends `question`. `projectSlug` scopes retrieval to that case study. */
  ask(question: string, opts?: { projectSlug?: string }): void;
}
```
- `@/components/kai/ask-kai-button` → `export function AskKaiButton(props: { projectSlug: string; projectTitle: string; className?: string })`: a button labelled "Ask KAI about this project" that calls `ask(...)` with the project's first `kaiPrompts` entry (or `Explain ${projectTitle}`) and the slug.

### KAI wire protocol (`POST /api/kai`)
Request JSON:
```ts
{ messages: { role: "user" | "assistant"; content: string }[]; projectSlug?: string }
```
- The last message must be `user`. Max 12 messages, each max 1,000 chars (user) / 4,000 chars (assistant). Validate with zod and return 400 on failure.

Response: `200`, `Content-Type: application/x-ndjson; charset=utf-8`, one JSON object per line:
```ts
{ type: "meta"; mode: "llm" | "fallback"; provider?: "gemini" | "openai"; sources: { title: string; href: string }[] }
{ type: "delta"; text: string }        // many
{ type: "done" }
{ type: "error"; message: string }    // stream-level failure after headers were sent
```
- `mode: "fallback"` means no LLM key is configured or the provider failed. The answer comes from the local FAQ/retrieval, and the UI must visibly label it "Offline answer · not AI-generated".
- Non-stream errors: `400` (validation), `429` (rate limit, with `Retry-After` header and JSON `{ error }`), `500`.
- Links inside answers use markdown `[label](/projects/slug)` or absolute https URLs. The UI renders a safe markdown subset (paragraphs, **bold**, *italic*, `code`, lists, links). There is no raw HTML.

### Project UI primitives (owner: case-study builder, `src/components/projects/`)
- `status-badge.tsx` → `export function StatusBadge({ status }: { status: FeatureStatus })` and `export function ProjectStatusPill({ project }: { project: Project })`
- `project-card.tsx` → `export function ProjectCard({ project, index, variant }: { project: Project; index: number; variant?: "feature" | "compact" })`: a tilt card linking to `/projects/[slug]`. Hover tilt only on fine pointers; no tilt with reduced motion.
- `project-filter.tsx` → `export function ProjectFilter({ projects }: { projects: Project[] })`: client component with category chips (`role="group"`, `aria-pressed`) and an animated grid of `ProjectCard`s. Includes an empty state.
- `architecture-diagram.tsx` → `export function ArchitectureDiagram({ architecture, accent }: { architecture: Architecture; accent: string })`: animated SVG drawn from data (edges draw in, `stream` edges show moving dashes), with an accessible text alternative listing nodes and connections.

### Project visuals (owner: visuals builder, `src/components/projects/visuals/`)
- `index.tsx` → `export function ProjectVisual({ visual, accent, className }: { visual: ProjectVisual; accent: string; className?: string })` switches to one component per `ProjectVisual` value: `crowd-map`, `distributed-nodes`, `telemed-flow`, `research-figure`, `realtime-sync`, `ride-dispatch`, `lms-roles`, `storefront`, `site-sections`.
- Each visual is a lightweight, self-contained animated SVG/DOM illustration (no WebGL; the site has exactly one canvas). It pauses when offscreen (`useInView`), is static with reduced motion, and has `role="img"` with a descriptive `aria-label`. All of them are illustrative and must not show fake numbers that look like real metrics.

### Scene (owner: 3D builder, `src/components/scene/`)
- `scene-root.tsx` → `SceneRoot` (see above). One `<Canvas>` for the whole site.
- `skill-constellation.tsx` → `export function SkillConstellation({ clusters, activeId, onSelect }: { clusters: SkillCluster[]; activeId: string | null; onSelect: (id: string) => void })`: decorative interactive 3D constellation of skill clusters (drei `<View>` rendered into the shared canvas, or its own lightweight fallback when `!allow3D`). It is `aria-hidden`; the accessible cluster list is rendered by the Expertise section next to it.

### Contact (owner: platform builder)
- `@/components/contact/contact-form` → `export function ContactForm()`.

### Shared libs (already written)
- `@/lib/rate-limit` → `createRateLimiter({limit, windowMs})`, `clientKey(headers)`.
- `@/lib/utils` → `cn`.

## 6. Environment variables (document in `.env.example`; never expose to the client)
```
GEMINI_API_KEY=            # preferred LLM + embeddings provider
OPENAI_API_KEY=            # alternative provider
KAI_PROVIDER=gemini        # gemini | openai (auto-detected from available keys if unset)
KAI_MODEL=                 # optional override, e.g. gemini-2.5-flash / gpt-4o-mini
KAI_EMBED_MODEL=           # optional override, e.g. text-embedding-004 / text-embedding-3-small
RESEND_API_KEY=            # contact form delivery
CONTACT_TO_EMAIL=          # inbox that receives contact messages
CONTACT_FROM_EMAIL=        # verified Resend sender, e.g. "Portfolio <hello@yourdomain>"
NEXT_PUBLIC_SITE_URL=      # canonical origin
```

## 7. Working rules for parallel owners
- Only create or edit files you own. If you need something from another owner, code against the contract above. Do not stub or rewrite their file.
- Do not run `npm install`, `next build`, `next dev` or anything that writes `.next/` (others are working concurrently).
- You MAY run `npx tsc --noEmit` and `npx vitest run <your test files>`, and `npx eslint <your files>`. Only fix errors in files you own. Errors from missing files other owners are still writing are expected.
- Write clean, commented-where-useful, production TypeScript. No `any` unless unavoidable. No TODO placeholders left in UI.
