# CrowdShield: claim verification

Case-study file: `src/content/projects/crowdshield.ts`
Verified on 2026-11-07 against `docs/research/verified-facts.json` (entries 3 and 5) and local read-only clones of both repositories (nothing was executed).

Repositories:
- Web command centre: https://github.com/kausikhussain/CrowdSheild (repo name is misspelled; `github.com/kausikhussain/CrowdShield` returns 404). HTTP 200 on 2026-11-07.
- Android app: https://github.com/kausikhussain/TechNova-S3. HTTP 200 on 2026-11-07.

Abbreviations: `CS/` = `https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/`, `TN/` = `https://raw.githubusercontent.com/kausikhussain/TechNova-S3/HEAD/`.

## Claims and evidence

| Claim on the page | Evidence |
| --- | --- |
| Two codebases: Node/Express + React web platform, and a Kotlin/Compose Android app | Repo trees; `CS/backend/package.json`, `CS/frontend/package.json`, `TN/app/build.gradle.kts` |
| Web backend deps are Express 4, ws and cors only; in-memory store, no database | `CS/backend/package.json`; `CS/backend/src/db/store.js` |
| Frontend: React 19, Vite 8, lucide-react, oxlint | `CS/frontend/package.json` |
| Edge simulator uses Python standard library only | `CS/edge_node/edge_analyzer.py` (imports: time, json, math, random, hashlib, urllib) |
| Services created once and passed into an Express router at /api; ws server on the same HTTP server | `CS/backend/src/server.js` lines 34–77 |
| Broadcast every 2,000 ms: telemetry → risk → forecast → router update → record → TELEMETRY_UPDATE with zones, alerts, SOS, edge status | `CS/backend/src/server.js` `broadcastLiveTelemetry`, `setInterval(..., 2000)` |
| Dashboard falls back to REST polling every 3 s; WebSocket URL hard-coded to localhost:5000 | `CS/frontend/src/context/AppContext.jsx` lines 50, 92–99 |
| About 30 REST routes | `CS/backend/src/routes/api.js` (32 `router.get/post` registrations) |
| Risk weights 0.30/0.25/0.15/0.10/0.10/0.05/0.05; density/4.0^1.8; pressure = density × variance, /1.6^1.5; turbulence = sqrt(var)/max(0.1,v), /0.6; slowdown (1.3−v)/1.1 | `CS/backend/src/ai/physics_risk_engine.js` lines 11–86 |
| Five tiers LOW/GUARDED/ELEVATED/HIGH/CRITICAL at 0.25/0.45/0.65/0.80 | same file, lines 91–105 |
| Top three contributing factors returned with units and severity | same file, lines 108–132 |
| Forecast: 30-snapshot window, rate from wall-clock minutes, clamps 0.2–6.5 p/m² and 0.1–1.5 m/s, variance inflation above 2.5, projections re-scored by the risk engine | `CS/backend/src/ai/forecast_engine.js` lines 26–81 |
| Confidences 0.83 / 0.74 / 0.65 (fixed decay) | same file line 91: `max(0.65, 0.92 − 0.018·h)` |
| Early warning: current < 0.65 and (+10 ≥ 0.70 or +15 ≥ 0.75) | same file lines 104–108 |
| Forecast engine labels itself "Simulated Horizon" (not a trained model) | same file line 125 |
| Edge cost = d × (1 + 1.2·max(0, ρ−1)^1.6) × (1 + 3.5·risk); blocked = Infinity; linear-scan Dijkstra | `CS/backend/src/routing/graph_router.js` lines 62–128 |
| Route returns path, distance, ETA from 1.2→0.4 m/s, explanation string | same file lines 165–183 |
| Venue model: 7 zones, 9 nodes; Prayagraj / Triveni Sangam sector; Ram Ghat zone name | `CS/backend/src/simulation/digital_twin_engine.js` (`VENUE_KUMBH_PRAYAGRAJ_2027`) |
| Four scripted scenarios; Ram Ghat 1.8→4.9 p/m², speed 1.25→0.35 m/s; random baseline for other zones; override endpoint | `CS/backend/src/simulation/scenario_manager.js`; `api.js` `/scenarios/override` |
| Test script checks a high-risk Ram Ghat reroutes Gate 4 → Exit E-3 via North Corridor | `CS/backend/tests/run_tests.js` lines 90–96 |
| Test script covers tiers, pressure proxy, routing, forecast horizons, pseudonymisation, edge buffering; not executed for this page | `CS/backend/tests/run_tests.js` |
| Alert lifecycle (acknowledge / SOP / resolve / false positive) with audit log; alerts seeded or raised by SOS, not by the risk engine; recommendations pre-written | `CS/backend/src/alerts/alert_manager.js`; `api.js` `/sos` handler |
| HMAC-SHA256 track IDs, `ANON-` + 10 hex; biometric fields stripped | `CS/backend/src/privacy/anonymizer.js` lines 20–40 |
| Edge node uses salted SHA-256 | `CS/edge_node/edge_analyzer.py` line 27 |
| Compliance status is hard-coded declarations | `anonymizer.js` `getComplianceStatus()` |
| CV pipeline is random boxes / confidences / flow grid / latency; model name is a label | `CS/backend/src/ai/cv_pipeline.js`; research entry 5 |
| Edge node: synthetic frames, in-memory buffer, only pings /api/status | `CS/edge_node/edge_analyzer.py` lines 30–87 |
| UI strings / alert templates in en, hi, mr, bn, ta, te; keyword-matched assistant; template incident summaries | `CS/frontend/src/context/I18nContext.jsx`; `CS/backend/src/i18n/multilingual_engine.js`; `voice_safety_ai.js`; `incident_summarizer.js` |
| RBAC roles defined but not enforced on routes (mentioned under future work) | `CS/backend/src/auth/rbac.js`; `checkPermission` has no callers |
| README claims (YOLOv8 inference, SQLite 5,000-frame buffer) not backed by code | `CS/README.md` vs grep of `backend/src`; research entries 3 and 5 |
| Web repo: single committer kausikhussain, 20 commits, all 23 Aug 2026 (IST) | `git log` of clone; https://api.github.com/repos/kausikhussain/CrowdSheild |
| Android: 3 contributors, kausikhussain 6, AKASHDAS73 1, Lilusethi592 1; 8 commits on 23 Aug 2026 | https://api.github.com/repos/kausikhussain/TechNova-S3/contributors; `git log` |
| Kausik's c8ff414 ≈ 7,260 lines; AI Studio template (applicationId `com.aistudio.crowdshield.kcsmxp`, `assets/.aistudio`, `metadata.json`) | `git show --stat c8ff414`; `TN/metadata.json`; `TN/app/build.gradle.kts` |
| c8ff414 contains splash, onboarding, 8 citizen screens, first command panels, SimulationEngine with 9 scenes, auto-play, SOP→safe route→recovery, VenueMapCanvas (Godavari, timeline, pulse, dashed route), DemoControlBar, Strings | `git show --stat c8ff414`; `git show c8ff414:.../SimulationEngine.kt`, `.../VenueMapCanvas.kt` |
| Gemini REST client added in 2bd5f51 (Kausik), removed in f8ff5d3 (Akash Das), absent at HEAD | `git show --stat 2bd5f51 f8ff5d3` |
| Akash Das: analytics, responder, event-timeline, action-review panels; repositories; engine expansion | `git show --stat f8ff5d3` |
| Lilu Sethi: intelligence package (RiskEngine, PredictionEngine, VenueGraph, MockCrowdIntelligenceService), AI_ENGINE.md, EngineLogicTest | `git show --stat cdd77f7` |
| Kausik merged PR #1 (AKASHDAS73) and PR #2 (lilusethi592-cpu) | merge commits 41e9627, dd81657 |
| SimulationEngine exposes StateFlows; MainActivity uses `collectAsState()`; no ViewModel classes | `TN/app/src/main/java/com/example/data/SimulationEngine.kt`; `MainActivity.kt` lines 82–99; research entry 3 |
| Auto-play delay `4500 / speed`, min 1,000 ms | `SimulationEngine.kt` lines 316–328 |
| Android forecast values fixed per scene; safe route chooses between two hardcoded routes | research entry 3 (`SimulationEngine.kt`, `RouteRepository.kt`) |
| Kotlin RiskEngine is tested but not called from UI | research entry 3; `EngineLogicTest.kt` |
| Android languages: English, Hindi, Marathi | `TN/app/src/main/java/com/example/core/localization/AppLanguage.kt` |
| Android targets Nashik Kumbh Mela 2027 | `TN/metadata.json` |
| CameraX commented out; firebase-ai declared, never called; no Gemini at HEAD | `TN/app/build.gradle.kts`; research entry 3 |
| AI_ENGINE.md: replace RuleBasedPredictionModel with a trained model; do not present as ST-GCN | `TN/AI_ENGINE.md` |
| No live deployment | Neither repo lists a homepage; research entries 3 and 5 |

## Owner must confirm

- **TechNova S3 2026 — Grand Master Round Finalist.** No public source confirms the event name, the round or the result. The repos only show the work was made for TechNova (repo name `TechNova-S3`, a "TechNova Grand Master Architecture Specs" label in `MoreScreen.kt`, `docs/EVALUATION_MATRIX.md` and `docs/PITCH_DECK.md` in the web repo). The page shows it as owner-reported. A certificate or organiser post should be kept on file.
- **Team composition for the web repo.** Git shows Kausik as the only committer, and the page credits him that way. If teammates contributed to the web platform outside git, the owner should say so.
- **AI Studio scaffold.** The page states that the Android project was generated from a Google AI Studio Compose template and then built out. The owner should confirm he is comfortable with that wording.
- **Venue framing.** The Android build names Nashik 2027 and the web build's venue data is a Prayagraj sector. The page describes both as hand-made layouts. The owner should confirm which event the TechNova submission targeted.
- **Role title** "Web platform author · Android co-developer". The evidence supports it, but the owner may prefer different wording. Do not upgrade it to "lead" without evidence.
- **Security note (not on the page):** the web backend has no authentication on REST or WebSocket, and the anonymiser uses a static salt in source. This is fine for a local demo, but should be fixed before any hosted deployment.
