import type { ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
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
import { DEVICE_B_OFFSET, contourPath, p2, sampleGrid, scanAt } from "@/components/research/geometry";

describe("Research", () => {
  it("shows the exact publication status and never claims publication", () => {
    const research = getProject("di-ugmt")?.research;
    expect(research).toBeDefined();
    const { container } = render(<Research />);
    expect(screen.getByText(research!.publicationStatus)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: research!.fullTitle })).toBeInTheDocument();
    // Never upgraded to "published", "accepted", "peer-reviewed" (as a claim) or "IEEE paper".
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\bIEEE paper\b/i);
    expect(text).not.toMatch(/\baccepted\b/i);
    expect(text).not.toMatch(/\bunder review\b/i);
    const outsideStatus = text.split(research!.publicationStatus).join("");
    expect(outsideStatus).not.toMatch(/\bpublished\b/i);
    expect(outsideStatus).not.toMatch(/\bpeer-reviewed\b/i);
  });

  it("highlights Kausik as first author and lists every author", () => {
    const research = getProject("di-ugmt")!.research!;
    render(<Research />);
    for (const a of research.authors) expect(screen.getByText(a.name)).toBeInTheDocument();
    expect(screen.getByText("First author")).toBeInTheDocument();
  });

  it("shows no numeric results and labels every figure as illustrative", () => {
    const { container } = render(<Research />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\d+(\.\d+)?\s*%/);
    expect(text).not.toMatch(/\baccuracy of\b|\bmedian error\b/i);
    for (const cap of container.querySelectorAll("figcaption")) {
      if (cap.closest("figure")?.querySelector("svg")) expect(cap.textContent).toMatch(/illustrat/i);
    }
  });

  it("renders accessible illustrations and links to the case study", () => {
    render(<Research />);
    const figures = screen.getAllByRole("img", { hidden: true });
    const labels = figures.map((f) => f.getAttribute("aria-label") ?? "");
    expect(labels.some((l) => /Illustrative method schematic/.test(l))).toBe(true);
    expect(labels.some((l) => /Illustrative indoor-positioning map/.test(l))).toBe(true);
    expect(screen.getByRole("link", { name: /research case study/i })).toHaveAttribute("href", "/projects/di-ugmt");
    for (const svg of document.querySelectorAll("svg")) expect(svg.innerHTML).not.toMatch(/NaN/);
  });

  it("toggles the map between raw RSSI and P² and the gate between fixed and gated weights", () => {
    render(<Research />);
    const rep = screen.getByRole("group", { name: "Signal representation" });
    const raw = within(rep).getByRole("button", { name: /raw rssi/i });
    const std = within(rep).getByRole("button", { name: /P² standardized/i });
    expect(raw).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(std);
    expect(std).toHaveAttribute("aria-pressed", "true");
    expect(raw).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByRole("img", { hidden: true })[0].getAttribute("aria-label")).toMatch(/contours coincide/);

    const gate = screen.getByRole("group", { name: "Consistency weighting" });
    fireEvent.click(within(gate).getByRole("button", { name: /fixed weight/i }));
    const scans = screen.getByRole("list", { name: /Unlabelled scans/ });
    expect(within(scans).getAllByText("Full weight").length).toBe(within(scans).getAllByRole("listitem").length);
  });

  it("renders the equations from content with numbered labels", () => {
    const research = getProject("di-ugmt")!.research!;
    render(<Research />);
    const thm = research.equations.findIndex((e) => /theorem/i.test(e.label));
    const region = screen.getByRole("region", { name: new RegExp(`Eq\\. \\(${String(thm + 1).padStart(2, "0")}\\)`) });
    expect(region.textContent).toBe(research.equations[thm].expression);
  });
});

describe("Research illustration maths", () => {
  it("P² removes an additive device offset exactly (the Theorem 1 case the map illustrates)", () => {
    for (const [u, v] of [
      [0.1, 0.1],
      [0.5, 0.5],
      [0.9, 0.7],
    ]) {
      const a = p2(scanAt(u, v, 0));
      const b = p2(scanAt(u, v, DEVICE_B_OFFSET));
      a.forEach((x, i) => expect(b[i]).toBeCloseTo(x, 9));
      // The raw scans really do differ.
      expect(scanAt(u, v, DEVICE_B_OFFSET)[0]).not.toBeCloseTo(scanAt(u, v, 0)[0], 3);
    }
  });

  it("traces a closed contour around a single peak", () => {
    const grid = sampleGrid(21, 21, (u, v) => 1 - Math.hypot(u - 0.5, v - 0.5));
    const d = contourPath(grid, 0.8, 100, 100);
    expect(d.length).toBeGreaterThan(0);
    expect(d).not.toMatch(/NaN/);
    const xs = [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...xs)).toBeGreaterThan(25);
    expect(Math.max(...xs)).toBeLessThan(75);
  });
});
