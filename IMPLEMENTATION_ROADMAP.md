# Implementation roadmap

Status key: ✅ done · 🔄 in progress · ⏳ blocked on owner

## Phase A: Foundation (✅ complete)
- ✅ Next.js 16 + TS + Tailwind v4 + shadcn/Base UI scaffold; design tokens; fonts (Instrument Serif / Geist / Geist Mono with fallbacks)
- ✅ Centralized, typed content model (`src/content`) with honesty-encoding types (feature status, team vs own contribution)
- ✅ Evidence research across GitHub repos, live sites and the old portfolio (`docs/research`)

## Phase B: Core experience (✅ complete)
- ✅ Shared WebGL neural lattice: cursor parallax, scroll choreography, static fallback, single canvas
- ✅ Home sections: Hero, About, Expertise (3D skill constellation), Featured Projects, Research, Achievements, Journey, KAI, Contact
- ✅ Case studies for 9 projects, animated architecture diagrams, interactive project visuals, filterable `/projects`
- ✅ KAI: grounded RAG assistant, streaming NDJSON, Gemini/OpenAI, labelled offline fallback, rate limits, guards
- ✅ Contact (Resend, spam traps), résumé page + generated PDF, SEO (sitemap/robots/OG/JSON-LD), 404 via proxy

## Phase C: Upgrade for brief v3 (🔄)
Ownership is disjoint per workstream to prevent conflicting implementations.

| # | Workstream | Owner files | Notes |
|---|---|---|---|
| C1 | Verify DevDocs AI, VariomeX + skills evidence; write case-study content if verified | `src/content/projects/{devdocs-ai,variomex}.ts`, `docs/verification/*` | Research agent. Nothing is published unverified |
| C2 | Intro loader, hero copy/CTAs, footer back-to-top + copyright | `src/components/intro/**`, `hero.tsx`, `site-footer.tsx` | Loader ≤ 1.6 s, once per session, skippable, none for reduced motion |
| C3 | Engineering Laboratory | `src/components/lab/**`, `src/lib/lab/**`, `tests/lab/**` | 3 experiments driven by real project algorithms; Canvas2D/SVG (no new WebGL context) |
| C4 | GitHub activity | `src/lib/github.ts`, `src/components/sections/github-activity.tsx`, `tests/github/**` | `use cache` + `cacheLife`, optional `GITHUB_TOKEN`, rate-limit-aware, honest empty state |
| C5 | Integration: content (profile roles, skills), nav, page order, KAI knowledge | `src/content/*`, `src/app/page.tsx`, `site.ts` | Lead (me) |
| C6 | QA: tablet project, visual regression, Lighthouse, full E2E | `e2e/**`, `playwright.config.ts` | Lead |
| C7 | Docs: ARCHITECTURE, DESIGN_SYSTEM, PROJECT_DOCUMENTATION, DEVELOPMENT_PROGRESS | root `*.md` | Lead |

## Phase D: Ship (⏳ owner authorization required)
1. ⏳ Create or choose the GitHub repository and run `git remote add origin <url>`. The local working directory shares its name with `kausikhussain/Kausik-Portfolio`, which already has unrelated history, so **do not force-push to it**. Use a new repository or a branch plus a PR.
2. ⏳ `npm i -g vercel && vercel link`, then set env vars (`GEMINI_API_KEY` or `OPENAI_API_KEY`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `NEXT_PUBLIC_SITE_URL`, optional `GITHUB_TOKEN`).
3. ⏳ `vercel --prod`, then run `E2E_BASE_URL=<prod> npm run test:e2e` against production.
4. ⏳ Owner confirmations listed in `docs/CONTENT-VERIFICATION.md`.
