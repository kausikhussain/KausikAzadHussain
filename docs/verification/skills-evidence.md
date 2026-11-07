# Skill evidence: new-brief skill list

Verified 2026-11-08 from github.com/kausikhussain repo trees, dependency manifests and targeted source greps
(raw.githubusercontent.com at `HEAD`). Repos checked: devdocs-ai, VariomeX_V1, VeriomeX-UI, MedX, MedXChain,
Ecliptara-Observatory, OrbitX, Drift, DriftX, AquaOMS, devops-capstone, FreshKart, VERON, VeRoNx2, SiliconQuest,
RoyalEnfieldPremium, kausikportfolio, portfolio-2026, TechNova-S3, plus the existing research in
`docs/research/verified-facts.json` (DI-UGMT, Jansehat, UberClone and others).

Contributors (GitHub API): Drift, DriftX, VERON, SiliconQuest, RoyalEnfieldPremium, Ecliptara-Observatory, MedX,
devdocs-ai: kausikhussain only. OrbitX: kausikhussain 7 + prithal11 1. VariomeX_V1: team fork (see variomex.md).

"Dependency only" means the package is in a manifest but no source file imports it, which is not evidence of use.

| Skill | Evidence (repo → file) | Recommended depth |
| --- | --- | --- |
| HTML | portfolio-2026 → `index.html`, `contact.html` (hand-written static site); Ecliptara-Observatory → `index.html` (vanilla ES modules + import map); OrbitX → `index.html`. Every React/Next project as well. | **core** |
| CSS | portfolio-2026 → `style.css`; Ecliptara-Observatory → `css/styles.css`; OrbitX → `css/style.css` (hand-written CSS); Tailwind in almost every app repo | **core** |
| TensorFlow | **No evidence found.** Not in any manifest checked. DI-UGMT research explicitly notes no TensorFlow. ML work in MedX and Victus uses PyTorch. | **omit** |
| Scikit-learn | **Dependency only:** MedX → `privacy_med_ai/requirements.txt` lists `scikit-learn`, but no `.py` file in MedX imports `sklearn`. Nothing elsewhere. | **omit** (or *familiar* only if the owner can point to other work) |
| PostgreSQL | devdocs-ai → `docker-compose.yml` (postgres:16-alpine with health check), `backend/requirements.txt` (psycopg2-binary), SQLAlchemy models + Alembic migration (default dev DB is SQLite). SiliconQuest → `server/db.js` (`pg.Pool`, `CREATE TABLE IF NOT EXISTS registrations`, parameterised `INSERT … ON CONFLICT DO NOTHING`, `POSTGRES_URL` env). Jansehat (team fork) → Spring Boot PostgreSQL config, not wired to the UI. | **working** |
| SQL | SiliconQuest → `server/db.js` (hand-written DDL, COUNT, parameterised INSERT with ON CONFLICT); devdocs-ai → SQLAlchemy ORM + `backend/migrations/versions/fd3e31b4e361_initial_migration.py` | **working** |
| Embeddings | devdocs-ai → `backend/app/services/embeddings/service.py` (OpenAI `text-embedding-3-small`, 1,536-dim hashed fallback), `services/vector_store/chroma.py` (ChromaDB cosine HNSW) | **working** |
| LLMs | devdocs-ai → `services/generation/gemini.py` (Gemini REST + SSE via httpx), `openai_provider.py`, `factory.py`; AquaOMS → `server.ts` (`@google/genai` `generateContent`); devops-capstone → `server.ts` (`@google/genai`); VERON → `server.ts` (`@google/genai`, `/api/ai-stylist`); Jansehat (team) → Gemini/Ollama calls per research; this portfolio's KAI | **working** |
| RAG | devdocs-ai → `services/retrieval/retriever.py`, `services/rag/pipeline.py`, `services/citations/service.py` (full ingest → embed → retrieve → grounded generation → citation validation). Also this portfolio's KAI retrieval. | **working** (one substantial project) |
| Three.js | Ecliptara-Observatory → `index.html` import map three@0.164.1, `js/scene.js` (`ShaderMaterial`, `OrbitControls`, `CanvasTexture`, `BufferGeometry` lat/long grid); OrbitX → `js/main.js` (three@0.160, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`, `OrbitControls`); SiliconQuest → `src/components/Hero3DCanvas.tsx` (raw `WebGLRenderer`, `FogExp2`); RoyalEnfieldPremium (three@0.169 via R3F) | **working** |
| React Three Fiber | RoyalEnfieldPremium → `components/Scene.tsx` (`Canvas`, `useFrame`, drei `Environment`/`Float`/`Html`/`OrbitControls`/`useProgress`), `components/BikeModel.tsx` (`useFrame`), R3F v8; kausikportfolio → `src/components/3d/HeroScene.tsx` (`Canvas`, `useFrame`, drei `Points`/`PointMaterial`), R3F v9. VERON lists R3F/drei, but no source file imports them (dependency only). | **working** |
| GSAP | Drift → `components/drift-landing.tsx` (`gsap` + `Flip` plugin); DriftX → `components/drift-cinematic-entrance.tsx` (`ScrollTrigger`); RoyalEnfieldPremium → `components/MotoExperience.tsx` (`ScrollTrigger`); VERON → `CraftsmanshipSection.tsx`, `Lookbook.tsx`, `ScrollVideoHero.tsx`, `ScrollVideoStory.tsx` (`ScrollTrigger`) | **working** |
| Framer Motion | `framer-motion` in Drift, DriftX, MedXChain, FreshKart/frontend, kausikportfolio, VariomeX `App.jsx`, Victus dashboard; `motion` (its successor package) in AquaOMS, VERON, devops-capstone and this portfolio | **core** |
| WebGL | Raw WebGL: VERON → `src/components/FabricDistortionCanvas.tsx` (`canvas.getContext('webgl')`, GLSL with `uniform sampler2D u_image`). Custom shaders through Three.js: Ecliptara-Observatory → `js/scene.js` (`ShaderMaterial`). Post-processing: OrbitX bloom pipeline. | **working** (via Three.js); raw WebGL alone would be *familiar* |
| Docker | devdocs-ai → `backend/Dockerfile`, multi-stage `frontend/Dockerfile` (Nginx), `docker-compose.yml` (Postgres + API + web; not built in CI); AquaOMS → multi-stage `Dockerfile` (node:22-alpine; its header comment names "Amrit Dhara", which suggests a reused template); Jansehat (team) → `Dockerfile`; UberClone → Compose for MongoDB only. devops-capstone's Docker/Kubernetes content is **simulated** log text in `src/components/DevOpsSimulator.tsx`, not real config. | **familiar** |
| VS Code | Tool, not a skill that code can evidence. Only trace: portfolio-2026 → `.vscode/settings.json`. | **omit** from skill clusters (list under tools if wanted) |

## Creative-development evidence (Three.js / R3F / WebGL / GSAP)

Strongest, all solo:
- **Ecliptara-Observatory** (8 commits): vanilla Three.js observatory with custom `ShaderMaterial`, NEO client, impact model and `node --test` tests.
- **OrbitX** (7 commits + 1 by prithal11): Three.js scene with an `EffectComposer` + `UnrealBloomPass` pipeline and NASA/JPL/CelesTrak data clients.
- **RoyalEnfieldPremium** (30 commits): R3F scene with drei, `useFrame` animation, GSAP ScrollTrigger and Lenis smooth scrolling.
- **VERON** (21 commits): GSAP ScrollTrigger scroll stories and a raw-WebGL fabric-distortion shader canvas.
- **SiliconQuest** (67 commits): raw Three.js hero canvas, plus PostgreSQL-backed registrations.
- **Drift / DriftX** (26 / 41 commits): GSAP Flip and ScrollTrigger, Lenis, framer-motion.
- **kausikportfolio**: R3F particle hero.

## Caveats for the owner

1. TensorFlow and Scikit-learn have no usable evidence. Listing them would contradict the honesty rules unless there is other proof, such as coursework or a notebook in another repo.
2. VERON, AquaOMS, devops-capstone and TechNova-S3 contain a `metadata.json` (and devops-capstone has `assets/.aistudio/`), which are markers of Google AI Studio-generated scaffolds. They are fine as evidence that a library was used, but be ready to explain the code.
3. Docker evidence is configuration that is not exercised by any CI. Keep it at *familiar*.
4. The current site's BUILD-BRIEF says this portfolio itself uses `motion` only (no GSAP). GSAP is evidenced in other repos, not here.
