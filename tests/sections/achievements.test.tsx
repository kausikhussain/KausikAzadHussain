import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// next/link → plain anchor (no router needed in jsdom).
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

// Project content is owned elsewhere; these sections only need slug → title lookups.
vi.mock("@/content/projects", () => ({
  projects: [],
  featuredProjects: [],
  projectSlugs: [],
  getProject: (slug: string) => ({ slug, title: `Project ${slug}` }),
  categoryLabels: {},
  statusLabels: {},
}));

import { profile } from "@/content";
import { Achievements } from "@/components/sections/achievements";
import { Journey } from "@/components/sections/journey";

const EXPECTED_LABEL = {
  "national-finalist": "National Finalist",
  finalist: "Finalist",
  participant: "Participant",
  milestone: "Milestone",
} as const;

function rowFor(event: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: event });
  const row = heading.closest("li");
  if (!row) throw new Error(`No list item for ${event}`);
  return row;
}

describe("Achievements", () => {
  it("renders every standing with its exact label", () => {
    render(<Achievements />);
    expect(profile.achievements.length).toBeGreaterThan(0);
    for (const a of profile.achievements) {
      const row = rowFor(a.event);
      expect(row).toHaveAttribute("data-standing", a.standing);
      expect(within(row).getByTestId("standing-label").textContent).toBe(EXPECTED_LABEL[a.standing]);
    }
  });

  it("never presents a participant as a finalist", () => {
    render(<Achievements />);
    const participants = profile.achievements.filter((a) => a.standing === "participant");
    expect(participants.length).toBeGreaterThan(0);
    for (const a of participants) {
      const row = rowFor(a.event);
      expect(row.textContent ?? "").not.toMatch(/finalist/i);
      expect(within(row).getByTestId("standing-label").textContent).toBe("Participant");
    }
    // The number of finalist-style labels matches the content exactly.
    const labels = screen.getAllByTestId("standing-label").map((el) => el.textContent);
    const finalistCount = profile.achievements.filter(
      (a) => a.standing === "finalist" || a.standing === "national-finalist",
    ).length;
    expect(labels.filter((l) => /finalist/i.test(l ?? "")).length).toBe(finalistCount);
  });

  it("links achievements to their related case study", () => {
    render(<Achievements />);
    for (const a of profile.achievements.filter((x) => x.projectSlug)) {
      const row = rowFor(a.event);
      const link = within(row).getByRole("link", { name: new RegExp(`Project ${a.projectSlug}`) });
      expect(link).toHaveAttribute("href", `/projects/${a.projectSlug}`);
    }
  });
});

describe("Journey", () => {
  it("shows the full leadership progression with the current role marked", () => {
    render(<Journey />);
    const org = profile.leadership[0].org;
    const ladder = screen.getByRole("list", { name: new RegExp(`${org} roles`) });
    const rungs = within(ladder).getAllByRole("listitem");
    expect(rungs).toHaveLength(3);

    for (const role of ["Coordinator", "Joint Secretary", "Secretary"]) {
      expect(within(ladder).getByText(role, { exact: true })).toBeInTheDocument();
    }

    const current = rungs.filter((r) => r.getAttribute("aria-current") === "true");
    expect(current).toHaveLength(1);
    expect(within(current[0]).getByText("Secretary", { exact: true })).toBeInTheDocument();
    expect(within(current[0]).getByText("Current")).toBeInTheDocument();
  });

  it("lists every education entry", () => {
    render(<Journey />);
    for (const e of profile.education) {
      expect(screen.getByRole("heading", { name: e.institution })).toBeInTheDocument();
      expect(screen.getByText(e.credential)).toBeInTheDocument();
    }
  });
});
