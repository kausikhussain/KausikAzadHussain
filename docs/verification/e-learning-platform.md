# Verification: E-Learning Platform / Pravaah LMS (`src/content/projects/e-learning-platform.ts`)

Checked on 2026-11-07 against https://github.com/kausikhussain/E-learning-platform at HEAD. Raw files: `https://raw.githubusercontent.com/kausikhussain/E-learning-platform/HEAD/<path>`.

| Claim on the page | Evidence |
| --- | --- |
| Team project credited to Team Phoenix Debuggers | `legacy_app/index.html` footer: "Developed with … by Team Phoenix Debuggers"; "© 2025 Pravaah LMS" |
| 2026 rewrite authored by Kausik | Only one commit in history, `bf54dc5` "Initialize project" (2026-03-06) by kausikhussain (git name kausik1314): https://api.github.com/repos/kausikhussain/E-learning-platform/commits?per_page=20 |
| Repo created 2025-04-05 | https://api.github.com/repos/kausikhussain/E-learning-platform |
| Recognition "IIT Bhubaneswar Hackathon 2025 — Participant" | **Owner-reported** (old portfolio and resume). Circumstantial support: Pravaah'25 ran 3–6 April 2025 with a Web Hackathon ([IIT BBS press release](https://www.iitbbs.ac.in/wp-content/uploads/2025/05/Press-Release-‘Pravaah-The-Cultural-Technopreneurship-Annual-Fest-of-IIT-Bhubaneswar-inaugurated-with-grandeur.pdf)), and the repo was created during the fest. No public source names the team |
| No live link | The repo homepage https://e-learning-platform-navy.vercel.app returned HTTP 404 on 2026-11-07, so it is not linked |
| Next.js 16, React 19, TS, Tailwind v4, Framer Motion, lucide-react, Mongoose 9, bcrypt, jsonwebtoken | Root `package.json` (name "temp_next") |
| Legacy: static HTML + Tailwind 2.2.19 CDN + vanilla JS; Express + Mongoose 8 backend | `legacy_app/*.html`, `legacy_app/package.json`, `legacy_app/pravaah-backend/server.js` |
| Legacy backend on port 5000 serves the pages and /api/login, /api/register, /api/contact | `legacy_app/pravaah-backend/server.js` |
| Legacy login page fetches the backend | `legacy_app/login.html` (`fetch("http://localhost:5000/api/login", …)`) |
| Legacy course PDFs and pages (assignment, performance reports, contact) | `legacy_app/` contents listing (research digest) |
| Register: bcrypt 10 rounds, role student/faculty/admin, JWT | `src/app/api/auth/register/route.ts` (research digest) |
| Login: bcrypt.compare, JWT {id, role} for 1 day, user in body | `src/app/api/auth/login/route.ts` |
| Hardcoded JWT secret fallback | `src/app/api/auth/login/route.ts` (`'secretdummykey123'`); referred to only indirectly on the page |
| Client-side role guard via localStorage | `src/app/student/page.tsx` (`useEffect` redirect logic); the faculty and admin pages work the same way (research digest) |
| Advisor is keyword matching, fixed lists, preset %, 1.5 s artificial delay | `src/app/api/ai-recommendations/route.ts` (comments: "Simulated AI recommendation engine", "Simulate AI processing delay for realism") |
| LLM integration only planned | Same file: "In a real-world scenario, you would integrate Google Gemini, OpenAI, or a custom NLP model here." |
| Dashboards use placeholder data; faculty buttons have no handlers; no course CRUD | `src/app/{student,faculty,admin}/page.tsx` (research digest); no `/api/courses` route exists |
| Models User and Course | `src/models/User.ts`, `src/models/Course.ts` |
| connectDB helper called per handler | `src/lib/mongoose.ts`; called in `login/route.ts` |
| Snippet 1 | Adapted from `src/app/api/ai-recommendations/route.ts`: course lists replaced by named constants and keyword checks condensed with `.some()`. The logic is the same |
| Snippet 2 | Adapted from `src/app/api/auth/login/route.ts` (try/catch removed; the two credential checks merged) |

## Owner must confirm
- That Team Phoenix Debuggers took part in the **Web Hackathon at Pravaah'25, IIT Bhubaneswar (April 2025)**, and that "Participant" is the correct standing (no placement or prize is claimed).
- His own role inside Team Phoenix Debuggers for the 2025 prototype (which pages or backend parts he built). The repo cannot show this, so the page does not claim any specific 2025 contribution.
- Teammates' names, if he wants them credited.
- The relationship to the older "EduNexus" name and the `github.com/kausik1314/E-learning-platform` repo linked from the old portfolio. Neither is mentioned on the page.
- Whether to fix or remove the dead Vercel homepage link in the repo settings.
