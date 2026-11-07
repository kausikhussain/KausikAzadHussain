// Runs in the default jsdom environment: tests/setup.ts touches window, so the node environment cannot load it.
import { describe, expect, it } from "vitest";
import { buildKnowledgeBase } from "@/ai/knowledge";
import { profile, projects, projectSlugs } from "@/content";

describe("knowledge base", () => {
  const kb = buildKnowledgeBase();

  it("is memoised", () => {
    expect(buildKnowledgeBase()).toBe(kb);
  });

  it("has unique chunk ids and non-empty text", () => {
    const ids = kb.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const chunk of kb) expect(chunk.text.trim().length).toBeGreaterThan(20);
  });

  it("covers every project slug with a case-study href", () => {
    for (const slug of projectSlugs) {
      const chunks = kb.filter((c) => c.projectSlug === slug);
      expect(chunks.length, slug).toBeGreaterThanOrEqual(5);
      expect(chunks.some((c) => c.href === `/projects/${slug}`)).toBe(true);
    }
  });

  it("carries feature status words for every feature", () => {
    for (const project of projects) {
      const features = kb.find((c) => c.id === `project:${project.slug}:features`);
      expect(features).toBeDefined();
      for (const f of project.features) expect(features!.text).toContain(`[${f.status}] ${f.title}`);
    }
    const crowd = kb.find((c) => c.id === "project:crowdshield:features")!;
    expect(crowd.text).toMatch(/\[planned\] Gemini briefings via Firebase AI Logic/);
  });

  it("contains no phone number pattern anywhere", () => {
    const all = kb.map((c) => `${c.title}\n${c.text}\n${c.tags.join(" ")}`).join("\n");
    expect(all).not.toContain("7327070843");
    expect(all).not.toMatch(/(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/);
  });

  it("does not index internal provenance (project.sources)", () => {
    const all = kb.map((c) => c.text).join("\n");
    expect(all).not.toContain("raw.githubusercontent.com");
    expect(all).not.toContain("api.github.com");
  });

  it("has a contact chunk with the public email and the phone-privacy note", () => {
    const contact = kb.find((c) => c.kind === "contact");
    expect(contact).toBeDefined();
    expect(contact!.text).toContain(profile.email);
    expect(contact!.text).toContain(profile.links.linkedin);
    expect(contact!.text).toContain("/#contact");
    expect(contact!.text).toMatch(/phone number .* not shared/i);
  });

  it("renders achievement standings exactly", () => {
    const text = kb.find((c) => c.id === "profile:achievements")!.text;
    expect(text).toMatch(/Smart India Hackathon 2025 \(2025\): National Finalist/);
    expect(text).toMatch(/Adobe University Hackathon 2026 \(2026\): Participant/);
    expect(text).toMatch(/IIT Bhubaneswar Hackathon 2025 \(2025\): Participant/);
  });

  it("states zam-zam-traders has no public links", () => {
    const text = kb.find((c) => c.id === "project:zam-zam-traders:results")!.text;
    expect(text).toMatch(/no public repository or live link/);
  });
});
