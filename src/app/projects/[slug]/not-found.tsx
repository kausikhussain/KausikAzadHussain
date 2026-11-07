import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { projects } from "@/content";

/** 404 for an unknown case-study slug: points back to the index and lists real projects. */
export default function ProjectNotFound() {
  return (
    <section className="container-x pt-36 pb-24 md:pt-44 md:pb-36">
      <p className="label-mono">404 / Project</p>
      <h1 className="display mt-5 max-w-3xl text-[clamp(2.8rem,8vw,6rem)] text-foreground">
        There is no case study <em>here</em>.
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
        The link may be outdated. These are the projects that do exist:
      </p>
      <ul className="mt-8 flex max-w-3xl flex-wrap gap-2">
        {projects.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/projects/${p.slug}`}
              className="inline-flex min-h-10 items-center rounded-full border border-hairline px-4 text-sm text-ink-soft transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/projects"
        className="mt-12 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/85"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All projects
      </Link>
    </section>
  );
}
