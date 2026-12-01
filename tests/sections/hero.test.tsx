import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { profile } from "@/content";
import { Hero } from "@/components/sections/hero";

describe("Hero", () => {
  it("renders a single h1 named with the full name and the manifesto", () => {
    render(<Hero />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveAccessibleName(`${profile.name} — ${profile.manifesto.join(" ")}`);
  });

  it("draws the name and the manifesto lines inside the h1 (decorative copy hidden from AT)", () => {
    render(<Hero />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(within(h1).getByText(profile.name, { selector: "span:not(.sr-only)" })).toBeInTheDocument();
    const visual = h1.querySelector("[aria-hidden='true']");
    expect(visual).not.toBeNull();
    // Display lines use the expanded grotesk; the whole manifesto is drawn, word for word.
    const lines = Array.from(visual!.querySelectorAll(".display-grotesk"));
    expect(lines.length).toBeGreaterThanOrEqual(profile.manifesto.length);
    const drawn = lines.map((l) => l.textContent).join(" ").replace(/\s+/g, " ").trim();
    expect(drawn).toBe(profile.manifesto.join(" "));
    // One emphasised word in Instrument Serif italic, and one ghost (outlined) line.
    expect(visual!.querySelector(".display.italic")?.textContent).toBe("future.");
    expect(visual!.querySelector(".text-outline")).not.toBeNull();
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

  it("shows roles, the supporting statement and availability from content", () => {
    const { container } = render(<Hero />);
    for (const role of profile.roles) expect(container.textContent).toContain(role);
    expect(screen.getByText(profile.headline)).toBeVisible();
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
