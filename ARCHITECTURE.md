# Architecture

## 1. Overview

```
Browser
 ├─ Static HTML (prerendered: /, /projects, /projects/[slug], /resume)   ← Next.js 16 App Router + Cache Components
 ├─ Client islands: header/nav, motion reveals, Lab benches, KAI panel, contact form
 └─ One fixed WebGL canvas (lazy, after first paint) ── neural lattice + skill-constellation View
         ↑ static SVG lattice rendered on the server as first paint / fallback

Server (Vercel Functions, Node runtime)
 ├─ POST /api/kai      → guard → retrieval (BM25 ⊕ embeddings) → LLM stream | offline fallback → NDJSON
 ├─ POST /api/contact  → zod → honeypot/time-trap → rate limit → Resend REST
 ├─ GET  /resume/pdf   → @react-pdf/renderer from content
 ├─ proxy.ts           → real 404 for unknown /projects/:slug
 └─ "use cache" GitHub REST/GraphQL fetch (revalidated) → Developer activity section
```

## 2. Source layout

```
src/
  content/        Single source of truth (typed): profile, skills, site, projects/*, slugs
  ai/             KAI backend: knowledge, retrieval, prompt, guard, fallback, engine, providers/*
  app/            Routes, metadata files, API routes, proxy
  components/
    scene/        Shared WebGL canvas, lattice, choreography, static fallback, skill constellation
    sections/     Home sections (hero, about, expertise, featured-projects, lab, research, github-activity, …)
    projects/     Case-study system, architecture diagram, cards, filter, visuals/*
    lab/          Interactive experiments (Canvas2D/SVG)
    kai/          Chat UI, NDJSON client, safe markdown
    intro/        First-visit loading sequence
    layout/       Header, mobile nav, footer, theme toggle, section shell
  lib/            seo, rate-limit, contact schema, résumé PDF, github, lab algorithms, hooks
tests/            Vitest unit/integration tests
e2e/              Playwright E2E, visual capture, visual regression
docs/             Research evidence, verification logs, build brief, deployment
```

## 3. Key decisions

| # | Decision | Why | Trade-off |
|---|---|---|---|
| D-1 | **All facts live in `src/content`.** Components, KAI and the résumé only read from it | One edit updates the site, the PDF, the AI answers and the SEO together, and the honesty rules are encoded in types (feature `status`, team vs own contribution) | Copy changes need a code commit |
| D-2 | **Motion only. No GSAP, ScrollTrigger or Lenis** | The scroll choreography (reveals, scroll-drawn lines, parallax, lattice states) is fully covered by Motion's `useScroll`/`useTransform` plus damped uniforms. Two animation runtimes and a second scroll controller would add ~60 KB and the scroll-hijacking risk the brief warns about | No GSAP timeline tooling. If a future pinned sequence needs it, add GSAP for that island only |
| D-3 | **One WebGL canvas** with a drei `<View>` for the constellation | One GPU context, one render loop, shared resources. Lab experiments use Canvas2D/SVG | View scissoring is more complex. The main pass resets the camera aspect every frame (this fixed an earlier stretching bug) |
| D-4 | **Static SVG lattice first, 3D after idle** | The hero never waits on WebGL, layout never shifts, and reduced-motion, low-power and no-WebGL visitors get a designed fallback | Two renderers to keep visually aligned (same seeded geometry) |
| D-5 | **Hydration-safe reduced motion** via `useSyncExternalStore` | Motion's hook caused React #418 for reduced-motion visitors | One extra render after hydration |
| D-6 | **In-memory hybrid RAG** (BM25 + optional embeddings, RRF) instead of Chroma/FAISS | ~110 chunks. In-memory search is instant, needs no infrastructure, and works without keys | Not meant for large corpora. The interface allows a vector DB later |
| D-7 | **Provider-agnostic LLM via `fetch`** (Gemini, OpenAI) | No SDK lock-in, small server bundle, streaming SSE parsed directly | We maintain the SSE parsing ourselves (tested) |
| D-8 | **Labelled offline fallback** when no key is set or the provider fails | KAI never pretends; visitors still get grounded answers | Template answers are less fluent |
| D-9 | **Proxy-based 404** for unknown slugs | `dynamicParams=false` is unavailable with Cache Components | A tiny slug list mirrored in `content/slugs.ts`, kept in sync by a test |
| D-10 | **In-memory rate limits** per function instance | Zero infrastructure abuse brake | Not a global quota. Swap in Upstash Redis for strict limits |
| D-11 | **GitHub data via `"use cache"` + `cacheLife`** | Prerendered, revalidated and rate-limit friendly. The build never fails on GitHub errors | Data can be hours old. A provenance timestamp is shown |

## 4. KAI request flow

1. `POST /api/kai` with a body ≤ 16 KB and zod validation (≤ 12 messages; last one from the user; known `projectSlug`).
2. Rate limits: a burst of 6 per 30 s and 30 per 10 min per client → 429 + `Retry-After`.
3. Guard: requests for private data (phone/address) get a fixed refusal. Injection heuristics add a reminder to the prompt.
4. Retrieval: query expansion for follow-ups and comparisons, BM25, optional embedding cosine, RRF fusion and project boosts → top-k chunks.
5. LLM stream with a strict grounded system prompt. If the provider fails before the first token, the answer falls back to a template.
6. NDJSON: `meta` (mode, provider, sources), many `delta`s, then `done` (or `error`).

## 5. Security notes

- Secrets live in server env only (`.env.example` documents them). Nothing is prefixed `NEXT_PUBLIC_` except the site URL.
- Security headers in `next.config.ts`: `nosniff`, `DENY` framing, referrer policy, permissions policy.
- KAI and contact inputs are validated and size-capped. Markdown rendering is allow-listed (no raw HTML; `javascript:`/`data:` links blocked).
- Contact mail is plain text with `reply_to`. Bots get a silent 200.
