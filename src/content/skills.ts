import type { SkillCluster, SkillDomain } from "./types";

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
      { name: "Python", depth: "working", projects: ["devdocs-ai", "victus", "di-ugmt"] },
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
      { name: "React.js", depth: "core", projects: ["jansehat", "uber-clone", "crowdshield", "devdocs-ai"] },
      { name: "Next.js", depth: "core", projects: ["victus", "tripsync", "variomex", "e-learning-platform"] },
      { name: "HTML", depth: "core", projects: ["e-learning-platform", "school-website"] },
      { name: "CSS", depth: "core", projects: ["school-website"] },
      { name: "Tailwind CSS", depth: "core", projects: ["tripsync", "uber-clone", "victus", "school-website"] },
      { name: "Zustand", depth: "working", projects: ["tripsync", "uber-clone", "victus"] },
    ],
  },
  {
    id: "backend",
    label: "Backend",
    blurb: "Node and Python services that hold real-time state, authenticate users and talk to databases and models.",
    skills: [
      { name: "Node.js", depth: "core", projects: ["crowdshield", "tripsync", "uber-clone", "victus"] },
      { name: "Express.js", depth: "core", projects: ["crowdshield", "tripsync", "uber-clone", "jansehat"] },
      { name: "REST APIs", depth: "core", projects: ["crowdshield", "uber-clone", "devdocs-ai"] },
      { name: "FastAPI", depth: "working", projects: ["devdocs-ai"] },
      { name: "JWT auth", depth: "working", projects: ["uber-clone", "e-learning-platform", "devdocs-ai"] },
    ],
  },
  {
    id: "ai",
    label: "AI & LLMs",
    blurb: "Grounded LLM features: retrieval, citations, prompt design, local and hosted models, and honest fallbacks.",
    skills: [
      { name: "RAG", depth: "working", projects: ["devdocs-ai"] },
      { name: "Embeddings", depth: "working", projects: ["devdocs-ai"] },
      { name: "Gemini API", depth: "working", projects: ["devdocs-ai", "jansehat"] },
      { name: "OpenAI APIs", depth: "working", projects: ["devdocs-ai"] },
      { name: "LLM integration", depth: "working", projects: ["devdocs-ai", "jansehat"] },
      { name: "Prompt engineering", depth: "working", projects: ["devdocs-ai", "jansehat"] },
      { name: "Ollama · Qwen", depth: "familiar", projects: ["jansehat"] },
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
    blurb: "Document stores for product data, relational stores for accounts, vector indexes for retrieval.",
    skills: [
      { name: "MongoDB", depth: "core", projects: ["tripsync", "uber-clone", "e-learning-platform"] },
      { name: "PostgreSQL", depth: "working", projects: ["devdocs-ai"] },
      { name: "ChromaDB (vector index)", depth: "working", projects: ["devdocs-ai"] },
      { name: "Geospatial queries", depth: "working", projects: ["uber-clone"] },
      { name: "IndexedDB", depth: "familiar" },
      { name: "Redis", depth: "familiar" },
    ],
  },
  {
    id: "creative",
    label: "Creative Development",
    blurb:
      "3D and motion for explanatory interfaces: shader work and post-processing in personal WebGL builds, and the single-canvas lattice on this site.",
    skills: [
      { name: "Framer Motion", depth: "core", projects: ["tripsync", "uber-clone", "victus"] },
      { name: "Three.js", depth: "working" },
      { name: "React Three Fiber", depth: "working" },
      { name: "WebGL · GLSL shaders", depth: "working" },
      { name: "GSAP", depth: "working" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    blurb: "Version control, containers and AI-assisted development as everyday workflow.",
    skills: [
      { name: "Git & GitHub", depth: "core" },
      { name: "VS Code", depth: "core" },
      { name: "Docker", depth: "familiar", projects: ["uber-clone", "devdocs-ai"] },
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

/**
 * The five domains of the Expertise "technology universe".
 * Each one groups existing clusters (no new claims) and points at the case studies that evidence it.
 */
export const skillDomains: SkillDomain[] = [
  {
    id: "ai-ml",
    label: "AI & Machine Learning",
    tagline: "Grounded LLM products and semi-supervised learning research.",
    clusters: ["ai", "ml"],
    projects: ["devdocs-ai", "jansehat", "di-ugmt", "crowdshield"],
  },
  {
    id: "creative",
    label: "Creative Development",
    tagline: "3D, motion and explanatory interfaces that make systems legible.",
    clusters: ["creative", "frontend"],
    projects: ["tripsync", "victus", "uber-clone"],
  },
  {
    id: "fullstack",
    label: "Full-Stack Engineering",
    tagline: "End-to-end products: interfaces, APIs, auth, data and deployment.",
    clusters: ["languages", "backend", "data", "android", "tools"],
    projects: ["devdocs-ai", "uber-clone", "tripsync", "variomex", "e-learning-platform"],
  },
  {
    id: "distributed",
    label: "Distributed Systems",
    tagline: "Coordinators, workers and real-time state shared across many clients.",
    clusters: ["realtime"],
    projects: ["victus", "crowdshield", "tripsync", "uber-clone"],
  },
  {
    id: "research",
    label: "Research & Experimentation",
    tagline: "Hypotheses, methods and honest limitations, written up properly.",
    clusters: ["ml", "core-cs"],
    projects: ["di-ugmt", "victus"],
  },
];
