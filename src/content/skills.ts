import type { SkillCluster } from "./types";

/**
 * Skill clusters. No percentages. `depth` is an honest marker:
 *  core     — used substantially in several shipped projects
 *  working  — used in at least one real project; comfortable building with it
 *  familiar — studied or used lightly; would ramp up quickly
 * `projects` links each skill to the case studies where it is evidenced.
 */
export const skillClusters: SkillCluster[] = [
  {
    id: "languages",
    label: "Programming",
    blurb: "TypeScript and JavaScript for products, Python for ML work, Java for DSA, Kotlin for Android.",
    skills: [
      { name: "TypeScript", depth: "core", projects: ["victus", "tripsync", "uber-clone", "e-learning-platform"] },
      { name: "JavaScript", depth: "core", projects: ["crowdshield", "jansehat"] },
      { name: "Python", depth: "working", projects: ["victus", "di-ugmt"] },
      { name: "Java", depth: "working" },
      { name: "Kotlin", depth: "working", projects: ["crowdshield"] },
      { name: "SQL", depth: "working" },
    ],
  },
  {
    id: "frontend",
    label: "Frontend",
    blurb: "Component-driven React interfaces, from real-time dashboards to role-based portals.",
    skills: [
      { name: "React.js", depth: "core", projects: ["jansehat", "uber-clone", "crowdshield", "school-website"] },
      { name: "Next.js", depth: "core", projects: ["victus", "tripsync", "e-learning-platform", "zam-zam-traders"] },
      { name: "Tailwind CSS", depth: "core", projects: ["tripsync", "uber-clone", "victus", "school-website"] },
      { name: "Framer Motion", depth: "working", projects: ["tripsync", "uber-clone", "victus"] },
      { name: "Zustand", depth: "working", projects: ["tripsync", "uber-clone", "victus"] },
    ],
  },
  {
    id: "backend",
    label: "Backend",
    blurb: "Node services that hold real-time state, authenticate users and talk to databases and models.",
    skills: [
      { name: "Node.js", depth: "core", projects: ["crowdshield", "tripsync", "uber-clone", "victus"] },
      { name: "Express.js", depth: "core", projects: ["crowdshield", "tripsync", "uber-clone", "jansehat"] },
      { name: "REST APIs", depth: "core", projects: ["crowdshield", "uber-clone", "e-learning-platform"] },
      { name: "JWT auth", depth: "working", projects: ["uber-clone", "e-learning-platform"] },
      { name: "FastAPI", depth: "familiar" },
    ],
  },
  {
    id: "ai",
    label: "AI & LLMs",
    blurb: "Grounded LLM features: retrieval, prompt design, local and hosted models, and honest fallbacks.",
    skills: [
      { name: "Gemini API", depth: "working", projects: ["jansehat"] },
      { name: "Ollama · Qwen", depth: "working", projects: ["jansehat"] },
      { name: "LLM integration", depth: "working", projects: ["jansehat"] },
      { name: "Prompt engineering", depth: "working", projects: ["jansehat"] },
      { name: "RAG", depth: "working" },
      { name: "OpenAI APIs", depth: "familiar" },
    ],
  },
  {
    id: "ml",
    label: "Machine Learning",
    blurb: "Research-side ML: semi-supervised learning, consistency training and distributed gradient averaging.",
    skills: [
      { name: "PyTorch", depth: "working", projects: ["victus"] },
      { name: "Semi-supervised learning", depth: "working", projects: ["di-ugmt"] },
      { name: "Mean Teacher / consistency training", depth: "working", projects: ["di-ugmt"] },
      { name: "NLP concepts", depth: "familiar" },
      { name: "Computer vision concepts", depth: "familiar" },
    ],
  },
  {
    id: "realtime",
    label: "Real-time",
    blurb: "Event-driven systems where many clients see the same state within moments.",
    skills: [
      { name: "Socket.IO", depth: "core", projects: ["tripsync", "uber-clone", "victus"] },
      { name: "WebSockets", depth: "working", projects: ["crowdshield"] },
      { name: "WebRTC", depth: "familiar" },
    ],
  },
  {
    id: "android",
    label: "Android",
    blurb: "Compose-first Android UIs driven by coroutine-based state streams.",
    skills: [
      { name: "Kotlin", depth: "working", projects: ["crowdshield"] },
      { name: "Jetpack Compose", depth: "working", projects: ["crowdshield"] },
      { name: "StateFlow", depth: "working", projects: ["crowdshield"] },
      { name: "Coroutines", depth: "working", projects: ["crowdshield"] },
      { name: "MVVM", depth: "familiar" },
    ],
  },
  {
    id: "data",
    label: "Databases",
    blurb: "Document stores for product data, geospatial queries for matching, browser storage for clients.",
    skills: [
      { name: "MongoDB", depth: "core", projects: ["tripsync", "uber-clone", "e-learning-platform"] },
      { name: "Geospatial queries", depth: "working", projects: ["uber-clone"] },
      { name: "IndexedDB", depth: "familiar" },
      { name: "Redis", depth: "familiar" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    blurb: "Version control, containers and AI-assisted development as everyday workflow.",
    skills: [
      { name: "Git & GitHub", depth: "core" },
      { name: "Docker", depth: "familiar", projects: ["uber-clone"] },
      { name: "Vercel", depth: "working", projects: ["tripsync", "school-website"] },
      { name: "Claude Code", depth: "working" },
      { name: "GitHub Copilot", depth: "working" },
      { name: "Antigravity", depth: "working" },
    ],
  },
  {
    id: "core-cs",
    label: "Core CS",
    blurb: "The fundamentals underneath the frameworks.",
    skills: [
      { name: "Data Structures & Algorithms", depth: "core" },
      { name: "OOP", depth: "core" },
      { name: "DBMS", depth: "working" },
      { name: "Operating Systems", depth: "working" },
      { name: "Computer Networks", depth: "working" },
    ],
  },
];
