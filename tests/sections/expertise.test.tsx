import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getProject, skillDomains } from "@/content";
import { buildUniverse } from "@/components/expertise/universe-data";
import { Expertise } from "@/components/sections/expertise";

const [first, second] = skillDomains;
const last = skillDomains[skillDomains.length - 1];

describe("Expertise · technology universe", () => {
  it("renders one tab per domain with the first selected", () => {
    render(<Expertise />);
    const tablist = screen.getByRole("tablist", { name: "Expertise domains" });
    const tabs = within(tablist).getAllByRole("tab");
    expect(tabs).toHaveLength(skillDomains.length);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName(first.label);
    expect(screen.getByRole("heading", { level: 3, name: first.label })).toBeInTheDocument();
  });

  it("keyboard selection updates the panel and shows the domain's linked projects", async () => {
    const user = userEvent.setup();
    render(<Expertise />);

    await user.click(screen.getByRole("tab", { name: first.label }));
    await user.keyboard("{ArrowDown}");

    const secondTab = screen.getByRole("tab", { name: second.label });
    expect(secondTab).toHaveAttribute("aria-selected", "true");
    expect(secondTab).toHaveFocus();

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAccessibleName(second.label);
    expect(within(panel).getByRole("heading", { level: 3, name: second.label })).toBeInTheDocument();
    expect(within(panel).getByText(second.tagline)).toBeInTheDocument();
    for (const slug of second.projects) {
      const project = getProject(slug);
      if (!project) continue;
      const link = panel.querySelector(`a[href="/projects/${slug}"]`);
      expect(link).not.toBeNull();
      expect(link).toHaveTextContent(project.title);
    }

    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: last.label })).toHaveAttribute("aria-selected", "true");
    // Wraps around.
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: first.label })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("tab", { name: last.label })).toHaveFocus();
  });

  it("groups technologies by honest depth (no percentages) and pins a technology to trace it", async () => {
    const user = userEvent.setup();
    const { container } = render(<Expertise />);
    const panel = screen.getByRole("tabpanel");
    const universe = buildUniverse();
    const tech = universe.systems[0].technologies.find((t) => t.projects.length > 0)!;

    const chip = within(panel).getByRole("button", { name: tech.name });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(within(panel).getByText(new RegExp(`is evidenced in ${tech.projects[0].title}`))).toBeInTheDocument();

    expect(screen.getAllByText("Core").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Working").length).toBeGreaterThan(0);
    expect(container.textContent).not.toMatch(/\d+\s?%/);
  });

  it("derives cross-domain links from shared technologies and case studies", () => {
    const universe = buildUniverse();
    const ai = universe.systems.findIndex((s) => s.id === "ai-ml");
    const research = universe.systems.findIndex((s) => s.id === "research");
    const link = universe.links.find((l) => [l.a, l.b].includes(ai) && [l.a, l.b].includes(research));
    expect(link?.sharedTech).toContain("PyTorch");
    // Every technology resolves to at least one domain.
    for (const system of universe.systems) {
      for (const t of system.technologies) expect(universe.techDomains.get(t.name)).toContain(system.index);
    }
  });

  it("no longer depends on the 3D skill constellation", () => {
    const source = readFileSync(resolve(__dirname, "../../src/components/sections/expertise.tsx"), "utf8");
    expect(source).not.toMatch(/skill-constellation/);
  });
});
