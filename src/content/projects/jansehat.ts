import type { Project } from "../types";

/**
 * JanSehat: multilingual rural telemedicine prototype (team project, fork).
 *
 * Verification notes: docs/verification/jansehat.md
 * Ground truth: kausikhussain/Jansehat is a fork of kunalsanga/Jansehat. 77 commits:
 * kunalsanga 52, Mugdha-Naik 17, kausikhussain 4, AdamSonja 3, Soumili24 1.
 * Kausik's verifiable work: dfef9f9 (HospitalNavigation pharmacy search, simplified filters,
 * Google Maps hand-off) and 653feea (i18n with saved language, merged upstream as PR #8).
 * fb52c0e carries upstream changes and is not credited to him here.
 *
 * Not in the code (never claim): WebRTC calls, Twilio/SMS, Socket.IO, IndexedDB, offline record
 * sync, a PWA, Next.js, MongoDB in the app, a trained triage model, persisted patient records.
 */
export const jansehat: Project = {
  slug: "jansehat",
  title: "JanSehat",
  tagline: "Multilingual telemedicine prototype for rural Punjab: symptom guidance, maps, voice",
  summary:
    "A team-built telemedicine web app for villages around Nabha, Punjab, with an LLM symptom checker (local Qwen 2.5 via Ollama, or Gemini), Gemini-powered voice navigation and a hospital and pharmacy finder in English, Hindi and Punjabi. Kausik contributed the saved-language i18n work, merged upstream as PR #8, and the pharmacy search and Google Maps hand-off in the navigation map.",
  categories: ["ai", "web"],
  featured: true,
  order: 2,
  year: "2025",
  status: { label: "Prototype · team project", tone: "prototype" },
  recognition: "Smart India Hackathon 2025 — National Finalist (team)",
  accent: "#3ddc97",
  visual: "telemed-flow",
  visualCaption:
    "Illustrative flow from choosing a language to describing symptoms to finding the nearest pharmacy. Not a screenshot of the app. On the live deployment the AI chat only answers when a model endpoint is reachable, because the chat screen calls a local Ollama server.",

  overview:
    "JanSehat ('people's health') is a telemedicine prototype aimed at the villages around Nabha in Punjab's Patiala district, where the nearest doctor or pharmacy can be a long trip away and many patients are more comfortable in Hindi or Punjabi than English. The team built it as a React and Vite single-page app with a small Express API: a symptom checker backed by a local Qwen 2.5 model or Google Gemini, voice commands that move around the app, a map of nearby hospitals and pharmacies, an emergency mode, and UI-only screens for records, medicines, video consultation and role-based logins. Kausik's part was specific: making the language choice stick across sessions and screens, and turning the navigation map into a pharmacy finder that hands directions to Google Maps.",
  problem:
    "In rural Punjab, getting care starts before the consultation: working out whether a symptom needs a doctor today, which facility is close enough, and whether the pharmacy there is open. Most health apps assume English, a fast connection and a city. A patient who reads Punjabi, on a 2G connection, outside Nabha, gets little help from them.",
  whyItMatters:
    "Language and distance are the first barriers in rural healthcare, ahead of any clever model. An interface that remembers that a user reads Punjabi, and a map that answers 'where is the nearest pharmacy to this hospital', remove real friction. A symptom checker that says clearly when to go to a hospital, with emergency numbers one tap away, is useful even when it is framed honestly as preliminary guidance rather than diagnosis.",
  objectives: [
    "Let patients use the app in English, Hindi or Punjabi, and keep that choice between visits.",
    "Give preliminary, structured symptom guidance with an explicit urgency level and a clear route to emergency care.",
    "Find nearby hospitals and pharmacies from the user's real location and hand off turn-by-turn directions.",
    "Keep working on weak connections by degrading the map instead of failing.",
    "Let users who cannot type easily move around the app by voice.",
  ],
  solution:
    "The React 19 SPA (Vite, React Router, Tailwind) talks to a small Express 5 API, which runs as Vercel serverless functions in production. The symptom chat streams from an OpenAI-compatible Ollama endpoint running Qwen 2.5; the alternative path calls POST /api/symptom-check, where the server tries Ollama first and falls back to Gemini 1.5 Flash, and the browser can rotate across three Gemini models before returning a clearly flagged canned answer. The prompt forces bold sections, including an URGENCY LEVEL, which the UI parses to open an emergency modal with 108 and 104 call buttons. Voice commands go through the Web Speech API to a Gemini prompt that must return strict JSON describing an intent, with keyword matching as the fallback. The map combines OpenStreetMap tiles and Overpass results with Google Places and Directions through a server-side proxy that keeps the key off the client. Kausik's work sits in the i18n layer and inside that map component.",
  role: {
    title: "Contributor · localisation and pharmacy navigation",
    team:
      "Team project, built for Smart India Hackathon 2025 (owner-reported). The repository is Kausik's fork of kunalsanga/Jansehat. By commit count: kunalsanga 52, Mugdha-Naik 17, kausikhussain 4, AdamSonja 3, Soumili24 1. From the commit history, kunalsanga led the LLM integration, maps, voice assistant and deployment; AdamSonja added the Spring Boot backend; Mugdha-Naik built the login and pharmacist screens; Soumili24 built the doctor screens.",
    contributions: [
      "Changed the shared i18next setup to start from a saved language instead of always English. The branch kausik1314/i18n-integration was merged into the team repository as PR #8.",
      "Localised the role-selection screen in English, Hindi and Punjabi with a one-tap switch that cycles through the three languages and saves the choice in localStorage, and localised Patient Login and Health Records in English and Hindi.",
      "Reworked HospitalNavigation into a pharmacy finder (commit dfef9f9, +141/−45): pharmacies are the default filter, and the filter is simplified to hospitals and pharmacies.",
      "Moved the Google Places search onto an explicit search centre that starts at the user's geolocation and falls back to Nabha when location is unavailable or denied.",
      "Added 'View pharmacies near this location' on hospital cards, which re-centres the search on that hospital and flies the map there.",
      "Replaced the unused in-map routing control with a direct Google Maps directions hand-off from every marker and popup, using the detected position as the origin.",
    ],
  },
  stack: [
    { group: "Frontend (team)", items: ["React 19", "Vite 7", "React Router 7", "Tailwind CSS 3", "react-markdown"] },
    { group: "Localisation (Kausik)", items: ["i18next", "react-i18next", "localStorage persistence"] },
    {
      group: "Maps & location",
      items: [
        "Leaflet · react-leaflet",
        "OpenStreetMap · Overpass API",
        "Google Places · Directions (server proxy)",
        "Google Static Maps",
        "Geolocation API",
      ],
    },
    { group: "AI & voice (team)", items: ["Ollama · Qwen 2.5", "Gemini (@google/generative-ai)", "Web Speech API"] },
    { group: "Server", items: ["Node.js", "Express 5", "Vercel serverless functions", "Docker"] },
    { group: "Separate backend (not connected)", items: ["Java 17", "Spring Boot 3.5", "STOMP over WebSocket", "JPA · PostgreSQL"] },
  ],
  features: [
    {
      title: "English, Hindi and Punjabi interface",
      detail:
        "i18next resources in three languages, plus Kausik's per-screen dictionaries with a saved choice for role selection (EN/HI/PA), patient login and health records (EN/HI). The shared i18next setup reads a saved language on start, but the top-bar switcher does not save to that key yet. Punjabi coverage is partial: about a dozen keys fall back to English.",
      status: "implemented",
    },
    {
      title: "Pharmacy and hospital finder",
      detail:
        "Leaflet map centred on the user's location with a Nabha fallback. Facilities come from Overpass (OpenStreetMap) and Google Places, merged and de-duplicated. Kausik's work made pharmacies the default, re-centred the Places search on the user or a chosen hospital, and added the Google Maps hand-off.",
      status: "implemented",
    },
    {
      title: "In-app driving route",
      detail:
        "Routes from Google Directions are fetched through the server proxy, decoded client-side and drawn as a polyline on the Leaflet map.",
      status: "implemented",
    },
    {
      title: "Low-bandwidth map mode",
      detail:
        "When the browser reports a 2G connection or data saver, or routing fails, the page switches to a Google Static Map and registers a service worker that caches those map images (cache first, refreshed in the background). Nothing else is cached offline.",
      status: "implemented",
    },
    {
      title: "AI symptom checker",
      detail:
        "A streaming chat to Qwen 2.5 on a local Ollama server, plus a server endpoint that tries Ollama and then Gemini 1.5 Flash, and client-side rotation across three Gemini models with a flagged canned fallback. The output is prompt-based preliminary guidance, not a validated triage model. On the public site the chat needs a reachable model endpoint.",
      status: "prototype",
    },
    {
      title: "Urgency detection and emergency hand-off",
      detail:
        "The UI reads the URGENCY LEVEL section of the model's answer; 'high', 'critical', 'emergency' or 'immediate' opens an emergency modal with 108 and 104 call buttons and a jump to the hospital map. It depends on the model following the format.",
      status: "prototype",
    },
    {
      title: "Voice navigation",
      detail:
        "Speech recognition turns a spoken request into text, a Gemini prompt classifies it into one of a fixed set of intents as strict JSON, and the app navigates and answers with speech synthesis in the detected language. Below 0.6 confidence it asks the user to repeat; without Gemini it falls back to keyword matching.",
      status: "implemented",
    },
    {
      title: "Emergency mode",
      detail:
        "Captures GPS (or an IP-based estimate), stores the alert locally and opens Google Maps to share the location. The 'ASHA worker notified' message is a fixed alert, and the ASHA calendar only sees alerts raised in the same browser. No SMS or call is placed.",
      status: "prototype",
    },
    {
      title: "Video consultation",
      detail:
        "Shows the patient's own camera preview; the doctor 'joins' after a three-second timer and appears as a placeholder. There is no peer connection or signalling in the app.",
      status: "simulated",
    },
    {
      title: "Health records and medicine availability",
      detail:
        "Records are hard-coded sample data, and the medicine page filters and sorts a fixed list of 30 items behind a simulated loading delay. Nothing is fetched or saved.",
      status: "simulated",
    },
    {
      title: "Role-based login and sign-up",
      detail:
        "Patient, ASHA worker, doctor and pharmacist screens with client-side validation only. Sign-up does not create an account.",
      status: "prototype",
    },
    {
      title: "Spring Boot backend",
      detail:
        "JPA entities for patients, doctors, appointments, prescriptions and more, REST controllers, a STOMP signalling relay and a village-to-hospital lookup for the Nabha area. The React app does not call it.",
      status: "prototype",
    },
    {
      title: "Persistent records and real consultations",
      detail:
        "Wiring the React app to the backend so that sign-ups, records and consultations are stored, and replacing the simulated call with a real peer connection.",
      status: "planned",
    },
  ],
  architecture: {
    caption:
      "How the React app, the Express API and external services connect. Highlighted nodes contain Kausik's commits: the saved-language i18n layer, and the pharmacy search and Google Maps hand-off inside the team's map component. The Spring Boot service in the same repository is not called by the app and is left out.",
    groups: [
      { id: "own", label: "Kausik's contributions" },
      { id: "client", label: "Browser · React SPA (team)" },
      { id: "server", label: "Express API / Vercel functions" },
      { id: "ext", label: "External services" },
    ],
    nodes: [
      { id: "i18n", label: "i18n layer", sub: "EN · HI · PA, saved choice", group: "own", x: 8, y: 16 },
      { id: "spa", label: "React 19 SPA", sub: "Vite · React Router", group: "client", x: 8, y: 58 },
      { id: "symptom", label: "Symptom checker", sub: "Streaming chat · urgency parse", group: "client", x: 34, y: 14 },
      { id: "voice", label: "Voice navigation", sub: "Web Speech → intent JSON", group: "client", x: 34, y: 44 },
      { id: "nav", label: "Hospital & pharmacy map", sub: "Pharmacy search · Maps hand-off", group: "own", x: 34, y: 78 },
      { id: "server", label: "Express API", sub: "/api/symptom-check · /api/maps", group: "server", x: 62, y: 62 },
      { id: "ollama", label: "Ollama · Qwen 2.5", sub: "Local model", group: "ext", x: 90, y: 10 },
      { id: "gemini", label: "Gemini API", sub: "Fallback · voice intents", group: "ext", x: 90, y: 36 },
      { id: "gmaps", label: "Google Places · Directions", sub: "Key kept server-side", group: "ext", x: 90, y: 62 },
      { id: "osm", label: "OSM tiles · Overpass", sub: "Facilities near Nabha", group: "ext", x: 90, y: 88 },
    ],
    edges: [
      { from: "i18n", to: "spa", label: "language on start", kind: "control" },
      { from: "spa", to: "symptom", kind: "control" },
      { from: "spa", to: "voice", kind: "control" },
      { from: "spa", to: "nav", kind: "control" },
      { from: "symptom", to: "ollama", label: "SSE stream", kind: "stream" },
      { from: "symptom", to: "server", label: "POST symptoms", kind: "data" },
      { from: "server", to: "ollama", label: "Qwen first", kind: "data" },
      { from: "server", to: "gemini", label: "fallback", kind: "data" },
      { from: "voice", to: "gemini", label: "classify intent", kind: "data" },
      { from: "nav", to: "server", label: "nearby · route", kind: "data" },
      { from: "server", to: "gmaps", label: "proxied", kind: "data" },
      { from: "nav", to: "osm", label: "tiles · Overpass", kind: "data" },
    ],
  },
  workflow: [
    {
      title: "Choose a language once",
      detail:
        "On the role-selection screen one button cycles English, Hindi and Punjabi. The choice is saved in localStorage and restored the next time the login and records screens load.",
    },
    {
      title: "Describe the symptoms",
      detail:
        "Typed or spoken, the description goes to the language model, which answers in fixed sections: possible conditions, urgency level, recommended actions, when to seek immediate care and general advice, with disclaimers.",
    },
    {
      title: "Act on urgency",
      detail:
        "If the urgency section reads high or critical, an emergency modal offers 108 and 104 call buttons and a shortcut to the hospital map.",
    },
    {
      title: "Find care nearby",
      detail:
        "The map locates the user (or falls back to Nabha), lists pharmacies by default, and can switch to hospitals. From a hospital card, one tap shows the pharmacies around it.",
    },
    {
      title: "Get there",
      detail:
        "Tapping a facility draws the Google Directions route on the map and opens turn-by-turn directions in Google Maps from the user's position. On 2G or data saver, a cached static map replaces the interactive one.",
    },
  ],
  decisions: [
    {
      title: "Hand turn-by-turn navigation to Google Maps (Kausik)",
      context:
        "The map rendered a Leaflet routing control whenever no Google Directions route was loaded, duplicating the team's Google route and adding routing work to low-end phones.",
      choice:
        "Remove the routing control and open Google Maps directions straight from each marker and popup, with the detected position as the origin, while keeping the in-app Google polyline.",
      tradeoff:
        "Patients get directions in an app they already know, with less code to maintain. They leave JanSehat to navigate, and when location is denied the origin falls back to the centre of Nabha, which can be the wrong starting point.",
    },
    {
      title: "Separate the search centre from the user's position (Kausik)",
      context:
        "Nearby search always ran around the user's location, so there was no way to ask 'which pharmacies are near this hospital?', and the first search could fire before geolocation had answered.",
      choice:
        "A dedicated fetchCenter state that starts empty, is set by geolocation (or the Nabha fallback), can be moved to a chosen hospital, and is reset when the route is cleared. The Places query depends on it.",
      tradeoff:
        "The pharmacy-near-hospital flow becomes one small state change. There are now two location states to keep consistent, and the clear-route handler re-centres the map using the previous render's value. The Overpass query still searches around Nabha rather than the new centre.",
    },
    {
      title: "Per-screen dictionaries next to the shared i18next resources (Kausik)",
      context:
        "The login and records screens he was localising had hard-coded English, the shared i18next resources were maintained by teammates, and the whole team was committing to the same repository within a single day.",
      choice:
        "Self-contained translation objects in Role Selection, Patient Login and Health Records that read and write an appLanguage key, plus a change to the global i18next setup so it starts from a saved language.",
      tradeoff:
        "The screens were translated quickly without merge conflicts in the shared file. Two mechanisms and two storage keys (appLanguage and preferredLanguage) now exist, and the top-bar switcher writes neither, so a language change in one part of the app does not reach the other. One i18next namespace with one saved key is the clean fix.",
    },
    {
      title: "Local model first, hosted model as fallback (team)",
      context:
        "Hosted-model quotas are small, a live demo cannot hinge on one network call, and health questions are sensitive.",
      choice:
        "Qwen 2.5 on a local Ollama server is tried first; the server falls back to Gemini 1.5 Flash, and the client rotates across three Gemini models with three-second spacing before returning a clearly flagged canned answer.",
      tradeoff:
        "On a machine running Ollama the checker works without internet, and it degrades gracefully when quota runs out. Visitors to the public site have no local Ollama, so the chat screen cannot answer for them, and the client-side fallback needs a browser-visible API key.",
    },
  ],
  challenges: [
    {
      problem: "Interactive tile maps barely load on the 2G connections common in rural areas.",
      solution:
        "The team's map checks navigator.connection for 2G or data saver and switches to a single Google Static Map image, cached by a small service worker with a cache-first, refresh-in-background strategy.",
    },
    {
      problem: "No single source lists every clinic and pharmacy around Nabha.",
      solution:
        "The team merges OpenStreetMap results from Overpass (hospitals, clinics and pharmacies within 8 km) with Google Places Nearby (7 km) and removes duplicates by name and coordinates.",
    },
    {
      problem:
        "Geolocation is asynchronous and often denied, so the first search could run around the wrong place or never re-run.",
      solution:
        "Kausik made the search centre start empty and get set exactly once by the geolocation success or failure callback (falling back to Nabha). The Nabha re-centring component only renders when no position is known, and the marker layer is keyed by the active filter so markers refresh when it changes.",
    },
    {
      problem: "Language-model output is free text, but the UI has to react to emergencies and voice intents reliably.",
      solution:
        "The team's prompts fix the structure: bold section headers including URGENCY LEVEL for symptoms, and strict JSON with a fixed set of intents for voice. The UI parses the urgency section, salvages JSON from stray code fences with a regex, and asks the user to repeat when confidence is below 0.6.",
    },
  ],
  snippets: [
    {
      title: "Search centre and 'pharmacies near this hospital'",
      language: "jsx",
      source: "kausikhussain/Jansehat · src/components/HospitalNavigation.jsx (commit dfef9f9)",
      code: `// Abridged
const [selectedType, setSelectedType] = useState('pharmacy')  // pharmacies first
const [fetchCenter, setFetchCenter] = useState(null)          // where Places searches

useEffect(() => {
  if (!navigator.geolocation) { setFetchCenter(NABHA_COORDS); return }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      setCurrentPosition(coords)
      setFetchCenter(coords)                                   // search around the user
    },
    () => { setCurrentPosition(null); setFetchCenter(NABHA_COORDS) },  // denied: Nabha
    { enableHighAccuracy: true, timeout: 5000 }
  )
}, [])

// "View pharmacies near this location" on a hospital card
const focusOnPharmacies = (hospitalCoords) => {
  setSelectedType('pharmacy')
  setFetchCenter(hospitalCoords)        // Places search re-runs around the hospital
  clearRoute()
  mapRef.current?.flyTo([hospitalCoords.lat, hospitalCoords.lng], 15)
}`,
    },
    {
      title: "Saved language with a one-tap switch",
      language: "jsx",
      source: "kausikhussain/Jansehat · src/components/LoginRoleSelection.jsx and src/i18n.js (commit 653feea, PR #8)",
      code: `// Abridged
const TRANSLATIONS = {
  en: { header: 'Select your role to login', signup_button: 'Sign up', name: 'English' },
  hi: { header: 'लॉगिन करने के लिए अपनी भूमिका चुनें', signup_button: 'साइन अप करें', name: 'हिन्दी' },
  pa: { header: 'ਲਾਗਇਨ ਕਰਨ ਲਈ ਆਪਣੀ ਭੂਮਿਕਾ ਚੁਣੋ', signup_button: 'ਸਾਈਨ ਅੱਪ ਕਰੋ', name: 'ਪੰਜਾਬੀ' },
}

// Restore the saved choice on first render, default to English
const [language, setLanguage] = useState(() => localStorage.getItem('appLanguage') || 'en')

// Persist every change
useEffect(() => { localStorage.setItem('appLanguage', language) }, [language])

// One tap cycles en → hi → pa → en
const handleLanguageChange = () => {
  const keys = Object.keys(TRANSLATIONS)
  setLanguage(keys[(keys.indexOf(language) + 1) % keys.length])
}

// src/i18n.js: the shared i18next instance also starts from a saved language
const savedLanguage = localStorage.getItem('preferredLanguage') || 'en'
i18n.use(initReactI18next).init({ resources, lng: savedLanguage, fallbackLng: 'en' })`,
    },
    {
      title: "Local-first model with hosted fallback (team code)",
      language: "javascript",
      source: "kausikhussain/Jansehat · server.js",
      code: `// Abridged. POST /api/symptom-check
let text = await runWithOllama(prompt)      // Qwen 2.5 on Ollama when enabled
let modelSource = text ? 'ollama-qwen' : null

if (!text) {
  if (!genAI) {
    return res.status(503).json({
      error: 'AI service not available. Please start Ollama or add a Gemini API key.',
    })
  }
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
  const result = await model.generateContent(prompt)
  text = (await result.response).text()
  modelSource = 'gemini'
}

res.json({ success: true, analysis: text, timestamp: new Date().toISOString(), modelSource })`,
    },
  ],
  results: [
    "Deployed at https://jansehat.vercel.app (responded with HTTP 200 on 7 November 2026). The AI chat answers only when a model endpoint is reachable.",
    "Kausik's i18n branch (kausik1314/i18n-integration) was merged into the team repository kunalsanga/Jansehat as PR #8.",
    "Owner-reported: the team reached the Smart India Hackathon 2025 national finals. No public source confirms this.",
  ],
  lessons: [
    "Contributing to a fast-moving team repository is mostly about scope. Small, self-contained changes (one component, one pull request) were the ones that merged cleanly while five people pushed to the same codebase on the same day.",
    "Localisation needs one source of truth. Two storage keys and two translation mechanisms worked for a demo but would confuse users in a real deployment.",
    "Location is a product decision as much as an API call. Choosing what the map searches around (the user, a hospital, or a default town) changes what the feature means.",
    "A prompt-defined output format is a contract that the UI then depends on. If the model drops the URGENCY LEVEL header, the emergency path stays silent, so this needs a stricter schema and a safe default.",
  ],
  future: [
    "Merge the per-screen dictionaries into one i18next namespace with a single saved-language key that every language switch writes, and finish the missing Punjabi strings.",
    "Run the Overpass query around the same search centre as Google Places, so 'pharmacies near this hospital' covers both data sources.",
    "Point the chat at a hosted model endpoint by default so the public deployment can answer, keeping local Ollama as an option.",
    "Connect the React app to the Spring Boot backend for real accounts and records, and replace the simulated consultation with a real peer-to-peer call.",
  ],
  links: [
    { label: "Source (Kausik's fork)", href: "https://github.com/kausikhussain/Jansehat", kind: "github" },
    { label: "Live deployment", href: "https://jansehat.vercel.app/", kind: "live" },
    { label: "Team repository", href: "https://github.com/kunalsanga/Jansehat", kind: "github" },
    { label: "PR #8 · i18n integration", href: "https://github.com/kunalsanga/Jansehat/pull/8", kind: "other" },
  ],
  kaiPrompts: [
    "What exactly did Kausik contribute to JanSehat?",
    "How does JanSehat's symptom checker choose between Qwen and Gemini?",
    "How does the pharmacy finder decide where to search?",
    "Which JanSehat features are real and which are simulated?",
  ],
  sources: [
    "https://api.github.com/repos/kausikhussain/Jansehat",
    "https://api.github.com/repos/kausikhussain/Jansehat/contributors",
    "https://api.github.com/repos/kausikhussain/Jansehat/commits?author=kausikhussain&per_page=20",
    "https://api.github.com/repos/kausikhussain/Jansehat/commits/dfef9f9",
    "https://api.github.com/repos/kausikhussain/Jansehat/commits/653feea",
    "https://github.com/kunalsanga/Jansehat/pull/8",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/server.js",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/src/services/aiService.js",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/src/components/HospitalNavigation.jsx",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/src/components/SymptomChecker.jsx",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/src/components/videoConsultation.jsx",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/src/components/HealthRecords.jsx",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/src/i18n.js",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/public/static-map-sw.js",
    "https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/pom.xml",
    "https://jansehat.vercel.app/",
  ],
};
