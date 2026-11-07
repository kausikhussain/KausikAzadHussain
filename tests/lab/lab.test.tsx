import type { ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { Lab } from "@/components/sections/lab";

beforeAll(() => {
  // jsdom has no 2D canvas; the benches must degrade to their SVG frame quietly.
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as HTMLCanvasElement["getContext"];
});

function bench(name: string) {
  return screen.getByRole("article", { name });
}

describe("Lab section", () => {
  it("renders the section with three named benches", () => {
    const { container } = render(<Lab />);
    expect(container.querySelector("section#lab")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Experiments you can touch." })).toBeInTheDocument();
    const articles = screen.getAllByRole("article");
    expect(articles).toHaveLength(3);
    for (const name of ["Risk-weighted routing", "Signal propagation", "Mean Teacher, gated"]) {
      expect(bench(name)).toBeInTheDocument();
    }
    for (const code of ["EXP-01", "EXP-02", "EXP-03"]) expect(screen.getByText(code)).toBeInTheDocument();
    // Geometry never produces invalid coordinates.
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it("gives every figure an image role with a descriptive label and a live summary", () => {
    render(<Lab />);
    for (const name of ["Risk-weighted routing", "Signal propagation", "Mean Teacher, gated"]) {
      const b = bench(name);
      const img = within(b).getByRole("img");
      expect((img.getAttribute("aria-label") ?? "").length).toBeGreaterThan(80);
      const live = b.querySelector("[aria-live='polite']");
      expect(live?.textContent?.length ?? 0).toBeGreaterThan(20);
      // Every canvas is a decorative overlay on top of the labelled SVG.
      b.querySelectorAll("canvas").forEach((c) => expect(c).toHaveAttribute("aria-hidden", "true"));
      // Honest footnote.
      expect(within(b).getByText(/^Runs in your browser\./)).toBeInTheDocument();
    }
  });

  it("links each bench to its source case study", () => {
    render(<Lab />);
    expect(within(bench("Risk-weighted routing")).getByRole("link", { name: /CrowdShield/ })).toHaveAttribute(
      "href",
      "/projects/crowdshield",
    );
    expect(within(bench("Signal propagation")).getByRole("link", { name: /DI-UGMT/ })).toHaveAttribute(
      "href",
      "/projects/di-ugmt",
    );
    expect(within(bench("Mean Teacher, gated")).getByRole("link", { name: /DI-UGMT/ })).toHaveAttribute(
      "href",
      "/projects/di-ugmt",
    );
  });

  it("EXP-01: labelled controls re-plan the route", () => {
    render(<Lab />);
    const b = bench("Risk-weighted routing");
    const painter = within(b).getByRole("application", { name: "Crowd painter" });
    expect(painter).toHaveAttribute("tabindex", "0");
    expect(painter.getAttribute("aria-describedby")).toBeTruthy();

    const lambda = within(b).getByRole("slider", { name: "Risk aversion λ" });
    // Default scenario at λ = 4 detours around the surge.
    expect(within(b).getByText(/length$/)).toBeInTheDocument();
    fireEvent.change(lambda, { target: { value: "0" } });
    expect(within(b).getByText("Same route")).toBeInTheDocument();

    fireEvent.change(lambda, { target: { value: "4" } });
    fireEvent.click(within(b).getByRole("button", { name: /Clear crowd/ }));
    expect(within(b).getByText("Same route")).toBeInTheDocument();
    fireEvent.click(within(b).getByRole("button", { name: /Reset scenario/ }));
    expect(within(b).queryByText("Same route")).toBeNull();

    // Keyboard painting: Space adds crowd at the cursor without scrolling the page.
    const before = b.querySelectorAll("svg rect").length;
    fireEvent.click(within(b).getByRole("button", { name: /Clear crowd/ }));
    const cleared = b.querySelectorAll("svg rect").length;
    expect(cleared).toBeLessThan(before);
    const space = fireEvent.keyDown(painter, { key: " " });
    expect(space).toBe(false); // default prevented
    expect(b.querySelectorAll("svg rect").length).toBeGreaterThan(cleared);

    expect(within(b).getByRole("group", { name: "Brush" })).toBeInTheDocument();
    expect(within(b).getByRole("switch", { name: /Paint/ })).toHaveAttribute("aria-checked", "false");
  });

  it("EXP-02: input sliders and re-seed drive a deterministic forward pass", () => {
    render(<Lab />);
    const b = bench("Signal propagation");
    for (const name of ["Input x₁", "Input x₂", "Input x₃"]) {
      expect(within(b).getByRole("slider", { name })).toBeInTheDocument();
    }
    expect(within(b).getByText("0007")).toBeInTheDocument();
    const outBefore = b.querySelector("[aria-live='polite']")?.textContent;
    fireEvent.click(within(b).getByRole("button", { name: /Re-seed weights/ }));
    expect(within(b).getByText("0008")).toBeInTheDocument();
    fireEvent.change(within(b).getByRole("slider", { name: "Input x₁" }), { target: { value: "-1" } });
    expect(within(b).getByText("−1.00", { selector: "output" })).toBeInTheDocument();
    expect(outBefore).toMatch(/Weight seed 7/);
  });

  it("EXP-03: α slider and uncertainty gate, clearly labelled as a toy", () => {
    render(<Lab />);
    const b = bench("Mean Teacher, gated");
    const alpha = within(b).getByRole("slider", { name: "Teacher decay α" });
    expect(alpha).toHaveAttribute("aria-valuetext", expect.stringMatching(/^alpha 0\.990/));
    fireEvent.change(alpha, { target: { value: "0" } });
    expect(within(b).getByText("α = 0.900", { selector: "output" })).toBeInTheDocument();

    const gate = within(b).getByRole("switch", { name: /Uncertainty gate/ });
    expect(gate).toHaveAttribute("aria-checked", "false");
    fireEvent.click(gate);
    expect(gate).toHaveAttribute("aria-checked", "true");
    expect(within(b).getByText(/ignored$/)).toBeInTheDocument();

    expect(within(b).getByText("Toy illustration")).toBeInTheDocument();
    expect(b.textContent).toMatch(/not the paper's model/i);
    expect(b.textContent).not.toMatch(/\bpublished\b|\baccepted\b|IEEE paper/i);
    // The manuscript's own EMA equation is quoted from content.
    expect(b.textContent).toMatch(/θ_t ← α · θ_t \+ \(1 − α\) · θ_s/);
  });
});
