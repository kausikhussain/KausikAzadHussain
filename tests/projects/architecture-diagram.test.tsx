import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { projects, type Architecture } from "@/content";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { layoutArchitecture, wrapText } from "@/components/projects/architecture-layout";

/** The text alternative is the element the drawing points to with aria-describedby. */
function textAlternative(): HTMLElement {
  // `hidden: true`: in list view the drawing is hidden, but it still points at the alternative.
  const svg = screen.getByRole("group", { name: /architecture diagram/i, hidden: true });
  const id = svg.getAttribute("aria-describedby");
  const el = id ? document.getElementById(id) : null;
  if (!el) throw new Error("text alternative not found");
  return el;
}

describe("ArchitectureDiagram", () => {
  it.each(projects.map((p) => [p.slug, p] as const))("%s: renders every node and edge in the text alternative", (_, p) => {
    render(<ArchitectureDiagram architecture={p.architecture} accent={p.accent} />);
    const alt = textAlternative();

    for (const node of p.architecture.nodes) {
      expect(within(alt).getAllByText(node.label, { exact: true }).length).toBeGreaterThan(0);
    }
    const connections = within(alt).getAllByRole("list")[within(alt).getAllByRole("list").length - 1];
    expect(within(connections).getAllByRole("listitem")).toHaveLength(p.architecture.edges.length);
    for (const edge of p.architecture.edges.filter((e) => e.label)) {
      expect(alt.textContent).toContain(edge.label);
    }
  });

  it("exposes each node as a focusable element described by its connections", () => {
    const p = projects.find((x) => x.slug === "victus") ?? projects[0];
    render(<ArchitectureDiagram architecture={p.architecture} accent={p.accent} />);
    for (const node of p.architecture.nodes) {
      const el = document.querySelector(`[data-node="${node.id}"]`);
      expect(el).not.toBeNull();
      expect(el).toHaveAttribute("tabindex", "0");
      const describedBy = el?.getAttribute("aria-describedby");
      expect(describedBy && document.getElementById(describedBy)).toBeTruthy();
    }
  });

  it("toggles between diagram and list views", async () => {
    const user = userEvent.setup();
    const p = projects[0];
    render(<ArchitectureDiagram architecture={p.architecture} accent={p.accent} />);
    const listBtn = screen.getByRole("button", { name: /view as list/i });
    expect(textAlternative()).toHaveClass("sr-only");
    await user.click(listBtn);
    expect(listBtn).toHaveAttribute("aria-pressed", "true");
    expect(textAlternative()).not.toHaveClass("sr-only");
  });
});

describe("layoutArchitecture", () => {
  it("keeps nodes from overlapping and routes bidirectional pairs apart", () => {
    for (const p of projects) {
      const layout = layoutArchitecture(p.architecture);
      const boxes = layout.nodes;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
          expect(overlap, `${p.slug}: ${a.node.id} overlaps ${b.node.id}`).toBe(false);
        }
      }
      for (const e of layout.edges.filter((x) => x.bidirectional)) {
        const reverse = layout.edges.find((x) => x.edge.from === e.edge.to && x.edge.to === e.edge.from);
        expect(reverse).toBeDefined();
        expect(reverse?.d).not.toBe(e.d);
      }
    }
  });

  it("skips edges whose endpoints are missing instead of throwing", () => {
    const arch: Architecture = {
      caption: "test",
      groups: [{ id: "g", label: "G" }],
      nodes: [{ id: "a", label: "A", group: "g", x: 10, y: 50 }],
      edges: [{ from: "a", to: "missing" }],
    };
    expect(layoutArchitecture(arch).edges).toHaveLength(0);
  });

  it("wraps long labels without losing words and breaks long paths at separators", () => {
    expect(wrapText("Google Places · Directions", 14, 2)).toEqual(["Google Places", "· Directions"]);
    expect(wrapText("/api/ai-recommendations", 12, 2)).toEqual(["/api/ai-", "recommendat…"]);
  });
});
