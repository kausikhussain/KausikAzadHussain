import type { Project } from "../types";

/**
 * CrowdShield: predictive crowd-safety prototype (two repositories).
 *
 * Verification notes: docs/verification/crowdshield.md
 * Ground truth:
 *  - Web command centre: github.com/kausikhussain/CrowdSheild (repo name is misspelled; the
 *    "CrowdShield" URL 404s). Node/Express + ws backend, React/Vite dashboard and citizen app,
 *    Python edge simulator. Single committer (kausikhussain, 20 commits, 23 Aug 2026).
 *  - Android app: github.com/kausikhussain/TechNova-S3. Kotlin + Jetpack Compose, 3 contributors
 *    (Kausik, Akash Das, Lilu Sethi), 8 commits on 23 Aug 2026, driven by a scripted SimulationEngine.
 *
 * Real code running on simulated inputs: PhysicsRiskEngine, ForecastEngine, GraphRouter (Dijkstra),
 * HMAC pseudonymisation, WebSocket broadcast. Simulated: all telemetry, CV detections, edge node.
 * Not in code at HEAD (never claim as built): CameraX, Gemini, Firebase AI Logic, ST-GCN, YOLOv8,
 * SQLite buffering, MVVM/ViewModels, real sensor or camera input, a deployment.
 */
