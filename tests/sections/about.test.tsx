import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { profile } from "@/content";
import { buildTimeline } from "@/components/about/timeline-data";
import { About } from "@/components/sections/about";

describe("About · dossier", () => {
  it("renders the section shell, title and the lead as a pull-quote", () => {
    const { container } = render(<About />);
    const section = container.querySelector("section#about");
    expect(section).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(profile.shortName);
    const quote = container.querySelector("blockquote");
    expect(quote).toHaveTextContent(profile.about.lead);
  });

  it("renders every story paragraph and principle", () => {
    render(<About />);
    for (const p of profile.about.paragraphs) expect(screen.getByText(p)).toBeInTheDocument();
    for (const principle of profile.about.principles) {
      expect(screen.getByRole("heading", { level: 4, name: principle.title })).toBeInTheDocument();
    }
  });

  it("builds the timeline only from real education, leadership and achievement entries", () => {
    const years = buildTimeline(profile);
    const entries = years.flatMap((y) => y.entries);
    expect(entries).toHaveLength(profile.education.length + profile.leadership.length + profile.achievements.length);
    // Chronological years.
    const ys = years.map((y) => y.year);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);

    render(<About />);
    for (const edu of profile.education) expect(screen.getAllByText(edu.credential).length).toBeGreaterThan(0);
    for (const role of profile.leadership) expect(screen.getByRole("heading", { level: 4, name: role.role })).toBeInTheDocument();
    for (const a of profile.achievements) expect(screen.getByRole("heading", { level: 4, name: a.event })).toBeInTheDocument();
  });

  it("offers the web résumé and the PDF download", () => {
    render(<About />);
    const view = screen.getByRole("link", { name: /view résumé/i });
    expect(view).toHaveAttribute("href", "/resume");
    const pdf = screen.getByRole("link", { name: /download pdf/i });
    expect(pdf).toHaveAttribute("href", "/resume/pdf");
    expect(pdf).toHaveAttribute("download");
  });

  it("presents the identity plate as a designed graphic, not a photo", () => {
    const { container } = render(<About />);
    expect(container.querySelector("img")).toBeNull();
    const plate = screen.getByText(/not a photograph/i, { selector: "figcaption" }).closest("figure")!;
    expect(within(plate).getByText(profile.location)).toBeInTheDocument();
  });
});
