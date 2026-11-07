# SK Kausik Hussain — Portfolio

A cinematic, content-driven portfolio for **SK Kausik Hussain** (AI Engineer · Full Stack Developer · Creative Technologist), with a single shared WebGL "neural lattice", engineering-grade case studies, an honest résumé generator and **KAI**, a grounded AI assistant that answers only from the portfolio's own content.

Production: <https://kausikhussain-portfolio.vercel.app>

---

## Features

- **Signal → System design system.** Dark-first editorial look (Instrument Serif display, Geist sans/mono, cyan → electric-blue signal accent) with a fully token-driven light theme.
- **One shared 3D canvas.** A procedural neural lattice (React Three Fiber) sits behind the whole site, choreographed by scroll, with a static fallback for reduced motion, low-power devices and no WebGL.
- **Case studies, not thumbnails.** Every project has a full page: problem, role, architecture diagram drawn from data, workflow, engineering decisions, challenges, code excerpts, results, lessons and links.
- **Honesty built into the data.** Every feature carries a status (`implemented`, `simulated`, `prototype`, `planned`) and the UI always shows it. Team projects state the team and only Kausik's own contributions. Illustrative visuals are labelled as illustrative.
- **KAI assistant.** Streams answers grounded in retrieved portfolio content, cites case-study sources, and falls back to clearly labelled offline answers when no LLM key is configured.
- **Résumé on demand.** `/resume` (print-ready A4 web page) and `/resume/pdf` (generated PDF) are both rendered from the same content. Neither ever includes a phone number.
- **Contact form** with shared zod validation, honeypot + time-trap spam protection, rate limiting and Resend delivery, with an honest mailto: fallback when delivery isn't configured.
- **SEO.** Metadata, JSON-LD (Person, per-project CreativeWork / ScholarlyArticle), sitemap, robots, web manifest, generated Open Graph image and icons.

## Tech stack, and why

