# Design system: "Signal → System"

The site shows ideas becoming intelligent systems. The visual metaphor is a **procedural neural lattice**: nodes, synaptic edges and travelling signal pulses. The rest of the design system supports that metaphor. Editorial typography carries the story, hairline technical drawing carries the engineering, and one restrained accent stands for the "signal".

Source of truth for tokens: `src/app/globals.css`. Components use semantic tokens only. Raw hex appears only in per-project accents (`project.accent`) and OG images (which can't read CSS variables).

## 1. Colour

| Token | Dark (default) | Light (warm paper) | Use |
|---|---|---|---|
| `background` | `#05070d` near-black navy | `#f3f0e8` | Page |
| `foreground` | `#ece8df` ivory | `#0c1120` ink | Primary text |
| `muted-foreground` | `#9aa1b2` | `#4f5769` | Secondary text (AA on background) |
| `ink-soft` | `#b9b5ab` | `#3a4256` | Long-form body text |
| `surface` / `surface-2` | `#0b0f1a` / `#111727` | `#ebe7dd` / `#e2ddd1` | Panels, benches |
| `signal` | `#4cc9ff` cyan | `#1f4fe0` blue | The one accent: active states, data highlights |
| `signal-2` | `#3d6bff` electric blue | `#0b7f9e` | Gradient partner for `signal` |
| `hairline` | ivory @ 9% | ink @ 12% | Borders, grids, rules |
| `success` / `warning` / `planned` | `#3ddc97` / `#f5b84b` / `#a99bff` | `#0f7a4f` / `#9a5b00` / `#6b5bd6` | Feature status: implemented / simulated / planned |

Rules: one accent per view. Glow (`--glow`) appears at most once per viewport. There are no rainbow gradients. Status colours always pair with a text label, never colour alone.

Per-project accents (used sparingly for thin rules, markers and diagram highlights): CrowdShield `#ff9a5c`, JanSehat `#3ddc97`, Victus `#4cc9ff`, DI-UGMT `#a99bff`, TripSync `#f5b84b`, Uber Clone `#e6e1d6`, E-Learning `#7aa2ff`, Zam Zam `#d9a86c`, School `#7fd4c4`. In light mode accents are mixed toward ink (`--accent-ink`) so pale ones stay visible.

## 2. Typography

| Role | Family | Fallbacks | Class |
|---|---|---|---|
| Editorial display | Instrument Serif 400 (+ italic for one emphasised word) | `ui-serif, Georgia, serif` | `.display` |
| Body | Geist Sans | `ui-sans-serif, system-ui, sans-serif` | `font-sans` |
| Technical labels | Geist Mono, uppercase, tracked 0.18em | `ui-monospace, monospace` | `.label-mono` |

Fonts are self-hosted via `next/font` with `display: swap`, so nothing blocks render. Display sizes use `clamp()`, e.g. section titles `clamp(2.4rem, 6vw, 4.75rem)`. Headings use `text-wrap: balance` and paragraphs `text-wrap: pretty`.

## 3. Layout and spacing

- Container: `.container-x` with max 1320px and gutters of 16 / 24 / 40px (mobile / sm / lg).
- Sections: `py-24 md:py-36`. Each has a `NN / EYEBROW` mono index, a display title and an intro of at most ~2 lines. Shell: `src/components/layout/section.tsx`.
- 12-column editorial grids on desktop, usually split 7/5 or 5/7 asymmetrically. Grid items that contain scrollers use `minmax(0,1fr)` / `min-w-0`; this is enforced by an E2E no-horizontal-overflow check.
- Radius: `rounded-xl` / `rounded-2xl` for panels. Pills only for chips and buttons.

## 4. Surfaces and texture

- Hairline borders (`border-hairline`) instead of shadows.
- `.glass` is reserved for floating chrome: header, KAI, popovers.
- `.hairline-grid` is a technical backdrop, always masked.
- Film grain (`.grain::after`, 5–7% opacity) is fixed and never intercepts input.

## 5. Motion language

One library, **Motion**, plus GLSL in the lattice. Durations run 0.35s / 0.7s / 1.1s with ease-out-expo `cubic-bezier(0.16,1,0.3,1)`.

| Pattern | Where | Implementation |
|---|---|---|
| Line-mask word reveal | Display headings | `RevealText` |
| Fade + rise on enter | Content blocks | `Reveal`, `RevealGroup` / `RevealItem` stagger |
| Scroll-drawn lines | Timelines, architecture edges | `useScroll` → `scaleY` / `pathLength` |
| Parallax | Featured project visuals | `useScroll` + `useTransform` |
| Magnetic buttons | Hero CTAs (fine pointers only) | springs |
| Tilt | Project cards (fine pointers only) | springs, max ~6° |
| Scene choreography | Lattice formations per section | damped uniforms in `src/components/scene/choreography.ts` |

Reduced motion: every component reads the hydration-safe `useReducedMotion` (`src/lib/hooks/use-reduced-motion.ts`) and renders its final state. The lattice falls back to a static SVG, and CSS kills residual transitions. Only `transform` and `opacity` animate in loops, and loops pause offscreen.

## 6. Components (selection)

`Section`, `Reveal*`, `StatusBadge` / `ProjectStatusPill`, `ProjectCard` (single-link tilt card), `ProjectFilter`, `ArchitectureDiagram` (data-driven animated SVG with a text alternative), `ProjectVisual` (9 illustrative visuals), `CodeBlock`, `EquationFigure`, `SkillConstellation`, KAI (`KaiRoot`, `KaiPanel`, safe markdown), `ContactForm`, Lab benches, GitHub activity.

## 7. Accessibility baseline

- AA contrast in both themes, visible `:focus-visible` rings and a skip link.
- One `h1` per page, labelled landmarks and sections.
- Decorative canvas and SVG are `aria-hidden`. Informative visuals use `role="img"` with a label or a text alternative.
- Touch targets are at least 40–44px.
- Live regions announce completed KAI answers and Lab results, not every token.
