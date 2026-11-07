import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { profile } from "@/content";

vi.mock("@/components/scene/skill-constellation", () => ({
  SkillConstellation: () => <div data-testid="constellation" />,
}));
vi.mock("@/components/kai/kai-context", () => ({
  useKai: () => ({ isOpen: false, open: vi.fn(), close: vi.fn(), toggle: vi.fn(), ask: vi.fn() }),
  KaiProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/contact/contact-form", () => ({
  ContactForm: () => <form aria-label="Contact form" />,
}));

import { Hero } from "@/components/sections/hero";

describe("Hero", () => {
  it("renders a single h1 carrying the name and headline", () => {
    render(<Hero />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveAccessibleName(`${profile.name}. ${profile.headline}`);
  });

  it("is the #hero landmark", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("section#hero")).not.toBeNull();
  });

  it("links the CTAs to the projects and contact sections", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: /explore my work/i })).toHaveAttribute("href", "#projects");
    expect(screen.getByRole("link", { name: /let's connect/i })).toHaveAttribute("href", "#contact");
    expect(screen.getByRole("link", { name: /scroll to about/i })).toHaveAttribute("href", "#about");
  });

  it("shows roles, intro and availability from content", () => {
    render(<Hero />);
    expect(screen.getByText(profile.roles.join(" / "))).toBeInTheDocument();
    expect(screen.getByText(profile.intro)).toBeInTheDocument();
    expect(screen.getByText(profile.availability)).toBeInTheDocument();
  });

  it("renders labelled external profile links", () => {
    render(<Hero />);
    const list = screen.getByRole("list", { name: /profiles/i });
    const links = within(list).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      profile.links.github,
      profile.links.linkedin,
      profile.links.leetcode,
    ]);
    expect(within(list).getByRole("link", { name: /github/i })).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(list).getByRole("link", { name: /linkedin/i })).toBeInTheDocument();
    expect(within(list).getByRole("link", { name: /leetcode/i })).toBeInTheDocument();
  });
});