export const crowdshield: Project = {
  slug: "crowdshield",
  title: "CrowdShield",
  tagline: "Predictive crowd-safety prototype: explainable risk scores, early warnings, safer routes",
  summary:
    "A crowd-crush early-warning prototype for Kumbh Mela-scale gatherings, built in two parts: a Node.js command-centre platform with a physics-inspired risk engine, +5/+10/+15 minute forecasts and risk-weighted Dijkstra routing, and a Jetpack Compose Android app built by a three-person team. The engines are real code; every crowd reading they consume is simulated.",
  categories: ["ai", "mobile", "realtime", "systems"],
  featured: true,
  order: 1,
  year: "2026",
  status: { label: "Prototype · simulated telemetry", tone: "prototype" },
  recognition: "TechNova S3 2026 — Grand Master Round Finalist",
  accent: "#ff9a5c",
  visual: "crowd-map",
  visualCaption:
    "Illustrative animation: zones shift risk tier as a surge builds, and a route bends around the congested ghat. Not a capture of the app and not real crowd data.",

  overview:
    "CrowdShield is a decision-support prototype for the moment before a crowd crush, when density is climbing but nothing has gone wrong yet. It exists as two codebases. The web platform (repository CrowdSheild) is a Node.js and Express backend that scores every venue zone with a weighted, physics-inspired risk model, projects that risk 5, 10 and 15 minutes ahead, re-weights a venue graph and routes people to a safe exit with Dijkstra's algorithm, then pushes the result to a React command-centre dashboard over WebSockets every two seconds. The Android app (repository TechNova-S3) is a Jetpack Compose prototype with a citizen persona and a command-centre persona, built by a team of three for TechNova S3 and driven by a scripted, nine-scene simulation. The Android build targets Nashik Kumbh Mela 2027 along the Godavari; the web build's venue model is a hand-made layout of a Prayagraj sector around the Triveni Sangam, with a few names such as Ram Ghat shared between them. Neither is surveyed venue data, and nothing in either build reads a real camera or sensor. The case study separates what is implemented, what runs on simulated data, and what is still only planned.",
  problem:
    "Crowd crushes at mass gatherings rarely come from nowhere. Density rises at a ghat or a bridge, walking speed collapses, opposing streams meet, and by the time a control room sees it on CCTV the people inside can no longer move. Control rooms need two things they usually do not have: an early, explainable signal that a zone is heading toward danger, and a concrete action, such as which exit to open or which route to send people down, that accounts for where the crowd already is.",
  whyItMatters:
    "Kumbh Mela draws some of the largest human gatherings anywhere, concentrated around a handful of ghats, gates and pontoon bridges. A few minutes of lead time and a route that avoids the densest corridor are the kind of help an operator can act on. Building it as explainable rules rather than a black box also matters: a duty officer must be able to see why a zone turned red before they close a gate.",
  objectives: [
    "Turn raw zone telemetry (density, speed, speed variance, inflow and outflow, flow reversal, bottleneck width, open incidents) into one 0–1 risk score with five readable tiers.",
    "Explain every score by returning the factors that contributed most, with units an operator understands.",
    "Warn before a zone becomes dangerous, not after: project risk 5, 10 and 15 minutes ahead and raise a flag only when the future is worse than the present.",
    "Route citizens and responders around danger by making crowd density and risk part of the path cost.",
    "Show all of it live in a command-centre dashboard and a citizen-facing app, on Android and on the web.",
  ],
  solution:
    "The web backend creates one instance of each service (risk engine, forecast engine, graph router, digital-twin venue model, scenario manager, alert manager, anonymiser, in-memory store and others) and passes them into an Express router mounted at /api. A ws WebSocketServer shares the same HTTP server. Every 2,000 ms, for each zone, the backend asks the scenario manager for telemetry, scores it with PhysicsRiskEngine, forecasts it with ForecastEngine, writes the zone's risk and density into GraphRouter, records the observation, and broadcasts one TELEMETRY_UPDATE message with zones, alerts, SOS reports and edge status. The React dashboard subscribes to that stream and falls back to REST polling every three seconds when the socket is closed. The citizen web app asks POST /api/routing/safest for a route and can raise an SOS, which creates a HIGH alert in the command centre. The Android app is a separate, self-contained build: a singleton SimulationEngine exposes StateFlows for scenes, zones, alerts, SOP actions and more, and MainActivity collects them into Compose screens for both personas.",
  role: {
    title: "Web platform author · Android co-developer",
    team:
      "Team project for TechNova S3. The Android repository (TechNova-S3) has three contributors: Kausik (6 commits, including two merges), Akash Das (1 commit) and Lilu Sethi (1 commit). The web command-centre repository (CrowdSheild) has a single committer, Kausik (20 commits, pushed together on 23 August 2026).",
    contributions: [
      "Sole committer on the web platform: the Express REST API (about 30 routes), the ws telemetry broadcast, PhysicsRiskEngine, ForecastEngine, the risk-weighted Dijkstra GraphRouter, the HMAC-SHA256 anonymiser, scenario manager, alert manager, the backend test script, the Python edge simulator and the React/Vite dashboard and citizen app.",
      "Created the Android project (commit c8ff414, about 7,260 lines, generated from a Google AI Studio Compose template and then built out): splash, onboarding, the citizen and command-centre personas, eight citizen screens and the first command panels.",
      "Wrote the first SimulationEngine: StateFlow-backed state, nine scripted demo scenes, coroutine auto-play with speed control, and the closed loop in which executing an SOP triggers a safe-route scene and then recovery.",
      "Built the first version of the Canvas venue map (VenueMapCanvas), with the Godavari drawn in, zones coloured by risk for now or +5/+10/+15 minutes, a pulsing critical zone and an animated dashed route, and the demo control bar, plus English, Hindi and Marathi string tables.",
      "Prototyped a Gemini REST integration for zone-risk analysis (commit 2bd5f51). A teammate removed it in the next commit, so it is not in the app at HEAD.",
      "Reviewed and merged both teammates' pull requests. Akash Das added the analytics, responder, event-timeline and action-review panels and expanded the simulation engine; Lilu Sethi added the separate Kotlin intelligence package (RiskEngine, PredictionEngine, VenueGraph) and its tests.",
    ],
  },
  stack: [
    { group: "Web backend", items: ["Node.js", "Express 4", "ws (WebSocket)", "Node crypto · HMAC-SHA256", "In-memory store"] },
    { group: "Web frontend", items: ["React 19", "Vite 8", "lucide-react", "Web Speech API (alert read-out)", "oxlint"] },
    { group: "Edge simulator", items: ["Python 3 (standard library only)"] },
    {
      group: "Android app",
      items: [
        "Kotlin 2.2",
        "Jetpack Compose · Material 3",
        "Kotlin Coroutines",
        "StateFlow · SharedFlow",
        "Compose Canvas",
        "Robolectric · Roborazzi · JUnit",
      ],
    },
    { group: "Planned integrations (not in code at HEAD)", items: ["CameraX", "Gemini API", "Firebase AI Logic"] },
  ],
  features: [
    {
      title: "Physics-inspired zone risk score",
      detail:
        "Seven normalised signals (density, a pressure proxy of density × speed variance, turbulence, slowdown, flow reversal, bottleneck compression, open incidents) are combined with fixed weights of 0.30, 0.25, 0.15, 0.10, 0.10, 0.05 and 0.05 into a 0–1 score mapped to LOW, GUARDED, ELEVATED, HIGH and CRITICAL. The code is real and covered by the backend test script; the telemetry it scores is simulated.",
      status: "implemented",
    },
    {
      title: "Explainable contributing factors",
      detail:
        "Every evaluation returns the share each factor contributed to the composite score, sorted, with the top three sent to the dashboard alongside values in persons/m², m/s and percent.",
      status: "implemented",
    },
    {
      title: "+5 / +10 / +15 minute forecast with early warning",
      detail:
        "Linear extrapolation of density and speed from a 30-snapshot sliding window. Each projected state is re-scored by the same risk engine, and an early warning fires when a zone is below HIGH now but projected at 0.70 or more in 10 minutes, or 0.75 or more in 15. It is rule-based extrapolation, not a trained model, and it runs on simulated telemetry.",
      status: "implemented",
    },
    {
      title: "Risk-weighted safest-route search",
      detail:
        "Dijkstra's algorithm over a nine-node venue graph in which every edge's cost grows non-linearly with its zone's density and linearly with its risk score; blocked edges cost infinity. Returns the path, distance, a density-adjusted walking time and a plain-language explanation. The graph is hand-built and the zone risk it reads is simulated.",
      status: "implemented",
    },
    {
      title: "Live telemetry over WebSocket",
      detail:
        "The backend broadcasts a full TELEMETRY_UPDATE snapshot every two seconds; the dashboard falls back to REST polling every three seconds when the socket is down. The transport is real; the payload comes from the scenario simulator.",
      status: "implemented",
    },
    {
      title: "Scenario simulator and what-if sandbox",
      detail:
        "Four scripted scenarios (Ram Ghat surge, Gate 4 blockage, pontoon-bridge flow reversal, network outage) step a target zone through hand-written density and flow profiles while other zones get baseline noise. A REST override lets the sandbox set any zone's values directly.",
      status: "simulated",
    },
    {
      title: "Alert triage, SOP actions and audit log",
      detail:
        "Operators can acknowledge, execute an SOP recommendation, resolve or mark an alert as a false positive, and every action is written to an audit log. Alerts are seeded or raised by a citizen SOS rather than generated from the risk engine, and the recommendations are pre-written text.",
      status: "prototype",
    },
    {
      title: "Track-ID pseudonymisation",
      detail:
        "Detections pass through an anonymiser that replaces track IDs with an HMAC-SHA256 token (ANON- plus 10 hex characters) and strips biometric fields; the Python edge node uses salted SHA-256. It is applied to simulated detections, and the compliance-status endpoint returns declared values, not audited controls.",
      status: "implemented",
    },
    {
      title: "Computer-vision crowd detection",
      detail:
        "The CV pipeline produces random bounding boxes, confidences, a 4×4 flow grid and an inference-latency figure with Math.random. Its model name is a label only; no detection model is loaded.",
      status: "simulated",
    },
    {
      title: "Edge node with offline buffer",
      detail:
        "A Python script generates synthetic frames, pseudonymises track IDs and keeps an in-memory buffer while the backend is unreachable. It only checks /api/status and does not post its telemetry.",
      status: "simulated",
    },
    {
      title: "Multilingual alerts and safety assistant",
      detail:
        "Alert templates and UI strings in English, Hindi, Marathi, Bengali, Tamil and Telugu. The citizen assistant matches keywords against a static knowledge base and the incident briefing is filled from templates; neither calls a language model.",
      status: "prototype",
    },
    {
      title: "Android citizen and command-centre app",
      detail:
        "Compose screens for both personas (safety map, safe route, alerts, SOS, incident report, predictions, SOP mitigation, responders, analytics, system health) driven by nine scripted scenes. Forecast values are fixed per scene and the safe-route screen chooses between two predefined routes.",
      status: "simulated",
    },
    {
      title: "Kotlin rule engine in the Android repo",
      detail:
        "A weighted 0–100 risk score, a bottleneck rule and trend extrapolation, written by teammate Lilu Sethi and unit-tested in EngineLogicTest.kt. No screen calls it yet.",
      status: "prototype",
    },
    {
      title: "On-device camera density estimation",
      detail:
        "CameraX dependencies are present but commented out in the Android build file. No camera or image-analysis code exists.",
      status: "planned",
    },
    {
      title: "Gemini briefings via Firebase AI Logic",
      detail:
        "The firebase-ai dependency is declared but never called. An earlier Retrofit-based Gemini client was committed and removed the same day.",
      status: "planned",
    },
    {
      title: "Learned spatio-temporal forecasting",
      detail:
        "The Android repo's AI_ENGINE.md describes replacing the rule-based prediction model with a trained one and says the current engine must not be presented as one.",
      status: "planned",
    },
  ],
  architecture: {
    caption:
      "Web platform data flow (CrowdSheild repo), with the separate Android build underneath. The backend engines are real code; the scenario manager is their only data source. The Android app does not talk to this backend.",
    groups: [
      { id: "sim", label: "Simulated inputs" },
      { id: "engine", label: "Decision engines · Node" },
      { id: "transport", label: "Transport" },
      { id: "clients", label: "Web clients · React" },
      { id: "android", label: "Android build · separate repo" },
    ],
    nodes: [
      { id: "scenario", label: "Scenario manager", sub: "Scripted zone telemetry", group: "sim", x: 8, y: 22 },
      { id: "twin", label: "Venue model", sub: "7 zones · 9-node graph", group: "sim", x: 8, y: 56 },
      { id: "risk", label: "PhysicsRiskEngine", sub: "7 factors · 5 tiers", group: "engine", x: 33, y: 12 },
      { id: "forecast", label: "ForecastEngine", sub: "+5 / +10 / +15 min", group: "engine", x: 33, y: 38 },
      { id: "router", label: "GraphRouter", sub: "Risk-weighted Dijkstra", group: "engine", x: 33, y: 64 },
      { id: "server", label: "Express + ws", sub: "REST /api · 2 s broadcast", group: "transport", x: 60, y: 38 },
      { id: "iccc", label: "ICCC dashboard", sub: "Live zones · alerts · SOPs", group: "clients", x: 88, y: 22 },
      { id: "citizen", label: "Citizen web app", sub: "Safe route · SOS", group: "clients", x: 88, y: 56 },
      { id: "simKt", label: "SimulationEngine", sub: "Kotlin · 9 scripted scenes", group: "android", x: 33, y: 90 },
      { id: "app", label: "Android app", sub: "Compose · 2 personas", group: "android", x: 88, y: 90 },
    ],
    edges: [
      { from: "scenario", to: "risk", label: "zone telemetry", kind: "data" },
      { from: "scenario", to: "forecast", label: "zone telemetry", kind: "data" },
      { from: "risk", to: "forecast", label: "re-scores projections", kind: "control" },
      { from: "twin", to: "router", label: "venue graph", kind: "data" },
      { from: "risk", to: "router", label: "zone risk + density", kind: "data" },
      { from: "risk", to: "server", label: "score · top factors", kind: "data" },
      { from: "forecast", to: "server", label: "projections · early warning", kind: "data" },
      { from: "router", to: "server", label: "safest route", kind: "data" },
      { from: "server", to: "iccc", label: "TELEMETRY_UPDATE", kind: "stream" },
      { from: "server", to: "citizen", label: "REST · route, SOS", kind: "data" },
      { from: "simKt", to: "app", label: "StateFlow → collectAsState", kind: "stream" },
    ],
  },
  workflow: [
    {
      title: "Pick a scenario",
      detail:
        "An operator selects one of four scripted scenarios and steps through it. The target zone follows hand-written profiles, for example Ram Ghat going from 1.8 to 4.9 persons/m² while speed falls from 1.25 to 0.35 m/s, and every other zone gets small random variation around a calm baseline.",
    },
    {
      title: "Score every zone",
      detail:
        "Every two seconds, PhysicsRiskEngine turns each zone's telemetry into a 0–1 score, a tier and its top three contributing factors.",
    },
    {
      title: "Look ahead",
      detail:
        "ForecastEngine estimates how fast density and speed are changing over the recent window, projects 5, 10 and 15 minutes ahead within physical limits, re-scores those future states and raises an early warning if the zone is heading into HIGH or CRITICAL.",
    },
    {
      title: "Re-weight the map",
      detail:
        "Each zone's risk and density are written into the router, so the next safest-route request steers around a congested ghat or bridge. The backend test script checks that a high-risk Ram Ghat pushes the Gate 4 to Exit E-3 route through the north corridor.",
    },
    {
      title: "Push, decide, record",
      detail:
        "One WebSocket message carries zones, forecasts, alerts and SOS reports to the dashboard. The operator acknowledges an alert, executes a recommended SOP or resolves it, and each step lands in the audit log. A citizen SOS creates a HIGH alert straight away.",
    },
    {
      title: "Replay the story on Android",
      detail:
        "The Android build tells the same story through nine scripted scenes, from normal flow through build-up, counter-flow, forecast, alert and rerouting to recovery. Executing an SOP plays the safe-route and recovery scenes automatically.",
    },
  ],
  decisions: [
    {
      title: "Weighted physics-inspired rules instead of a trained model",
      context:
        "There was no labelled crowd-crush data, there was a hackathon deadline, and an operator has to trust a score before acting on it.",
      choice:
        "Seven normalised signals, informed by crowd-dynamics literature (a density × speed-variance pressure proxy and a turbulence ratio), combined with fixed weights and non-linear exponents into a five-tier score that always reports its top contributing factors.",
      tradeoff:
        "Every number is explainable, but the weights and thresholds are hand-set design choices. They have not been calibrated against real incidents, so the tiers show relative danger in the simulation and are not validated thresholds.",
    },
    {
      title: "Trend extrapolation re-scored by the same engine",
      context:
        "Early warning means comparing the present with the near future on the same scale, without a forecasting model to train.",
      choice:
        "Rate of change measured over a 30-snapshot window using wall-clock time, linear projection clamped to physical limits (density 0.2–6.5 persons/m², speed 0.1–1.5 m/s), variance inflated as density rises, and each projected state passed back through PhysicsRiskEngine.",
      tradeoff:
        "Current and projected scores are directly comparable and the early-warning rule is easy to audit. Linear trends cannot anticipate sudden surges, the step changes in scripted scenarios exaggerate the slope, and the reported confidences (0.83, 0.74, 0.65) are a fixed decay with horizon rather than calibrated intervals.",
    },
    {
      title: "Put risk into the edge cost, not into a filter",
      context:
        "Evacuation routing has to avoid crowded zones without declaring them impassable, because sometimes the only way out goes through one.",
      choice:
        "Edge cost = distance × (1 + 1.2 · max(0, density − 1)^1.6) × (1 + 3.5 · risk), with infinity only for blocked edges, solved by Dijkstra with a linear scan for the next node.",
      tradeoff:
        "Routes bend smoothly around danger and still exist when every path is risky. Risk is applied per zone, so every edge in a zone is penalised equally, there is no capacity feedback that would stop everyone being sent down the same bypass, and the O(V²) scan only suits a small venue graph.",
    },
    {
      title: "Full snapshots over a plain WebSocket, with polling as a safety net",
      context:
        "The dashboard needs every zone, forecast and alert to stay consistent, and a demo cannot stall if the socket drops.",
      choice:
        "The ws library (not Socket.IO) broadcasting one complete TELEMETRY_UPDATE every two seconds, with the React context polling the REST API every three seconds while the socket is closed.",
      tradeoff:
        "Each tick is self-contained and easy to render. It resends everything rather than deltas, the socket has no authentication, and the client connects to a hard-coded localhost address, so it is a local demo rather than a deployable service.",
    },
  ],
  challenges: [
    {
      problem:
        "Showing a crush developing with no cameras, sensors or historical data to replay.",
      solution:
        "Scripted, step-by-step zone profiles (density, speed, variance, inflow and outflow, reversal, bottleneck, incidents) for four scenarios, baseline noise for the other zones, and an override endpoint for what-if testing. Everything downstream (scoring, forecasting, routing) is real computation on those inputs, and the page labels the inputs as simulated.",
    },
    {
      problem: "A score of 0.83 tells a duty officer nothing about what to do.",
      solution:
        "Each factor's contribution is divided by the composite score, sorted and returned with physical values and a severity label, so the dashboard can say 'Crowd Pressure, HIGH' rather than just showing a red tile.",
    },
    {
      problem:
        "Extrapolating a sudden step in density can project impossible crowds and fire warnings for problems already on screen.",
      solution:
        "Projections are clamped to physical limits, speed has a floor, and the early-warning flag only fires when the current score is below the HIGH tier, so it marks the future getting worse rather than repeating the present.",
    },
    {
      problem:
        "Three people building one Android app in a single day without breaking each other's screens.",
      solution:
        "All state lives in one SimulationEngine that exposes a StateFlow per slice (scene, zones, alerts, SOP actions, responders, audit log), collected once in MainActivity. Teammates added panels and a separate intelligence package against shared models and merged through pull requests. The cost is that there is no ViewModel layer, and the teammate's rule engine is not yet wired into the UI.",
    },
  ],
  snippets: [
    {
      title: "Composite risk score and five tiers",
      language: "javascript",
      source: "kausikhussain/CrowdSheild · backend/src/ai/physics_risk_engine.js",
      code: `// Abridged. clamp01(x) stands in for Math.max(0, Math.min(1, x)).
const normDensity  = Math.min(1, Math.pow(density / 4.0, 1.8));   // persons/m²
const pressure     = density * velocityVariance;                   // pressure proxy
const normPressure = Math.min(1, Math.pow(pressure / 1.6, 1.5));
const turbulence   = Math.sqrt(Math.max(0, velocityVariance)) / Math.max(0.1, velocity);
const normTurb     = Math.min(1, turbulence / 0.6);
const normSlowdown = clamp01((1.3 - velocity) / 1.1);              // 1.3 m/s ≈ free walking

const score = clamp01(
  normDensity * 0.30 + normPressure * 0.25 + normTurb * 0.15 +
  normSlowdown * 0.10 + clamp01(flowReversalIndex) * 0.10 +
  clamp01((bottleneckWidthRatio - 1) / 2) * 0.05 +
  Math.min(1, activeIncidents * 0.35) * 0.05
);

const riskLevel =
  score >= 0.80 ? "CRITICAL" : score >= 0.65 ? "HIGH" :
  score >= 0.45 ? "ELEVATED" : score >= 0.25 ? "GUARDED" : "LOW";`,
    },
    {
      title: "Early-warning rule on re-scored projections",
      language: "javascript",
      source: "kausikhussain/CrowdSheild · backend/src/ai/forecast_engine.js",
      code: `// Abridged. Rates come from the oldest of the last 30 snapshots, in real minutes.
const dtMinutes = Math.max(0.1, (Date.now() - oldest.timestamp) / 60000);
const dRho = (current.density - oldest.metrics.density) / dtMinutes;
const dV   = (current.velocity - oldest.metrics.velocity) / dtMinutes;

const projections = [5, 10, 15].map((h) => {
  const density  = Math.max(0.2, Math.min(6.5, current.density + dRho * h));
  const velocity = Math.max(0.1, Math.min(1.5, current.velocity + dV * h));
  const velocityVariance =
    current.velocityVariance * (1 + 0.12 * h * Math.max(0, density - 2.5));
  // Same engine, same scale: future and present are directly comparable.
  return riskEngine.evaluateZoneRisk({ ...current, density, velocity, velocityVariance });
});

const now = riskEngine.evaluateZoneRisk(current);
const earlyWarningActive =
  now.riskScore < 0.65 &&
  (projections[1].riskScore >= 0.70 || projections[2].riskScore >= 0.75);`,
    },
    {
      title: "Crowd-aware edge cost and Dijkstra relaxation",
      language: "javascript",
      source: "kausikhussain/CrowdSheild · backend/src/routing/graph_router.js",
      code: `calculateEdgeCost(edge) {
  if (edge.isBlocked) return Infinity;
  const zoneRisk = this.zoneRiskMap.get(edge.zoneId) || { riskScore: 0.1, density: 1.0 };
  // Non-linear crowding penalty, then a linear risk penalty
  const densityMultiplier = 1.0 + Math.pow(Math.max(0, zoneRisk.density - 1.0), 1.6) * 1.2;
  const riskMultiplier = 1.0 + zoneRisk.riskScore * 3.5;
  return edge.distanceMeters * densityMultiplier * riskMultiplier;
}

// Inside findSafestRoute(): relax each neighbour of the closest unvisited node
for (const edge of this.adjacency.get(current) || []) {
  if (!unvisited.has(edge.to)) continue;
  const cost = this.calculateEdgeCost(edge);
  if (cost === Infinity) continue;
  const total = distances.get(current) + cost;
  if (total < distances.get(edge.to)) {
    distances.set(edge.to, total);
    previous.set(edge.to, { from: current, edge });
  }
}`,
    },
    {
      title: "StateFlow simulation driving the Compose UI",
      language: "kotlin",
      source: "kausikhussain/TechNova-S3 · app/src/main/java/com/example/data/SimulationEngine.kt",
      code: `// Abridged
private val scope = CoroutineScope(Dispatchers.Default + SupervisorJob())

private val _currentScene = MutableStateFlow(DemoScene.SCENE_1_NORMAL)
val currentScene: StateFlow<DemoScene> = _currentScene.asStateFlow()

private val _zones = MutableStateFlow<List<CrowdZone>>(emptyList())
val zones: StateFlow<List<CrowdZone>> = _zones.asStateFlow()

private fun startAutoPlayLoop() {
    simulationJob?.cancel()
    simulationJob = scope.launch {
        val scenes = DemoScene.entries.toTypedArray()
        while (isActive && _isPlaying.value) {
            delay((4500 / _playbackSpeed.value).toLong().coerceAtLeast(1000L))
            val next = (scenes.indexOf(_currentScene.value) + 1) % scenes.size
            applyScene(scenes[next])
        }
    }
}

// MainActivity.kt
// val zones by simulationEngine.zones.collectAsState()`,
    },
  ],
  results: [
    "Source is public in two repositories: the web command centre (kausikhussain/CrowdSheild, 20 commits) and the Android app (kausikhussain/TechNova-S3, 8 commits from three contributors).",
    "The web backend ships a test script (backend/tests/run_tests.js) covering risk tiers, the pressure proxy, rerouting around a high-risk zone, forecast horizons, pseudonymisation and edge buffering. It was read but not executed for this case study.",
    "The Android repository includes JUnit tests for the Kotlin risk and bottleneck rules (EngineLogicTest.kt).",
    "Owner-reported: TechNova S3 2026 Grand Master Round finalist. No public source confirms this.",
  ],
  lessons: [
    "Explainability is decided by the shape of the data. Because every evaluation returns its contributing factors, the dashboard could explain a red zone without any extra work.",
    "Documentation drifts ahead of code. The web README describes YOLOv8 inference and a SQLite offline buffer that the code does not contain, which is why this page labels those parts simulated and treats the code as the source of truth.",
    "A linear forecast is a reasonable baseline only with clamps, decaying confidence and a rule that compares the future with the present. The hard part of a real system is calibration data, not the formula.",
    "Engines that no screen calls add nothing to the demo. In the Android repo the teammate's rule engine is tested but unused; integrating first and refining later would have put it on screen.",
    "Shared singleton StateFlows let three people build in parallel on one day, but they are not lifecycle-aware. A ViewModel layer is the first thing to add before this grows.",
  ],
  future: [
    "Replace scripted telemetry with real ingestion: on-device density estimation with CameraX on Android or an edge detection model, feeding the telemetry schema the engines already accept.",
    "Calibrate the risk weights, tier thresholds and early-warning rule against published crowd-dynamics data and recorded footage before any real use.",
    "Raise alerts automatically from the risk and forecast output, and enforce the role and permission table that is already defined in the backend on its API routes and socket.",
    "Give both builds one decision core, either by porting the router and risk engine to Kotlin or by having the Android app consume the backend's WebSocket stream.",
    "Add operator briefings from Gemini through Firebase AI Logic, grounded in the engine's output and falling back to the existing templates.",
  ],
  links: [
    { label: "Web platform source (repo: CrowdSheild)", href: "https://github.com/kausikhussain/CrowdSheild", kind: "github" },
    { label: "Android app source (repo: TechNova-S3)", href: "https://github.com/kausikhussain/TechNova-S3", kind: "github" },
  ],
  kaiPrompts: [
    "How does CrowdShield's risk engine score a zone?",
    "What in CrowdShield is implemented, what is simulated and what is planned?",
    "How does the risk-weighted routing choose a safe exit?",
    "What did Kausik build on CrowdShield, and what did his teammates build?",
  ],
  sources: [
    "https://github.com/kausikhussain/CrowdSheild",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/server.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/ai/physics_risk_engine.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/ai/forecast_engine.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/routing/graph_router.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/privacy/anonymizer.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/simulation/scenario_manager.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/src/ai/cv_pipeline.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/backend/tests/run_tests.js",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/frontend/src/context/AppContext.jsx",
    "https://raw.githubusercontent.com/kausikhussain/CrowdSheild/HEAD/edge_node/edge_analyzer.py",
    "https://github.com/kausikhussain/TechNova-S3",
    "https://api.github.com/repos/kausikhussain/TechNova-S3/contributors",
    "https://raw.githubusercontent.com/kausikhussain/TechNova-S3/HEAD/app/build.gradle.kts",
    "https://raw.githubusercontent.com/kausikhussain/TechNova-S3/HEAD/app/src/main/java/com/example/data/SimulationEngine.kt",
    "https://raw.githubusercontent.com/kausikhussain/TechNova-S3/HEAD/AI_ENGINE.md",
    "https://raw.githubusercontent.com/kausikhussain/TechNova-S3/HEAD/metadata.json",
  ],
};
