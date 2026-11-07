import { profile, siteConfig, type Project } from "@/content";

/** schema.org Person for the root layout. Built only from centralized content. */
export function personJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    alternateName: profile.legalName,
    url: siteConfig.url,
    jobTitle: profile.roles.join(", "),
    description: profile.intro,
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Jajpur", addressRegion: "Odisha", addressCountry: "IN" },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Silicon Institute of Technology",
      address: { "@type": "PostalAddress", addressLocality: "Sambalpur", addressRegion: "Odisha", addressCountry: "IN" },
    },
    sameAs: [profile.links.github, profile.links.linkedin, profile.links.leetcode],
    knowsAbout: ["Artificial Intelligence", "Full-stack development", "Distributed systems", "Semi-supervised learning"],
  };
}

/** schema.org CreativeWork for a case-study page. */
export function projectJsonLd(project: Project) {
  const repo = project.links.find((l) => l.kind === "github");
  return {
    "@context": "https://schema.org",
    "@type": project.research ? "ScholarlyArticle" : "CreativeWork",
    name: project.title,
    headline: project.tagline,
    description: project.summary,
    url: `${siteConfig.url}/projects/${project.slug}`,
    dateCreated: project.year,
    author: { "@type": "Person", name: profile.name, url: siteConfig.url },
    keywords: project.stack.flatMap((g) => g.items).join(", "),
    ...(repo ? { codeRepository: repo.href } : {}),
  };
}
