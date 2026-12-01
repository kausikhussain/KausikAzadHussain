import type { ReactNode } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// The visuals are owned by another engineer; the filter only needs a placeholder.
vi.mock("@/components/projects/visuals", () => ({
  ProjectVisual: ({ visual }: { visual: string }) => <div data-testid={`visual-${visual}`} />,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { categoryLabels, getProject, projects } from "@/content";
import { ProjectFilter } from "@/components/projects/project-filter";

function cardHrefs(): string[] {
  const list = screen.getByRole("list", { name: /^Projects:/ });
  return within(list)
    .getAllByRole("link")
    .map((a) => a.getAttribute("href") ?? "");
}

describe("ProjectFilter", () => {
  it("shows every project under All by default", () => {
    render(<ProjectFilter projects={projects} />);
    const all = screen.getByRole("button", { name: /^All/ });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(cardHrefs().sort()).toEqual(projects.map((p) => `/projects/${p.slug}`).sort());
  });

  it("filters to exactly the projects in the chosen category and toggles aria-pressed", async () => {
    const user = userEvent.setup();
    render(<ProjectFilter projects={projects} />);

    for (const category of ["research", "realtime", "freelance", "ai"] as const) {
      const chip = screen.getByRole("button", { name: new RegExp(`^${categoryLabels[category]}`) });
      await user.click(chip);
      expect(chip).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: /^All/ })).toHaveAttribute("aria-pressed", "false");

      const expected = projects.filter((p) => p.categories.includes(category)).map((p) => `/projects/${p.slug}`);
      expect(expected.length).toBeGreaterThan(0);
      await waitFor(() => expect(cardHrefs().sort()).toEqual([...expected].sort()));
    }

    await user.click(screen.getByRole("button", { name: /^All/ }));
    await waitFor(() => expect(cardHrefs()).toHaveLength(projects.length));
  });

  it("switches between the index and grid layouts without losing the filter", async () => {
    const user = userEvent.setup();
    render(<ProjectFilter projects={projects} />);
    const layout = screen.getByRole("group", { name: /^layout$/i });
    const index = within(layout).getByRole("button", { name: /index/i });
    const grid = within(layout).getByRole("button", { name: /grid/i });
    expect(index).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: /^Research/ }));
    await user.click(grid);
    expect(grid).toHaveAttribute("aria-pressed", "true");
    const expected = projects.filter((p) => p.categories.includes("research")).map((p) => `/projects/${p.slug}`);
    await waitFor(() => expect(cardHrefs().sort()).toEqual([...expected].sort()));
  });

  it("chips sit in a labelled group", () => {
    render(<ProjectFilter projects={projects} />);
    const group = screen.getByRole("group", { name: /filter by category/i });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.length).toBe(Object.keys(categoryLabels).length + 1);
    expect(buttons.filter((b) => b.getAttribute("aria-pressed") === "true")).toHaveLength(1);
  });

  it("shows an empty state when a category has no projects", async () => {
    const user = userEvent.setup();
    const victus = getProject("victus");
    if (!victus) throw new Error("victus missing from content");
    render(<ProjectFilter projects={[victus]} />);

    await user.click(screen.getByRole("button", { name: /^Freelance/ }));
    await waitFor(() => expect(screen.queryByRole("list", { name: /^Projects:/ })).not.toBeInTheDocument());
    expect(screen.getByText(/No projects in/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /show all projects/i }));
    await waitFor(() => expect(cardHrefs()).toEqual(["/projects/victus"]));
  });
});
