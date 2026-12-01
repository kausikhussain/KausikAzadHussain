# Redesign brief: Direction A, "The Monolith Observatory"

The owner rejected the previous design as too minimal, empty and ordinary, and explicitly authorized a **substantial visual redesign**. Read `DESIGN_DIRECTIONS.md` (the chosen direction), then this brief, then `docs/BUILD-BRIEF.md` (contracts, Next 16 rules, honesty rules; all still binding).

## 0. The bar
Every section must look like it was commissioned from a high-end creative technology studio: rich, layered, art-directed, never "small cards floating on black". **Minimal is not premium.** No large empty areas. No section should reuse another section's layout. Readability, accessibility and honesty are non-negotiable.

## 1. Visual language
- **Palette:** `background` (midnight #05070d), `charcoal`, `foreground` (ivory), `signal` (electric cyan), `cobalt`, `violet` (research), `silver` (metal), `warm` (amber: alerts and achievements). All are Tailwind tokens (`bg-charcoal`, `text-cobalt`, …) and theme-aware. The light theme must keep working.
- **Typography:**
  - `.display-grotesk` (Archivo, width 125, 800, uppercase, tight): manifestos and chamber titles at enormous scale, e.g. `text-[clamp(3.5rem,11vw,12rem)]`.
  - `.display` (Instrument Serif): italic emphasis words and editorial pull-quotes.
  - `.label-mono` (Geist Mono): instrument metadata.
  - Layering: `.text-outline` for ghost words behind content, `.text-metal` for silver sheen. Mix scales boldly: giant grotesk with small mono annotations.
- **Materials** (contrast, not everywhere): `.mat-brushed` (charcoal brushed metal), `.mat-frost` (frosted glass), `.mat-edge-glow`, `.atmosphere` (radial light via `--x`/`--y`), `.hairline-grid`, film grain (global).
- **Compositions** (use a different one per section): full-bleed stages, asymmetric 12-column editorial, split-screen, pinned horizontal story, layered/overlapping plates, spatial/orbital systems, ledgers, scientific plates. Use `.container-wide` (1680px) for cinematic stages and `.container-x` (1320px) for reading.

## 2. Motion stack (one coherent system)
- **Scroll engine:** `SmoothScroll` (Lenis + GSAP ticker + ScrollTrigger) is mounted in the layout. Import GSAP **only** from there: `import { gsap, ScrollTrigger, useSmoothScroll } from "@/components/motion/smooth-scroll"`. Programmatic scrolling must use `useSmoothScroll().scrollTo(...)`.
- **GSAP + ScrollTrigger** for scroll choreography: pinned stages, scrubbed timelines, horizontal tracks, masked text reveals, parallax depth. Create it in `useEffect` (or `useLayoutEffect`) inside `gsap.context(() => {...}, rootRef)` and call `ctx.revert()` on cleanup. Use `gsap.matchMedia()` to give `(prefers-reduced-motion: reduce)` and small screens simpler or static versions. **No scroll hijacking:** pins must be short and natural, with no snapping that fights the user.
- **Motion (framer)** for component-level state transitions (hover, open/close, layout).
- **Three.js / R3F**: ONE shared canvas (`src/components/scene/`). No other WebGL contexts. Sections drive it through the scene store/choreography, not their own canvases. Canvas2D and SVG are fine for section visuals.
- **Hydration:** never import `useReducedMotion` from `motion/react`. Use `@/lib/hooks/use-reduced-motion`. Never branch first-render markup on client-only values.
- **Cursor:** a custom cursor exists. Annotate targets with `data-cursor="view|drag|link|hide"` and `data-cursor-label="…"`.
- **Performance:** animate transform/opacity only; pause offscreen work; no per-frame React state; and keep Lighthouse sane. Heavy client components should be `next/dynamic` islands.

## 3. Content and assets
- Facts come only from `@/content`. New exports: `profile.manifesto` (hero lines), `skillDomains` (five Expertise domains), `projectMedia`/`siteArtwork` (from `src/content/media.ts`; may be empty while the asset engineer works, so **degrade gracefully** to `ProjectVisual` when no media exists).
- Media honesty: show a tiny label from `asset.kind`, either "Live capture · <host>" or "Illustration". Artwork is never presented as implementation evidence. **Never use Zam Zam captures** (privacy hold).
- Featured projects (now 5): CrowdShield, JanSehat, Victus, DI-UGMT, DevDocs AI.

## 4. Z-index map
canvas −10 · main 10 · header 50 · grain 60 · KAI launcher 65 · KAI panel 70 · intro 90 · cursor 95 · skip link 100.

## 5. Working rules for parallel owners
- Only edit files you own. Integrate through contracts. The lead integrates `page.tsx` and `layout.tsx`.
- **Visual self-QA is mandatory.** Run your own preview server with an isolated build dir and port, e.g. in PowerShell: `$env:NEXT_DIST_DIR=".next-<you>"; npx next dev -p <port>` (as a background process). Capture screenshots with a small Playwright script (Chromium is installed; write throwaway scripts/specs to your scratch area or `e2e/tmp-<you>.spec.ts` and delete them afterwards). Look at them with the Read tool and critique against §0: too empty? too minimal? repetitive? legible? Iterate until it's genuinely premium. Check 1440×900, 820×1180 and 412×915. Other owners are editing concurrently, so a transient compile error from someone else's file is expected; wait and retry. Stop your server when done (kill the process) and delete your `.next-<you>` dir.
- Do not run `npm install`. Do not run `next build` (the lead does).
- Finish with `npx tsc --noEmit` (clean for your files), `npx eslint <your files>`, and your tests updated and passing.
