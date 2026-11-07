import type { Profile } from "./types";

/**
 * Single source of truth for personal facts.
 * Verification notes for every field live in docs/CONTENT-VERIFICATION.md.
 */
export const profile: Profile = {
  name: "SK Kausik Hussain",
  legalName: "Sk Kausik Azad Hussain",
  shortName: "Kausik",
  title: "Creative Developer · AI/ML Engineer · Full-Stack Developer",
  roles: ["Creative Developer", "AI/ML Engineer", "Full-Stack Developer"],
  manifesto: ["Engineering the future.", "Designing what's next."],
  headline:
    "I build intelligent systems, immersive digital experiences and technology that transforms ideas into reality.",
  intro:
    "Computer Science undergraduate building AI-powered applications, real-time software systems, distributed computing prototypes and immersive digital experiences.",
  location: "Jajpur, Odisha, India",
  availability: "Open to Software Engineering and AI Engineering opportunities",
  email: "kausik1027@gmail.com",
  links: {
    github: "https://github.com/kausikhussain",
    linkedin: "https://linkedin.com/in/skkausik",
    leetcode: "https://leetcode.com/u/Kausik_05/",
    portfolio: "https://kausikhussain-portfolio.vercel.app/",
  },
  about: {
    lead:
      "I like the part of engineering where an idea stops being a slide and starts answering real requests.",
    paragraphs: [
      "I'm a B.Tech Computer Science student at Silicon Institute of Technology, Sambalpur. Most of what I know I learned by shipping things under pressure, through hackathons, team builds and late-night refactors, and then going back to understand why they worked.",
      "That has taken me into a few different layers of the stack. I've built a crowd-risk engine that scores zones from density, velocity variance and flow reversal, then routes people with a risk-weighted Dijkstra search. I've built the Next.js dashboard for a coordinator–worker training system that averages gradients from PyTorch workers. I wired multilingual support into a rural telemedicine app. And I'm first author on a manuscript about semi-supervised Wi-Fi indoor localization under device shift.",
      "The thread through all of it is systems that have to make a decision, whether that's routing, triage, aggregation or localization, wrapped in interfaces people can actually use. I care about being precise about what a system really does, which is why every project here is labelled implemented, simulated, prototype or planned.",
    ],
    principles: [
      {
        title: "Model the system first",
        detail:
          "Before the UI comes the data flow: who produces events, who decides, what happens when a node goes quiet.",
      },
      {
        title: "Honest by construction",
        detail:
          "Simulated data is labelled as simulated. Planned features stay planned until there is code behind them.",
      },
      {
        title: "Interfaces are part of the engine",
        detail:
          "A risk score nobody can read is a failed feature. I treat the dashboard as seriously as the algorithm.",
      },
    ],
    interests: [
      "Applied AI & LLM systems",
      "Distributed and real-time systems",
      "Semi-supervised learning",
      "Creative frontend & 3D web",
      "Developer tooling",
    ],
    currentlyExploring: [
      "Retrieval-augmented assistants with grounded, source-aware answers",
      "Uncertainty-aware semi-supervised learning for indoor localization",
      "WebGL and React Three Fiber for explanatory interfaces",
    ],
  },
  education: [
    {
      institution: "Silicon Institute of Technology",
      location: "Sambalpur, Odisha",
      credential: "B.Tech, Computer Science & Engineering",
      period: "2023 – 2027",
      score: "CGPA 8.75 / 10",
    },
    {
      institution: "Apex Senior Secondary School",
      credential: "Class XII · CBSE",
      period: "2023",
      score: "64%",
    },
    {
      institution: "Gurukul Public School",
      credential: "Class X · CBSE",
      period: "2021",
      score: "72%",
    },
  ],
  leadership: [
    { org: "Silicon Quiz Club", role: "Secretary", period: "Jul 2026 – Present", current: true },
    { org: "Silicon Quiz Club", role: "Joint Secretary", period: "Jul 2025 – May 2026" },
    { org: "Silicon Quiz Club", role: "Coordinator", period: "Jun 2024 – Jun 2025" },
  ],
  achievements: [
    {
      id: "sih-2025",
      title: "National Finalist",
      event: "Smart India Hackathon 2025",
      year: "2025",
      standing: "national-finalist",
      detail:
        "Reached the national grand finale as part of the team that built JanSehat, a multilingual rural telemedicine platform.",
      projectSlug: "jansehat",
    },
    {
      id: "technova-s3",
      title: "Grand Master Round Finalist",
      event: "TechNova S3 2026",
      year: "2026",
      standing: "finalist",
      detail:
        "Reached the Grand Master round with CrowdShield, a predictive crowd-safety platform for Nashik Kumbh Mela 2027.",
      projectSlug: "crowdshield",
    },
    {
      id: "adobe-2026",
      title: "Participant",
      event: "Adobe University Hackathon 2026",
      year: "2026",
      standing: "participant",
      detail: "Took part in Adobe's university hackathon.",
    },
    {
      id: "iitbbs-2025",
      title: "Participant",
      event: "IIT Bhubaneswar Hackathon 2025",
      year: "2025",
      standing: "participant",
      detail:
        "Built the first version of an e-learning platform (Pravaah LMS) with a team during the hackathon.",
      projectSlug: "e-learning-platform",
    },
    {
      id: "leetcode-110",
      title: "110+ problems solved",
      event: "LeetCode",
      year: "2026",
      standing: "milestone",
      detail: "Steady DSA practice across easy, medium and hard problems.",
      link: { label: "LeetCode profile", href: "https://leetcode.com/u/Kausik_05/", kind: "other" },
    },
  ],
  stats: [
    { label: "LeetCode problems solved", value: "110+", source: "https://leetcode.com/u/Kausik_05/" },
    { label: "CGPA", value: "8.75", source: "Owner-reported academic record" },
    { label: "Hackathon finals reached", value: "2", source: "SIH 2025, TechNova S3 2026" },
  ],
};
