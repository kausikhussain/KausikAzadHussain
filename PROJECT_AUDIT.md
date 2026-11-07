# Project audit

Audit date: 2026-11-08. Scope: the local repository, the tools available in this environment, and the public evidence behind every content claim.

## 1. Repository state

| Area | State |
|---|---|
| Framework | Next.js 16.4.5 (App Router, Turbopack, `cacheComponents` + Partial Prefetching), React 19.3, TypeScript strict |
| Styling | Tailwind CSS v4 tokens in `src/app/globals.css`; shadcn/ui on Base UI |
| 3D | three 0.187, @react-three/fiber 9, @react-three/drei 10. One shared canvas (`src/components/scene/`) |
| Motion | `motion` (Framer Motion) only. No GSAP/Lenis (see decision D-2 in `ARCHITECTURE.md`) |
| AI | `src/ai/`: in-memory hybrid retrieval (BM25 + optional embeddings), Gemini/OpenAI over `fetch`, labelled offline fallback |
| Content | `src/content/`: the single source of truth, with 9 case studies plus profile and skills |
| Routes | `/`, `/projects`, `/projects/[slug]`, `/resume`, `/resume/pdf`, `/api/kai`, `/api/contact`, sitemap, robots, manifest, OG images |
| Tests | 287 unit tests (Vitest); 42 Playwright E2E checks on desktop and mobile (2 more skipped by design) |
| Build | `next build` passes, with 33 prerendered pages |
| Git | Local repository on `master`. **No remote is configured** |

Reusable functionality preserved by this upgrade: all of the above. Nothing is deleted. The upgrade adds sections and refines existing ones.

## 2. Tool discovery (verified, not assumed)

| Tool / integration | Status | What we use instead |
|---|---|---|
| GitHub MCP | Configured but **failed to connect** (self-signed certificate in chain) | Public GitHub REST API via `fetch` and WebFetch |
| Claude artifacts MCP | **Failed to connect** (same certificate error) | n/a |
| Figma MCP (design plugin) | Requires authentication; unavailable in this non-interactive session | Design system authored in code and in `DESIGN_SYSTEM.md` |
| Higgsfield MCP | **Not configured** | No generated video. Visuals are procedural (WebGL/SVG), so no asset is falsely attributed |
| Playwright MCP | **Not configured** | `@playwright/test` 1.65 with local Chromium (installed and working) |
| Vercel integration / CLI | **Not configured** (no CLI, no `.vercel` link) | Deployment steps documented in `docs/DEPLOYMENT.md`. Needs owner authorization |
| Lighthouse | Not installed. Run on demand with `npx lighthouse` against the production build | Measured results are recorded in `DEVELOPMENT_PROGRESS.md` |
| Spline / Rive / Theatre.js / Blender | Not installed; not required | Procedural GLSL lattice + SVG/Canvas2D experiments (smaller bundles, no asset pipeline) |

## 3. Content verification summary

Full evidence is in `docs/research/`, `docs/CONTENT-VERIFICATION.md` and `docs/verification/<slug>.md`.

- **Verified from code:** stacks, features and team composition for CrowdShield (two repos), JanSehat (team fork), Victus (team fork), DI-UGMT (manuscript), TripSync, Uber Clone (RideFlow), E-Learning (Pravaah LMS), Zam Zam storefront and the BCRS school site.
- **New in this brief:** *DevDocs AI* (repo `devdocs-ai` exists, Python) and *VariomeX* are being verified before anything is published. A project that cannot be verified will not appear.
- **Skills in the new brief that need evidence:** TensorFlow, Scikit-learn, PostgreSQL and GSAP. Each one appears only with the depth its evidence supports. No percentages anywhere.
- **Owner-reported (shown as stated):** SIH 2025 National Finalist, TechNova S3 Grand Master Round Finalist, Adobe 2026 and IIT BBS 2025 participation, Silicon Quiz Club roles, CGPA.

## 4. Issues found in public assets (owner action)

1. **Zam Zam live store**: an unauthenticated `GET /api/orders` exposes customer PII, and the checkout pre-fills the owner's phone. The portfolio does not link it until this is fixed.
2. **JanSehat repo**: a committed `.env` contains live-looking Gemini and Google Maps keys, and `application.properties` has DB credentials. **Rotate those keys.**
3. **Old résumé PDF** on the previous site exposes a phone number. The new site generates its résumé without one.
4. **LeetCode** link in the brief points to a non-existent user. The real handle is `Kausik_05`.

## 5. Gaps against the new brief

| Brief item | Gap | Plan |
|---|---|---|
| Cinematic loading experience | Missing | Short, skippable node-formation intro (first visit per session, ≤ 1.6 s, none under reduced motion) |
| Hero copy "KAUSIK / Creative Developer · AI/ML Engineer · Full-Stack Developer" | Different copy | Update `profile` (content-driven) |
| CTAs "Explore My Work" + "About Me" | Currently "Let's connect" | Update |
| Interactive Engineering Laboratory | Missing | Three working experiments tied to real project algorithms (no extra WebGL contexts) |
| GitHub & developer activity | Missing | Server-fetched public data with caching, rate-limit handling and honest empty states |
| Footer back-to-top, copyright | Missing | Add |
| DevDocs AI / VariomeX case studies | Missing | Add only if verified |
| Tablet verification, visual regression | Missing | Add a tablet Playwright project and screenshot baselines |
| Lighthouse measurement | Not run | Measure and record the real numbers |
| Docs: ARCHITECTURE, DESIGN_SYSTEM, PROJECT_DOCUMENTATION, DEVELOPMENT_PROGRESS | Missing | Write |
| GitHub push / Vercel deploy | Not configured | Requires owner: add a remote and link Vercel (see roadmap) |
