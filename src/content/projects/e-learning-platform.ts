import type { Project } from "../types";

/**
 * E-Learning Platform (Pravaah LMS): college LMS with student, faculty and admin portals.
 * Two generations in one repo: a 2025 team hackathon prototype (legacy_app/) and a
 * 2026 Next.js rewrite authored by Kausik. No working deployment (homepage URL 404s).
 * Evidence table: docs/verification/e-learning-platform.md
 */
export const eLearningPlatform: Project = {
  slug: "e-learning-platform",
  title: "E-Learning Platform (Pravaah LMS)",
  tagline: "A three-role college LMS, from a hackathon prototype to a Next.js rewrite.",
  summary:
    "A college learning-management system with separate student, faculty and admin portals. It began as a 2025 team hackathon prototype (static HTML, Tailwind and a small Express backend). Kausik later rewrote it in Next.js 16 with JWT authentication, role-based dashboards and a keyword-based course advisor, which is simulated and not AI. The dashboards still run on mock data.",
  categories: ["web"],
  featured: false,
  order: 7,
  year: "2025–26",
  status: { label: "Prototype · repo only", tone: "prototype" },
  recognition: "IIT Bhubaneswar Hackathon 2025 — Participant",
  accent: "#7aa2ff",
  visual: "lms-roles",
  visualCaption:
    "Illustrative: one sign-in that routes to student, faculty and admin views by role. Not a capture of the app.",

  overview:
    "Pravaah LMS exists in two generations, kept in the same repository. The first is the hackathon build by Team Phoenix Debuggers: a multi-page HTML site styled with Tailwind via CDN, with bundled course PDFs and a small Express + Mongoose backend for login, registration and contact. The second is a 2026 rewrite in Next.js 16 and TypeScript. It has route-handler authentication with bcrypt and JWT, role-gated dashboards for three user types and a course-advisor endpoint. This case study is precise about which parts are real and which are placeholders.",
  problem:
    "College coursework is spread across messaging groups, shared drives and notice boards. Students, faculty and administrators each need a different view of the same courses, but most small institutions have no single place that gives each role its own entry point.",
  whyItMatters:
    "Role separation is the backbone of any LMS. Getting authentication, role routing and the data model right is what later makes course management, assignments and grading possible.",
  objectives: [
    "Give students, faculty and administrators separate portals behind one login.",
    "Store users and courses in MongoDB with hashed passwords and a role on every account.",
    "Offer students course suggestions from a stated subject area, behind an API that a real model could later replace.",
    "Keep the original hackathon prototype intact alongside the rewrite.",
  ],
  solution:
    "The rewrite is a single Next.js 16 App Router project. Route handlers under /api/auth register users with bcrypt (10 rounds) and log them in with a 1-day JWT carrying {id, role}. The client stores the token and user object, and each dashboard (/student, /faculty, /admin) sends users to /login without a token, or to their own role's page on a mismatch. The course advisor is POST /api/ai-recommendations. Despite the route name, it matches keywords in the subject area to one of four fixed course lists. The hackathon prototype stays in legacy_app/ with its own package.json and Express backend.",

  role: {
    title: "Team member (2025 prototype) · sole author of the 2026 rewrite",
    team:
      "Team project: the 2025 hackathon prototype is credited to Team Phoenix Debuggers in its footer. Teammates are not named in the repo. The 2026 Next.js rewrite is Kausik's: the repo history is a single commit by him.",
    contributions: [
      "Wrote the 2026 Next.js 16 + TypeScript rewrite: auth route handlers, Mongoose User and Course models, and the shared connection helper.",
      "Implemented bcrypt password hashing and JWT issuance, and client-side role routing between the student, faculty and admin dashboards.",
      "Built the student course-advisor form and its keyword-matching API endpoint.",
      "Preserved the 2025 Team Phoenix Debuggers prototype (static pages, course PDFs and Express backend) under legacy_app/. How that prototype's work was divided within the team is not recorded in the repo.",
    ],
  },

  stack: [
    { group: "2026 rewrite", items: ["Next.js 16 (App Router, route handlers)", "React 19", "TypeScript", "Tailwind CSS v4", "Framer Motion", "lucide-react"] },
    { group: "Auth & data", items: ["MongoDB", "Mongoose 9", "bcrypt", "jsonwebtoken"] },
    { group: "2025 prototype", items: ["Static HTML pages", "Tailwind CSS 2 (CDN)", "Vanilla JavaScript", "Express", "Mongoose 8"] },
  ],

  features: [
    {
      title: "Registration and login",
      detail:
        "Next.js route handlers hash passwords with bcrypt (10 rounds), verify them on login and return a 1-day JWT with {id, role}, plus the user object.",
      status: "implemented",
    },
    {
      title: "Role-based dashboards",
      detail:
        "/student, /faculty and /admin read the token and role from localStorage and redirect on mismatch. The guard runs only in the browser, and any role, including admin, can be chosen at registration.",
      status: "prototype",
    },
    {
      title: "Course advisor",
      detail:
        "Students enter a subject area and get three course suggestions. The endpoint matches keywords to tech, business, design or general buckets and returns fixed lists with preset match percentages after an artificial 1.5 s delay. No AI or ML model is involved.",
      status: "simulated",
    },
    {
      title: "Student, faculty and admin content",
      detail:
        "Course cards, progress, faculty counts and admin statistics are hardcoded placeholders. Faculty actions (create course, upload materials, view roster, grade exams) have no handlers yet.",
      status: "simulated",
    },
    {
      title: "User and Course data model",
      detail:
        "Mongoose schemas for User (name, email, password hash, role) and Course (title, description, subject area, faculty, thumbnail). No course API uses the Course model yet.",
      status: "prototype",
    },
    {
      title: "2025 hackathon prototype",
      detail:
        "Multi-page static site for home, login, registration, student, faculty, admin, assignments, performance reports and contact. It bundles course PDFs (Java OOP, C, C++, web and app development, Python for data science), and an Express backend serves login, registration and contact routes.",
      status: "prototype",
    },
    {
      title: "Model-backed recommendations",
      detail:
        "A code comment in the advisor route marks the intended upgrade: replace the keyword stub with an LLM or NLP model behind the same request and response shape.",
      status: "planned",
    },
  ],

  architecture: {
    caption:
      "Two generations side by side: the 2025 static prototype with its own Express backend, and the 2026 Next.js app where pages and API share one deploy.",
    groups: [
      { id: "legacy", label: "2025 prototype (legacy_app/)" },
      { id: "next", label: "2026 Next.js rewrite" },
      { id: "data", label: "MongoDB" },
    ],
    nodes: [
      { id: "lpages", label: "Static HTML pages", sub: "Tailwind CDN · vanilla JS · course PDFs", group: "legacy", x: 10, y: 18 },
      { id: "lapi", label: "pravaah-backend", sub: "Express :5000 · serves pages + /api", group: "legacy", x: 42, y: 18 },
      { id: "dash", label: "Role dashboards", sub: "/student · /faculty · /admin", group: "next", x: 10, y: 62 },
      { id: "auth", label: "Auth route handlers", sub: "bcrypt · JWT {id, role} · 1 day", group: "next", x: 42, y: 52 },
      { id: "reco", label: "/api/ai-recommendations", sub: "keyword buckets · simulated", group: "next", x: 42, y: 86 },
      { id: "models", label: "Mongoose models", sub: "User · Course", group: "next", x: 68, y: 52 },
      { id: "mongo", label: "MongoDB", sub: "users · courses", group: "data", x: 90, y: 36 },
    ],
    edges: [
      { from: "lpages", to: "lapi", label: "fetch /api/login · /api/register", kind: "data" },
      { from: "lapi", to: "mongo", label: "Mongoose 8", kind: "data" },
      { from: "dash", to: "auth", label: "login → token + role", kind: "data" },
      { from: "dash", to: "reco", label: "POST subjectArea", kind: "data" },
      { from: "auth", to: "models", label: "find / create user", kind: "data" },
      { from: "models", to: "mongo", label: "Mongoose 9", kind: "data" },
      { from: "auth", to: "dash", label: "redirect to /<role>", kind: "control" },
    ],
  },

  workflow: [
    {
      title: "Register",
      detail: "A user signs up with name, email, password and role. The password is hashed with bcrypt before the User document is created.",
    },
    {
      title: "Log in",
      detail: "Credentials are checked with bcrypt.compare, and the route returns a JWT carrying the user's ID and role, valid for one day.",
    },
    {
      title: "Route by role",
      detail:
        "The client stores the token and user object, then opens /student, /faculty or /admin. Each page sends unauthenticated users to /login and other roles to their own dashboard.",
    },
    {
      title: "Ask the course advisor",
      detail:
        "A student types a subject area. The advisor endpoint lowercases it, matches keywords to a category bucket and returns three course suggestions.",
    },
    {
      title: "Explore the role views",
      detail:
        "Faculty and admin dashboards lay out the intended tools (course creation, materials, roster, grading, platform statistics) with placeholder data, ready for real APIs.",
    },
  ],

  decisions: [
    {
      title: "Rewrite instead of extending the prototype",
      context:
        "The hackathon build was static HTML plus a separate Express server, so every new feature meant changes in two codebases and two deploys.",
      choice:
        "Start a single Next.js 16 + TypeScript app where pages and API route handlers share one project. Keep the original intact under legacy_app/.",
      tradeoff:
        "One language, one deploy and typed code. However, the rewrite does not yet carry over the prototype's content pages (assignments, reports, course PDFs), so for now the newer app has fewer real screens than the old one.",
    },
    {
      title: "Stateless JWT stored on the client",
      context: "Three roles need to be told apart on every page without a session store.",
      choice: "Return a JWT and a user object in the login response body, store them in localStorage and guard routes in the browser.",
      tradeoff:
        "Simple and serverless-friendly. However, localStorage tokens are readable by any injected script, and the role guard runs only on the client. Server-side checks and an httpOnly cookie are the proper next step.",
    },
    {
      title: "Role chosen at registration",
      context: "A demo needs to show all three portals quickly.",
      choice: "Let the registration form set the role field directly.",
      tradeoff:
        "Anyone can create an admin account. That is acceptable for a demo but not for a real deployment, where admin and faculty roles should be granted by an admin.",
    },
    {
      title: "Stub the advisor behind a stable API",
      context: "The course advisor was meant to become model-driven, but no model was in scope.",
      choice:
        "Define the contract first (POST {subjectArea} → recommendations[]) and implement it with keyword buckets, so a model can replace the internals without UI changes.",
      tradeoff:
        "The UI is unblocked. However, the route name, the 'AI' labels, the artificial delay and the preset match percentages make a lookup table look like model output, which is why this case study labels it simulated.",
    },
  ],

  challenges: [
    {
      problem: "Two generations of the project in one repository, with different stacks and dependency trees.",
      solution:
        "The original prototype is isolated under legacy_app/ with its own package.json and backend folder, and the Next.js app lives at the repo root.",
    },
    {
      problem: "Three user types need different home screens after the same login.",
      solution:
        "The role travels in both the JWT payload and the stored user object. Each dashboard checks it on mount and redirects to /<role> on a mismatch.",
    },
    {
      problem: "Route handlers run per request, but each one needs a MongoDB connection.",
      solution: "A shared connectDB helper in src/lib/mongoose.ts is awaited at the top of every handler that touches the database.",
    },
    {
      problem: "The hackathon build needed real learning material without an upload pipeline.",
      solution: "The prototype bundles course PDFs as static assets linked from the student pages.",
    },
  ],

  snippets: [
    {
      title: "The course advisor, as it really is",
      language: "typescript",
      source: "src/app/api/ai-recommendations/route.ts",
      code: `// Simulated recommendation engine: keyword buckets, no model.
// (The original inlines each fixed list of three courses with preset "match" %.)
export async function POST(req: Request) {
  const { subjectArea } = await req.json();
  if (!subjectArea) {
    return NextResponse.json({ error: "Subject area is required" }, { status: 400 });
  }

  const area = subjectArea.toLowerCase();
  let recommendations;
  if (["computer", "code", "programming", "software"].some((k) => area.includes(k))) {
    recommendations = TECH_COURSES;
  } else if (["business", "management", "marketing"].some((k) => area.includes(k))) {
    recommendations = BUSINESS_COURSES;
  } else if (["design", "ui", "ux"].some((k) => area.includes(k))) {
    recommendations = DESIGN_COURSES;
  } else {
    recommendations = GENERAL_COURSES;
  }

  await new Promise((r) => setTimeout(r, 1500)); // artificial delay
  return NextResponse.json({ recommendations });
}`,
    },
    {
      title: "Login: bcrypt check, role-bearing JWT",
      language: "typescript",
      source: "src/app/api/auth/login/route.ts",
      code: `export async function POST(req: Request) {
  const { email, password } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ error: "Please fill all fields" }, { status: 400 });
  }

  await connectDB();
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "1d" });
  return NextResponse.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
}`,
    },
  ],

  results: [
    "Source public at github.com/kausikhussain/E-learning-platform, with the 2025 prototype preserved under legacy_app/.",
    "Owner-reported: took part in the IIT Bhubaneswar Hackathon 2025 with Team Phoenix Debuggers.",
  ],
  lessons: [
    "Name things for what they do. A route called ai-recommendations that does keyword matching invites exactly the overclaim this portfolio avoids.",
    "Client-side guards are navigation, not security. Role checks belong on the server, next to the data.",
    "A rewrite should carry the old feature list with it. Otherwise the new codebase is cleaner but does less.",
    "Hackathon code is worth keeping. The legacy prototype records what the team actually shipped under time pressure.",
  ],
  future: [
    "Planned: course CRUD route handlers on top of the existing Course model, so faculty dashboards show real data.",
    "Planned: server-side authorisation with httpOnly cookie sessions, and admin-granted faculty and admin roles.",
    "Planned: port the prototype's assignments, performance reports and course materials into the Next.js app.",
    "Planned: replace the keyword advisor with retrieval over the course catalogue, keeping the same API contract.",
  ],
  links: [{ label: "Source on GitHub", href: "https://github.com/kausikhussain/E-learning-platform", kind: "github" }],
  kaiPrompts: [
    "What was built at the hackathon and what came later?",
    "Is the course recommender in Pravaah LMS really AI?",
    "How does role-based routing work in the e-learning platform?",
    "What was Kausik's role in Team Phoenix Debuggers' project?",
  ],
  sources: [
    "https://github.com/kausikhussain/E-learning-platform",
    "https://api.github.com/repos/kausikhussain/E-learning-platform/commits?per_page=20",
    "https://raw.githubusercontent.com/kausikhussain/E-learning-platform/HEAD/src/app/api/ai-recommendations/route.ts",
    "https://raw.githubusercontent.com/kausikhussain/E-learning-platform/HEAD/src/app/api/auth/login/route.ts",
    "https://raw.githubusercontent.com/kausikhussain/E-learning-platform/HEAD/src/app/student/page.tsx",
    "https://raw.githubusercontent.com/kausikhussain/E-learning-platform/HEAD/legacy_app/index.html",
    "https://raw.githubusercontent.com/kausikhussain/E-learning-platform/HEAD/legacy_app/pravaah-backend/server.js",
    "https://www.iitbbs.ac.in/wp-content/uploads/2025/05/Press-Release-‘Pravaah-The-Cultural-Technopreneurship-Annual-Fest-of-IIT-Bhubaneswar-inaugurated-with-grandeur.pdf",
  ],
};
