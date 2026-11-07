import { describe, expect, it } from "vitest";
import { categoryLabels, featuredProjects, getProject, projectSlugs, projects, statusLabels } from "@/content";

const STATUSES = Object.keys(statusLabels);
const CATEGORIES = Object.keys(categoryLabels);
const VISUALS = [
  "crowd-map",
  "distributed-nodes",
  "telemed-flow",
  "research-figure",
  "realtime-sync",
  "ride-dispatch",
  "lms-roles",
  "storefront",
  "site-sections",
  "rag-pipeline",
  "consent-ledger",
];

describe("project content integrity", () => {
  it("has unique slugs, URL-safe and resolvable", () => {
    expect(new Set(projectSlugs).size).toBe(projectSlugs.length);
    for (const slug of projectSlugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(getProject(slug)?.slug).toBe(slug);
    }
    expect(getProject("does-not-exist")).toBeUndefined();
  });

  it("is ordered by `order` with unique order values", () => {
    const orders = projects.map((p) => p.order);
    expect(new Set(orders).size).toBe(orders.length);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
    expect(featuredProjects.every((p) => p.featured)).toBe(true);
  });

  describe.each(projects.map((p) => [p.slug, p] as const))("%s", (_, project) => {
    it("has non-empty features with valid statuses", () => {
      expect(project.features.length).toBeGreaterThan(0);
      for (const f of project.features) {
        expect(STATUSES).toContain(f.status);
        expect(f.title.trim()).not.toBe("");
        expect(f.detail.trim()).not.toBe("");
      }
    });

    it("has a valid architecture: unique node ids, known groups, edges between existing nodes", () => {
      const { nodes, edges, groups } = project.architecture;
      expect(nodes.length).toBeGreaterThan(0);
      const ids = nodes.map((n) => n.id);
      expect(new Set(ids).size).toBe(ids.length);
      const groupIds = new Set(groups.map((g) => g.id));
      for (const n of nodes) {
        expect(groupIds.has(n.group), `${project.slug}: node ${n.id} has unknown group ${n.group}`).toBe(true);
        expect(n.x).toBeGreaterThanOrEqual(0);
        expect(n.x).toBeLessThanOrEqual(100);
        expect(n.y).toBeGreaterThanOrEqual(0);
        expect(n.y).toBeLessThanOrEqual(100);
      }
      const idSet = new Set(ids);
      for (const e of edges) {
        expect(idSet.has(e.from), `${project.slug}: edge from unknown node "${e.from}"`).toBe(true);
        expect(idSet.has(e.to), `${project.slug}: edge to unknown node "${e.to}"`).toBe(true);
        expect(e.from).not.toBe(e.to);
      }
    });

    it("uses known categories, a known visual and a hex accent", () => {
      expect(project.categories.length).toBeGreaterThan(0);
      for (const c of project.categories) expect(CATEGORIES).toContain(c);
      expect(VISUALS).toContain(project.visual);
      expect(project.accent).toMatch(/^#[0-9a-f]{6}$/i);
    });

    it("labels its visual honestly and keeps links well-formed", () => {
      expect(project.visualCaption).toMatch(/illustrative/i);
      for (const link of project.links) expect(link.href).toMatch(/^https:\/\//);
    });

    it("has the narrative fields a case study needs", () => {
      expect(project.workflow.length).toBeGreaterThan(0);
      expect(project.decisions.length).toBeGreaterThan(0);
      expect(project.challenges.length).toBeGreaterThan(0);
      expect(project.lessons.length).toBeGreaterThan(0);
      expect(project.future.length).toBeGreaterThan(0);
      expect(project.role.contributions.length).toBeGreaterThan(0);
      expect(project.kaiPrompts.length).toBeGreaterThan(0);
    });
  });

  it("keeps the DI-UGMT manuscript explicitly unpublished", () => {
    const research = getProject("di-ugmt")?.research;
    expect(research).toBeDefined();
    expect(research?.publicationStatus).toMatch(/unpublished/i);
    expect(research?.publicationStatus).not.toMatch(/under review|accepted/i);
  });
});
