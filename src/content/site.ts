/** Site-level configuration: navigation, SEO defaults, KAI copy. */

export const siteConfig = {
  name: "SK Kausik Hussain",
  /** Canonical production origin. Override with NEXT_PUBLIC_SITE_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kausikhussain-portfolio.vercel.app").replace(/\/$/, ""),
  title: "SK Kausik Hussain — Creative Developer, AI/ML & Full-Stack Engineer",
  description:
    "Portfolio of SK Kausik Hussain, a Computer Science undergraduate building AI-powered applications, real-time systems, distributed training prototypes and immersive web experiences.",
  keywords: [
    "SK Kausik Hussain",
    "AI Engineer",
    "Full Stack Developer",
    "Next.js",
    "React",
    "PyTorch",
    "Silicon Institute of Technology",
  ],
  locale: "en_IN",
} as const;

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

/** Order mirrors the page: Hero → About → Expertise → Projects → Lab → Research → Open source → Achievements → Journey → KAI → Contact */
export const navItems: NavItem[] = [
  { id: "about", label: "About", href: "/#about" },
  { id: "expertise", label: "Expertise", href: "/#expertise" },
  { id: "projects", label: "Projects", href: "/#projects" },
  { id: "lab", label: "Lab", href: "/#lab" },
  { id: "research", label: "Research", href: "/#research" },
  { id: "achievements", label: "Achievements", href: "/#achievements" },
  { id: "journey", label: "Journey", href: "/#journey" },
  { id: "kai", label: "Ask KAI", href: "/#kai" },
  { id: "contact", label: "Contact", href: "/#contact" },
];

export const kaiCopy = {
  name: "KAI",
  longName: "Kausik's AI Assistant",
  greeting:
    "Hi, I'm KAI. I answer questions about Kausik's projects, research, skills and experience using only his verified portfolio content. Ask me anything, or pick a question below.",
  suggested: [
    "Who is Kausik?",
    "Explain CrowdShield's risk engine",
    "What did Kausik build in Victus?",
    "Compare JanSehat and CrowdShield",
    "What is the DI-UGMT research about?",
    "Which hackathons has he been part of?",
    "How can I contact him?",
  ],
  disclaimer:
    "KAI answers from Kausik's curated portfolio data only. It can be wrong; check the linked case studies.",
} as const;
