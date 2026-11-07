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
  it("renders a single h1 named with the full name and the statement", () => {
    render(<Hero />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveAccessibleName(`${profile.name} — ${profile.headline}`);
  });

  it("leads visually with the short name inside the h1, with the full name as a label", () => {
    render(<Hero />);
    const h1 = screen.getByRole("heading", { level: 1 });
    // The wordmark is uppercased by CSS, so the DOM text is the content value.
    expect(within(h1).getByText(profile.shortName).closest(".uppercase")).not.toBeNull();
    expect(within(h1).getByText(profile.name, { selector: "span:not(.sr-only)" })).toBeInTheDocument();
  });

  it("is the #hero landmark", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("section#hero")).not.toBeNull();
  });

  it("links the CTAs to the projects and about sections", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: /explore my work/i })).toHaveAttribute("href", "#projects");
    expect(screen.getByRole("link", { name: /about me/i })).toHaveAttribute("href", "#about");
    expect(screen.getByRole("link", { name: /scroll to about/i })).toHaveAttribute("href", "#about");
  });

  it("shows roles, statement, intro and availability from content", () => {
    const { container } = render(<Hero />);
    const roles = Array.from(container.querySelectorAll("p")).find(
      (p) => p.textContent === profile.roles.join(" · "),
    );
    expect(roles).toBeDefined();
    // The statement is drawn once visually (aria-hidden; it is already in the h1's name).
    const statement = Array.from(container.querySelectorAll("p[aria-hidden='true']")).find(
      (p) => p.textContent === profile.headline,
    );
    expect(statement).toBeDefined();
    expect(statement?.querySelector(".italic")?.textContent).toBe("intelligent");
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
