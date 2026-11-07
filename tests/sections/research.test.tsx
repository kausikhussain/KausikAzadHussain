import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/kai/ask-kai-button", () => ({
  AskKaiButton: ({ projectTitle }: { projectTitle: string }) => (
    <button type="button">Ask KAI about {projectTitle}</button>
  ),
}));

// Only the DI-UGMT content is needed; load it directly so sibling project files are irrelevant.
vi.mock("@/content/projects", async () => {
  const { diUgmt } = await import("@/content/projects/di-ugmt");
  return {
    projects: [diUgmt],
    featuredProjects: [diUgmt],
    projectSlugs: [diUgmt.slug],
    getProject: (slug: string) => (slug === diUgmt.slug ? diUgmt : undefined),
    categoryLabels: {},
    statusLabels: {},
  };
});

import { getProject } from "@/content";
import { Research } from "@/components/sections/research";

describe("Research", () => {
  it("shows the exact publication status and never claims publication", () => {
    const research = getProject("di-ugmt")?.research;
    expect(research).toBeDefined();
    const { container } = render(<Research />);
    expect(screen.getByText(research!.publicationStatus)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: research!.fullTitle })).toBeInTheDocument();
    // Never upgraded to "published", "accepted" or "IEEE paper".
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\bIEEE paper\b/i);
    expect(text).not.toMatch(/\baccepted\b/i);
    expect(text.replace(research!.publicationStatus, "")).not.toMatch(/\bpublished\b/i);
  });

  it("highlights Kausik as first author and lists every author", () => {
    const research = getProject("di-ugmt")!.research!;
    render(<Research />);
    for (const a of research.authors) expect(screen.getByText(a.name)).toBeInTheDocument();
    expect(screen.getByText("First author")).toBeInTheDocument();
  });

  it("renders an accessible schematic and links to the case study", () => {
    render(<Research />);
    const figures = screen.getAllByRole("img", { hidden: true });
    expect(figures.length).toBeGreaterThan(0);
    expect(figures[0].getAttribute("aria-label")).toMatch(/Illustrative method schematic/);
    expect(screen.getByRole("link", { name: /research case study/i })).toHaveAttribute("href", "/projects/di-ugmt");
    // Schematic geometry never produces invalid coordinates.
    expect(document.querySelector("svg")?.innerHTML).not.toMatch(/NaN/);
  });
});
