# JanSehat: claim verification

Case-study file: `src/content/projects/jansehat.ts`
Verified on 2026-11-07 against `docs/research/verified-facts.json` (entries 1 and 5) and a read-only clone of https://github.com/kausikhussain/Jansehat (nothing was executed).

Abbreviation: `JS/` = `https://raw.githubusercontent.com/kausikhussain/Jansehat/HEAD/`.

## Claims and evidence

| Claim on the page | Evidence |
| --- | --- |
| Fork of kunalsanga/Jansehat; team project | https://api.github.com/repos/kausikhussain/Jansehat (`fork: true`, parent kunalsanga/Jansehat) |
| Commit counts kunalsanga 52, Mugdha-Naik 17, kausikhussain 4, AdamSonja 3, Soumili24 1 | https://api.github.com/repos/kausikhussain/Jansehat/contributors |
| Teammate roles (LLM, maps, voice, deploy / Spring backend / login and pharmacist UI / doctor UI) | Commit history summary, research entry 1 `collaborators_or_team` |
| All team commits on one day (2025-12-08 UTC) | https://api.github.com/repos/kausikhussain/Jansehat/commits?per_page=100 |
| Kausik's commits: dfef9f9, 653feea, merge 9b0e62d; fb52c0e not credited (contains upstream work) | https://api.github.com/repos/kausikhussain/Jansehat/commits?author=kausikhussain&per_page=20; `git log --author=kausik` |
| i18n branch kausik1314/i18n-integration merged as PR #8 | https://github.com/kunalsanga/Jansehat/pull/8 (HTTP 200 on 2026-11-07); merge commit 3f263fd "Merge pull request #8 from kausik1314/i18n-integration" |
| Shared i18next init reads `preferredLanguage` from localStorage instead of a fixed 'en' | `git show 653feea -- src/i18n.js`; `JS/src/i18n.js` line 620 |
| Nothing writes `preferredLanguage`; TopBar calls `i18n.changeLanguage` without saving | `git grep preferredLanguage HEAD` (one read only); `JS/src/components/TopBar.jsx` |
| Role selection localised EN/HI/PA, one-tap cycle, saved under `appLanguage` | `git show 653feea -- src/components/LoginRoleSelection.jsx` |
| Patient Login and Health Records localised EN/HI | `JS/src/components/PatientLogin.jsx`, `JS/src/components/HealthRecords.jsx` (only `en` and `hi` dictionaries) |
| Shared resources in en/hi/pa; Punjabi missing about 12 keys | `JS/src/i18n.js`; research entry 1 |
| dfef9f9: +141/−45 in HospitalNavigation.jsx only | `git show --stat dfef9f9` |
| Default filter set to pharmacy; filter reduced to hospitals and pharmacies | `git show dfef9f9` (`useState('pharmacy')`, removed `all` and `diagnostic` options) |
| `fetchCenter` state: null at start, set by geolocation success, or Nabha on failure / no API; drives Google Places query | `git show dfef9f9` |
| "View Pharmacies Near This Location" button on hospital cards → `focusOnPharmacies` re-centres and flies map | `git show dfef9f9` |
| Removed `RoutingControl` render; marker click opens Google Maps directions with detected origin | `git show dfef9f9` |
| `RecenterOnNabha` only rendered without a position; markers keyed by filter | `git show dfef9f9` |
| Clear-route re-centres with the previous render's `fetchCenter` | `git show dfef9f9` (`setFetchCenter(...)` then `setView([fetchCenter.lat, ...])` in the same handler) |
| Overpass query is centred on NABHA_COORDS, not on fetchCenter | `JS/src/components/HospitalNavigation.jsx` lines 118–120 |
| Overpass 8 km + Google Places 7 km merged and de-duplicated; Directions polyline decoded client-side | research entry 1 `engineering_details` |
| 2G / saveData or routing failure → Static Map + service worker caching static map images (cache-first, background refresh) | `JS/src/components/HospitalNavigation.jsx` line 97; `JS/public/static-map-sw.js` |
| Server: Ollama Qwen 2.5 first, Gemini 1.5 Flash fallback, 503 if neither | `JS/server.js` lines 24–109 |
| Client: chat streams from `localhost:11434/v1/chat/completions` (SSE) | `JS/src/services/aiService.js` lines 14, 143–211; `SymptomChecker.jsx` line 156 |
| Client Gemini rotation over gemini-2.0-flash-lite / 2.0-flash / 2.5-flash-lite, 3 s spacing, flagged canned fallback | `JS/src/services/aiService.js` lines 43–140, 244–310 |
| Prompt sections incl. URGENCY LEVEL; UI opens emergency modal on high/critical/emergency/immediate; 108 and 104 call buttons | `JS/server.js` lines 61–91; `JS/src/components/SymptomChecker.jsx` lines 77–98, 389–395 |
| Voice: Web Speech API → Gemini strict-JSON intent, regex salvage, < 0.6 confidence clarification, keyword fallback | `JS/src/services/aiService.js` lines 313–390; research entry 1 (`VoiceCommandMic.jsx`) |
| Video consultation: local getUserMedia preview, doctor "joins" after 3 s, no RTCPeerConnection | `JS/src/components/videoConsultation.jsx`; research entry 1 |
| Health records hard-coded; medicine page fixed list of 30 with simulated 400 ms delay | `JS/src/components/HealthRecords.jsx`; research entry 1 (`MedicineAvailability.jsx`) |
| Emergency mode: GPS/IP fallback, localStorage feed, fixed "ASHA notified" alert, no SMS | research entry 1 (`EmergencyMode.jsx`, `AshaCalendar.jsx`) |
| Login/sign-up UI only | research entry 1 (`PatientSignup.jsx`, `App.jsx`) |
| Spring Boot 3.5 / Java 17 backend with JPA entities, STOMP relay, village routing; not called by the React app | `JS/pom.xml`; research entry 1 `architecture_notes` |
| Stack: React 19, Vite 7, React Router 7, Tailwind 3, react-markdown, Express 5, Leaflet, i18next, Docker, Vercel functions | `JS/package.json`; `JS/Dockerfile`; `JS/vercel.json` |
| Maps key kept server-side via proxy | `JS/api/mapsProxy.js` |
| Client fallback needs a browser-visible key | `aiService.js` uses `GEMINI_API_KEY` from `config.js` / `VITE_GEMINI_API_KEY` |
| Live deployment https://jansehat.vercel.app/ responds | HTTP 200 on 2026-11-07 (checked during this task); research entry 1 |
| Target region Nabha, Punjab | `HospitalNavigation.jsx` `NABHA_COORDS`; `VillageRoutingService.java` |
| Not claimed: WebRTC calls, Twilio, Socket.IO, IndexedDB, PWA, Next.js, trained triage model | research entry 1 `contradictions_with_brief` |

