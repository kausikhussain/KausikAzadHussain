import type { ArchNode, Feature, FeatureStatus, MediaAsset, Project, ResearchDetail } from "@/content";

/**
 * Pure helpers for the featured-projects showcase. Every fact a composition renders is
 * looked up from content here (architecture nodes, features, equations), so the
 * compositions stay art direction only. Lookups that miss simply drop the item.
 */

export const pad = (n: number) => String(n).padStart(2, "0");

export const STATUS_ORDER: FeatureStatus[] = ["implemented", "simulated", "prototype", "planned"];

export function countByStatus(features: Feature[]): Record<FeatureStatus, number> {
  const counts: Record<FeatureStatus, number> = { implemented: 0, simulated: 0, prototype: 0, planned: 0 };
  for (const f of features) counts[f.status] += 1;
  return counts;
}

/** Architecture nodes by id, in the order requested; unknown ids are skipped. */
export function archNodes(project: Project, ids: string[]): ArchNode[] {
  const byId = new Map(project.architecture.nodes.map((n) => [n.id, n]));
  return ids.map((id) => byId.get(id)).filter((n): n is ArchNode => Boolean(n));
}

export function archNode(project: Project, id: string): ArchNode | undefined {
  return project.architecture.nodes.find((n) => n.id === id);
}

export function archGroupNodes(project: Project, groupId: string): ArchNode[] {
  return project.architecture.nodes.filter((n) => n.group === groupId);
}

export function archGroupLabel(project: Project, groupId: string): string | undefined {
  return project.architecture.groups.find((g) => g.id === groupId)?.label;
}

/** Feature whose title starts with `title` (case-insensitive). */
export function findFeature(project: Project, title: string): Feature | undefined {
  const t = title.toLowerCase();
  return project.features.find((f) => f.title.toLowerCase().startsWith(t));
}

export function findEquation(
  research: ResearchDetail | undefined,
  label: string,
): ResearchDetail["equations"][number] | undefined {
  if (!research) return undefined;
  return research.equations.find((e) => e.label.toLowerCase().startsWith(label.toLowerCase())) ?? research.equations[0];
}

/** First stack items across groups (optionally only groups whose name matches `groupMatch`). */
export function stackItems(project: Project, count: number, groupMatch?: RegExp): string[] {
  const groups = groupMatch ? project.stack.filter((g) => groupMatch.test(g.group)) : project.stack;
  // Never surface "planned" / "not connected" groups as the key stack.
  const real = groups.filter((g) => !/planned|not connected|not in code/i.test(g.group));
  return real.flatMap((g) => g.items).slice(0, count);
}

/** A stack item matching `pattern`, e.g. /cpu/i → "PyTorch (CPU)". */
export function stackItem(project: Project, pattern: RegExp): string | undefined {
  return project.stack.flatMap((g) => g.items).find((i) => pattern.test(i));
}

/** Honest provenance label for a media asset: "Live capture · host" or "Illustration". */
export function mediaLabel(asset: MediaAsset): string {
  if (asset.kind === "screenshot") {
    let host = "";
    try {
      host = asset.capturedFrom ? new URL(asset.capturedFrom).host : "";
    } catch {
      host = "";
    }
    return host ? `Live capture · ${host}` : "Live capture";
  }
  return "Illustration";
}