| Area | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack, `cacheComponents`) | Static-first pages with streaming route handlers for KAI; metadata file conventions for SEO. |
| UI | React 19, TypeScript (strict), Tailwind CSS v4 | Tokens live in `src/app/globals.css`, so both themes come from one set of semantic names. |
| Components | shadcn/ui on Base UI | Accessible primitives (dialog, sheet, tabs) without Radix. |
| Animation | `motion` only | One animation system keeps timing and easing consistent and the bundle small. There is no GSAP and no scroll-hijacking library: native scroll, `whileInView` reveals, and every animated component honours `prefers-reduced-motion`. |
| 3D | three, @react-three/fiber, drei | A **single shared canvas** for the whole site. Multiple canvases would multiply WebGL contexts, GPU memory and draw loops; drei `<View>` lets sections render into the one canvas instead. |
| AI | Gemini or OpenAI via REST, in-memory hybrid retrieval | See [KAI](#kai-architecture). |
| PDF | @react-pdf/renderer | Résumé PDF generated from content with built-in fonts (no font fetch at runtime). |
| Validation | zod v4 | Shared request schemas between client and server. |
| Tests | Vitest + Testing Library, Playwright | Unit and component tests in `tests/`, end-to-end checks in `e2e/`. |

## Architecture

```
src/
  app/                      Routes (App Router)
    page.tsx                Home: Hero → About → Expertise → Projects → Research → Achievements → Journey → KAI → Contact
    projects/               /projects (client-side filter) and /projects/[slug] case studies
    resume/                 /resume (web résumé) and /resume/pdf (GET → application/pdf)
    api/kai/route.ts        POST → NDJSON stream
    api/contact/route.ts    POST → contact delivery
    sitemap.ts robots.ts manifest.ts opengraph-image.tsx icon.tsx apple-icon.tsx
    not-found.tsx error.tsx global-error.tsx
  content/                  THE source of truth: profile, skills, site config, one file per project
  ai/                       KAI backend: knowledge base, retrieval, prompt, providers, fallback, guard
  components/
    layout/                 Header, footer, mobile nav, theme toggle, section shell
    sections/               Home page sections
    projects/               Cards, filter, status badges, architecture diagram, case-study parts, visuals
    scene/                  The shared WebGL canvas and neural lattice
    kai/                    KAI provider, panel, launcher, markdown renderer
    contact/                Contact form
    motion/                 Shared reveal primitives (Reveal, RevealGroup, RevealText…)
    ui/                     shadcn/Base UI primitives
  lib/                      rate limiter, SEO JSON-LD, contact schema, résumé data + PDF, hooks
docs/
  BUILD-BRIEF.md            Contracts and rules the codebase was built against
  CONTENT-VERIFICATION.md   Evidence log for profile-level facts
  verification/<slug>.md    Per-project claim → evidence tables
  research/                 Raw research (GitHub API data, repo files, live-site checks)
  DEPLOYMENT.md             Step-by-step Vercel deployment
tests/                      Vitest suites (sections, kai, platform, …)
e2e/                        Playwright suites
```

## Editing content

**`src/content/` is the only place where facts live.** Components, the 3D scene, the résumé, the sitemap and KAI all read from it; nothing factual is hard-coded in components.

- `profile.ts`: name, title, intro, location, email, links, about copy, education, leadership, achievements, stats.
- `skills.ts`: skill clusters with an honest depth marker (`core` / `working` / `familiar`) and the projects that evidence each skill. No percentages.
- `site.ts`: navigation, SEO defaults, KAI greeting and suggested questions.
- `projects/<slug>.ts`: one typed `Project` per case study (see `types.ts`). Add a new project by creating a file, exporting it, and adding it to `projects/index.ts`. Routes, sitemap, résumé and KAI pick it up automatically.

Rules when editing:

1. Every feature needs a `status`. Don't mark something `implemented` unless the linked repository has working code for it.
2. For team projects, `role.team` states the team factually and `role.contributions` lists only Kausik's own work.
3. `results` holds verifiable outcomes only. No invented metrics, users or accuracy numbers.
4. Visuals that aren't real captures must say "Illustrative" in `visualCaption`.
5. The phone number is never added to content.
6. When you change or add a claim, update the evidence in `docs/verification/<slug>.md` (or `docs/CONTENT-VERIFICATION.md` for profile facts).

## Content verification

Every non-trivial claim on the site has been checked against public evidence (GitHub API, repository files, live deployments, LeetCode):

- **[`docs/CONTENT-VERIFICATION.md`](docs/CONTENT-VERIFICATION.md)**: profile-level facts, split into *verified*, *owner-reported* and *owner must confirm*.
- **[`docs/verification/`](docs/verification/)**: one file per project with a claim → evidence table and an "Owner must confirm" list.
- **`docs/research/`**: the raw research those tables were built from.

## Owner TODO before launch

Work through these before sharing the site widely:

- [ ] Resolve every item under **"Owner must confirm"** in [`docs/CONTENT-VERIFICATION.md`](docs/CONTENT-VERIFICATION.md): Class XII / X scores (three sources disagree), the LinkedIn handle, the freelance/client status of Zam Zam Traders and the BCRS school site, and the stack notes for CrowdShield, JanSehat and Victus.
- [ ] Review the "Owner must confirm" list in each file under [`docs/verification/`](docs/verification/) and fix the matching `src/content/projects/<slug>.ts` if anything is wrong.
- [ ] Confirm the owner-reported achievements (SIH 2025 National Finalist, TechNova S3 2026 Grand Master Round Finalist, Adobe University Hackathon 2026, IIT Bhubaneswar Hackathon 2025) are stated exactly as you want them.
- [ ] Take the old résumé PDF that exposes a phone number offline. The new `/resume/pdf` never includes one.
- [ ] Set the environment variables in Vercel (see [`.env.example`](.env.example) and [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)) and verify a real contact message and a real KAI answer in production.
- [ ] Set `NEXT_PUBLIC_SITE_URL` if you move to a custom domain.

## KAI architecture

KAI ("Kausik's AI Assistant") answers questions about the portfolio, using only the portfolio.

```
question ──► guard ──► retrieve (BM25 + optional embeddings, RRF) ──► LLM stream   (mode "llm")
               │                                                  └─► deterministic fallback (mode "fallback")
               └─► private-data requests (phone, address…) get a fixed refusal, no LLM call
```

- **Knowledge base** (`src/ai/knowledge.ts`): about 110 chunks derived at runtime from `@/content`: profile, education, achievements, skills, contact, and per-project overview, role, features with status, architecture, decisions and research. Nothing is typed by hand, so KAI can't drift from the site.
- **Retrieval** (`src/ai/retrieval.ts`): hybrid and in-memory. BM25 with stemming and a synonym/alias table, plus dense vectors when the provider offers embeddings, fused by reciprocal rank fusion, with structure-aware boosts (mentioned projects, the current case study, question intent).
- **Why not Chroma / FAISS / a hosted vector DB?** The corpus is small and changes only on deploy. An in-process index is faster (no network hop), costs nothing, needs no infrastructure on Vercel and can't go down separately from the site. Everything sits behind `retrieve()`, so a vector store can be swapped in later without touching the engine.
- **Prompt** (`src/ai/prompt.ts`): the model only sees retrieved chunks and is instructed to keep feature statuses and standings exact, attribute team work correctly, cite case studies and never share private data. Prompt-injection attempts add an extra reminder instead of a refusal.
- **Providers** (`src/ai/providers/`): Gemini (preferred) or OpenAI over REST with SSE streaming. `KAI_PROVIDER` picks one; otherwise it is auto-detected from the configured key. `KAI_MODEL` / `KAI_EMBED_MODEL` override the defaults.
- **Fallback mode** (`src/ai/fallback.ts`): with no key, or if the provider fails before its first token, KAI composes a deterministic answer from content and retrieval. The UI labels it **"Offline answer · not AI-generated"**.
- **Abuse limits**: 6 questions per 30 s and 30 per 10 min per client; body size cap; zod validation.

### Wire protocol: `POST /api/kai`

Request:

```json
{ "messages": [{ "role": "user", "content": "Explain CrowdShield's risk engine" }], "projectSlug": "crowdshield" }
```

The last message must be from `user`. There is a maximum of 12 messages; user messages can be up to 1,000 characters and assistant messages up to 4,000.

Response: `200`, `Content-Type: application/x-ndjson; charset=utf-8`, one JSON object per line:

```jsonc
{ "type": "meta", "mode": "llm" | "fallback", "provider": "gemini" | "openai", "sources": [{ "title": "...", "href": "/projects/..." }] }
{ "type": "delta", "text": "..." }   // many
{ "type": "done" }
{ "type": "error", "message": "..." } // only if the stream fails after it started
```

Errors before streaming: `400` validation, `413` body too large, `429` rate limit (with `Retry-After`), `500`. Answers use a safe markdown subset (paragraphs, bold, italic, code, lists, links); the UI never renders raw HTML.

## Contact form setup (Resend)

1. Create an account at [resend.com](https://resend.com), add and verify your sending domain (DNS records).
2. Create an API key with sending access.
3. Set `RESEND_API_KEY`, `CONTACT_TO_EMAIL` (your inbox) and `CONTACT_FROM_EMAIL` (e.g. `Portfolio <hello@yourdomain.com>`).

How `/api/contact` behaves:

- Fields: name (2–80), email, optional subject (≤ 120), message (20–2000), validated by the same zod schema on client and server (`src/lib/contact-schema.ts`).
- Spam: a hidden honeypot field and a 3-second time-trap. Both are answered with a silent `200` so bots learn nothing. The rate limit is 5 messages per hour per client (`429` with `Retry-After`).
- Delivery: plain-text email via the Resend REST API with `reply_to` set to the visitor, so replying goes straight to them. No visitor input is ever rendered as HTML.
- If the variables are missing, the API returns `503 not_configured` and the form shows a pre-filled `mailto:` link. It never fakes a success.

The rate limiter is in-memory per server instance: a best-effort brake, not a global quota. For a strict limit, swap the store in `src/lib/rate-limit.ts` for Upstash Redis behind the same interface.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit and component tests (`tests/**`) |
| `npm run test:e2e` | Playwright end-to-end tests (`e2e/**`; run `npx playwright install` once) |
| `npm run check` | typecheck + lint + test |

Requires Node.js ≥ 20.9. Copy `.env.example` to `.env.local` for local keys. Everything works without keys.

## Performance and accessibility

- **One canvas, lazy-loaded.** The 3D scene loads after the page is interactive, pauses when hidden, drops to a lighter variant on small screens and to a static fallback for reduced motion, low-power devices or missing WebGL (`useCapabilities()`).
- **Static first.** Home, projects, case studies and the résumé are prerendered. Only `/api/*` and `/resume/pdf` run per request, and the PDF is CDN-cached.
- **Animation discipline.** Only `transform` and `opacity` animate in loops. Durations are 0.35–1.1 s with ease-out-expo. No scroll hijacking.
- **Accessibility.** Semantic landmarks, one `h1` per page, a skip link, visible focus everywhere, keyboard-operable widgets (mobile menu and KAI are focus-trapped dialogs that close on Escape), `aria-invalid` / `aria-describedby` and a focused error summary in the contact form, decorative SVG/3D hidden from assistive tech, AA contrast in both themes and touch targets of at least 40 px.
- **Print.** The résumé page prints as a clean A4 document. Site chrome is hidden in print.

## Deployment (Vercel)

Short version (full checklist in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)):

1. Import the repository in Vercel. The framework preset is detected and no build settings need changing.
2. Add the environment variables from `.env.example` for Production (and Preview if you want KAI and contact there too).
3. Set `NEXT_PUBLIC_SITE_URL` to the canonical origin (e.g. `https://kausikhussain-portfolio.vercel.app` or your custom domain), with no trailing slash. It drives metadata, the sitemap, robots and Open Graph URLs.
4. Deploy, then add a custom domain under Project → Domains if you have one, and update `NEXT_PUBLIC_SITE_URL` to match.