## Owner must confirm

- **Smart India Hackathon 2025 — National Finalist (team).** No public source names JanSehat or the team as a finalist. The commit dates (2025-12-08, the Grand Finale start date) and the Java package `com.sih.telemed` are consistent with an SIH build but are not proof. The page shows it as owner-reported. Keep the certificate or portal result on file.
- **GitHub handle `kausik1314`.** The page credits the PR #8 branch (`kausik1314/i18n-integration`) to Kausik, based on the shared commit email. The owner should confirm the account is his.
- **Team description.** The README names no team, and the page describes teammates by GitHub handle and commit history only. The owner may want to add the SIH team name.
- **Live AI chat.** The chat screen calls `localhost:11434`, so ordinary visitors to jansehat.vercel.app will not get AI answers. The page says this. If the deployed build differs from this fork, for example if upstream changed after 2025-12-08, the owner should check it in a browser.
- **Upstream drift.** kunalsanga/Jansehat was pushed as late as 2026-10-13, so the upstream code may differ from this fork. The page describes the fork.
- **Security (not on the page; action recommended):** the fork commits a `.env` file and `application.properties` with credentials, and research reports live-looking Gemini and Google Maps keys in commit history. These keys should be rotated. The page links the repository but does not link those files.
- **License.** The README says MIT, but the repository has no license file. The page makes no license claim.
