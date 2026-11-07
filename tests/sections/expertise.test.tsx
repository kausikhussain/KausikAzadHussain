import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getProject, skillClusters } from "@/content";

vi.mock("@/components/scene/skill-constellation", () => ({
  SkillConstellation: ({ activeId }: { activeId: string | null }) => (
    <div data-testid="constellation" data-active={activeId ?? ""} />
  ),
}));
vi.mock("@/components/kai/kai-context", () => ({
  useKai: () => ({ isOpen: false, open: vi.fn(), close: vi.fn(), toggle: vi.fn(), ask: vi.fn() }),
  KaiProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/contact/contact-form", () => ({
  ContactForm: () => <form aria-label="Contact form" />,
}));

import { Expertise } from "@/components/sections/expertise";

const [first, second] = skillClusters;
const last = skillClusters[skillClusters.length - 1];

describe("Expertise", () => {
  it("renders one tab per cluster with the first selected", () => {
    render(<Expertise />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(skillClusters.length);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName(first.label);
    expect(screen.getByRole("heading", { level: 3, name: first.label })).toBeInTheDocument();
  });

  it("moves selection with the arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    render(<Expertise />);

    await user.click(screen.getByRole("tab", { name: first.label }));
    await user.keyboard("{ArrowRight}");

    const secondTab = screen.getByRole("tab", { name: second.label });
    expect(secondTab).toHaveAttribute("aria-selected", "true");
    expect(secondTab).toHaveFocus();
    expect(screen.getByRole("heading", { level: 3, name: second.label })).toBeInTheDocument();
    expect(screen.getByText(second.blurb)).toBeInTheDocument();
    expect(screen.getByTestId("constellation")).toHaveAttribute("data-active", second.id);

    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: last.label })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { level: 3, name: last.label })).toBeInTheDocument();

    // Wraps around from the last cluster to the first.
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: first.label })).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: last.label })).toHaveFocus();
  });

  it("shows depth markers and links evidenced skills to their case studies", () => {
    render(<Expertise />);
    const panel = screen.getByRole("tabpanel");
    const evidenced = first.skills.find((s) => s.projects?.some((slug) => getProject(slug)));
    expect(evidenced).toBeDefined();
    const slug = evidenced!.projects!.find((s) => getProject(s))!;
    const link = panel.querySelector(`a[href="/projects/${slug}"]`);
    expect(link).not.toBeNull();
    expect(link).toHaveTextContent(getProject(slug)!.title);
    // Depth legend explains all three markers.
    expect(screen.getAllByText("Core").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Working").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Familiar").length).toBeGreaterThan(0);
  });
});
