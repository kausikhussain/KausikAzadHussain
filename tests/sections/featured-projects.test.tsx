import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { featuredProjects, projects } from "@/content";

/* GSAP / ScrollTrigger are not exercised in jsdom: record what the section asks for. */
const mmAdd = vi.fn();
const mmRevert = vi.fn();
vi.mock("@/components/motion/smooth-scroll", () => ({
  gsap: {
    matchMedia: () => ({ add: mmAdd, revert: mmRevert }),
    to: vi.fn(),
    fromTo: vi.fn(),
    utils: { clamp: (a: number, b: number, v: number) => Math.min(b, Math.max(a, v)) },
  },
  ScrollTrigger: { refresh: vi.fn() },
  useSmoothScroll: () => ({ scrollTo: vi.fn() }),
}));
vi.mock("@/components/kai/kai-context", () => ({
  useKai: () => ({ isOpen: false, open: vi.fn(), close: vi.fn(), toggle: vi.fn(), ask: vi.fn() }),
  KaiProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { FeaturedProjects } from "@/components/sections/featured-projects";

/** Install a matchMedia where only the listed features match. */
function mockMedia({ reduce, wide }: { reduce: boolean; wide: boolean }) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => {
      let matches = false;
      if (query.includes("min-width: 1024px")) matches = wide && !reduce;
      else if (query.includes("prefers-reduced-motion: reduce")) matches = reduce;
      else if (query.includes("prefers-reduced-motion: no-preference")) matches = !reduce;
      return {
        matches,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      };
    },
  });
}

const original = window.matchMedia;
beforeEach(() => {
  mmAdd.mockClear();
  mmRevert.mockClear();
});
afterEach(() => {
  Object.defineProperty(window, "matchMedia", { writable: true, configurable: true, value: original });
});

describe("FeaturedProjects showcase", () => {
  it("is the #projects landmark with the SELECTED WORK heading", () => {
    mockMedia({ reduce: true, wide: true });
    const { container } = render(<FeaturedProjects />);
    expect(container.querySelector("section#projects")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: /selected\s*work/i })).toBeInTheDocument();
  });

  it("renders every featured project with a case-study link and a status pill", () => {
    mockMedia({ reduce: true, wide: false });
    render(<FeaturedProjects />);
    expect(featuredProjects).toHaveLength(5);
    for (const project of featuredProjects) {
      const article = screen.getByRole("article", { name: project.title });
      const link = within(article).getByRole("link", { name: new RegExp(`read case study: ${project.title}`, "i") });
      expect(link).toHaveAttribute("href", `/projects/${project.slug}`);
      expect(link).toHaveAttribute("data-cursor", "view");
      expect(within(article).getByText(project.status.label)).toBeInTheDocument();
      expect(within(article).getByText(/project status:/i)).toBeInTheDocument();
      expect(within(article).getByRole("button", { name: /ask kai about this project/i })).toBeInTheDocument();
      // Feature-status counts come from content.
      expect(within(article).getByText(new RegExp(`out of ${project.features.length} listed features`))).toBeInTheDocument();
    }
  });

  it("gives each project a distinct composition", () => {
    mockMedia({ reduce: true, wide: false });
    const { container } = render(<FeaturedProjects />);
    // CrowdShield control-room callouts and operational strip.
    expect(screen.getByRole("list", { name: "Operational systems" })).toBeInTheDocument();
    // JanSehat workflow and team-credit split.
    expect(screen.getByRole("list", { name: "Patient workflow" })).toBeInTheDocument();
    expect(screen.getByText("Team-built")).toBeInTheDocument();
    // Victus ZK lane, CPU-only stack label.
    expect(screen.getByRole("list", { name: "ZK reward lane" })).toBeInTheDocument();
    expect(screen.getByText("PyTorch (CPU)")).toBeInTheDocument();
    // DI-UGMT plate keeps the manuscript status and never says "published".
    const plate = container.querySelector("#showcase-di-ugmt");
    expect(plate?.textContent).toMatch(/Unpublished manuscript/);
    expect(plate?.textContent).not.toMatch(/\bpublished in\b|\baccepted\b/i);
    // DevDocs AI interface mock-up is labelled as an illustration.
    const devdocs = container.querySelector("#showcase-devdocs-ai");
    expect(devdocs?.textContent).toMatch(/interface mock-up/i);
    expect(devdocs?.textContent).toMatch(/Illustration/);
  });

  it("closes with the remaining projects and an all-projects link", () => {
    mockMedia({ reduce: true, wide: false });
    render(<FeaturedProjects />);
    const rest = projects.filter((p) => !p.featured);
    const list = screen.getByRole("list", { name: "More projects" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(rest.length);
    expect(screen.getByRole("link", { name: /all projects & filters/i })).toHaveAttribute("href", "/projects");
  });

  it("renders the stacked layout (no pin, no HUD) under reduced motion, even on wide screens", () => {
    mockMedia({ reduce: true, wide: true });
    const { container } = render(<FeaturedProjects />);
    const section = container.querySelector("section#projects");
    expect(section).toHaveAttribute("data-mode", "stacked");
    expect(screen.queryByRole("navigation", { name: "Featured projects" })).toBeNull();
    for (const panel of Array.from(container.querySelectorAll("[data-panel]"))) {
      expect(panel.className).not.toMatch(/h-svh/);
    }
  });

  it("switches to the horizontal story with a progress HUD when wide and motion is allowed", () => {
    mockMedia({ reduce: false, wide: true });
    const { container } = render(<FeaturedProjects />);
    expect(container.querySelector("section#projects")).toHaveAttribute("data-mode", "horizontal");
    const hud = screen.getByRole("navigation", { name: "Featured projects" });
    expect(within(hud).getAllByRole("button")).toHaveLength(featuredProjects.length);
    expect(mmAdd).toHaveBeenCalled();
  });

  it("keeps link order equal to visual order (opening → projects → more work)", () => {
    mockMedia({ reduce: true, wide: false });
    const { container } = render(<FeaturedProjects />);
    const rest = projects.filter((p) => !p.featured);
    const featuredHrefs = Array.from(container.querySelectorAll<HTMLAnchorElement>("a[data-cursor-label='Case study']")).map(
      (a) => a.getAttribute("href"),
    );
    expect(featuredHrefs).toEqual(featuredProjects.map((p) => `/projects/${p.slug}`));
    const allCardHrefs = Array.from(container.querySelectorAll<HTMLAnchorElement>("a[data-cursor='view']")).map((a) =>
      a.getAttribute("href"),
    );
    expect(allCardHrefs).toEqual([...featuredProjects, ...rest].map((p) => `/projects/${p.slug}`));
  });
});
