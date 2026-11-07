import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProject, profile, projectSlugs } from "@/content";
import { projectJsonLd } from "@/lib/seo";
import { CaseStudy } from "@/components/projects/case-study/case-study";

type Params = { params: Promise<{ slug: string }> };

/** Every case study is prerendered; unknown slugs fall through to notFound(). */
export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return { title: "Project not found", robots: { index: false } };
  const url = `/projects/${project.slug}`;
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: `${project.title} · ${profile.name}`,
      description: project.tagline,
    },
    twitter: { card: "summary_large_image", title: project.title, description: project.tagline },
  };
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <>
      <CaseStudy project={project} />
      <script
        type="application/ld+json"
        // Static JSON derived from content at build time; no user input.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd(project)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
