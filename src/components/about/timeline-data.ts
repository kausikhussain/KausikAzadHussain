import type { Profile } from "@/content";

/**
 * Personal timeline for the About dossier, built only from real content entries:
 * `profile.education`, `profile.leadership` and `profile.achievements`. Nothing is invented;
 * an entry's year is the first four-digit year in its own period/year string.
 */

export type TimelineKind = "education" | "leadership" | "recognition";

export interface TimelineEntry {
  id: string;
  kind: TimelineKind;
  year: number;
  title: string;
  subtitle: string;
  /** Period exactly as written in content. */
  period: string;
  detail?: string;
  current?: boolean;
  href?: string;
}

export interface TimelineYear {
  year: number;
  entries: TimelineEntry[];
}

export const KIND_LABEL: Record<TimelineKind, string> = {
  education: "Education",
  leadership: "Leadership",
  recognition: "Recognition",
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function firstYear(text: string): number | null {
  const match = text.match(/\d{4}/);
  return match ? Number(match[0]) : null;
}

/** Month index (0–11) if the string names one before its first year, otherwise null. */
function firstMonth(text: string): number | null {
  const match = text.toLowerCase().match(/^([a-z]{3})/);
  if (!match) return null;
  const i = MONTHS.indexOf(match[1]);
  return i >= 0 ? i : null;
}

export function buildTimeline(profile: Pick<Profile, "education" | "leadership" | "achievements">): TimelineYear[] {
  const entries: (TimelineEntry & { month: number | null; order: number })[] = [];
  let order = 0;

  for (const edu of profile.education) {
    const year = firstYear(edu.period);
    if (year === null) continue;
    entries.push({
      id: `edu-${edu.institution}-${edu.period}`,
      kind: "education",
      year,
      title: edu.credential,
      subtitle: edu.location ? `${edu.institution}, ${edu.location}` : edu.institution,
      period: edu.period,
      month: firstMonth(edu.period),
      order: order++,
    });
  }

  for (const role of profile.leadership) {
    const year = firstYear(role.period);
    if (year === null) continue;
    entries.push({
      id: `lead-${role.org}-${role.role}`,
      kind: "leadership",
      year,
      title: role.role,
      subtitle: role.org,
      period: role.period,
      current: role.current,
      month: firstMonth(role.period),
      order: order++,
    });
  }

  for (const a of profile.achievements) {
    const year = firstYear(a.year);
    if (year === null) continue;
    entries.push({
      id: `ach-${a.id}`,
      kind: "recognition",
      year,
      title: a.event,
      subtitle: a.title,
      period: a.year,
      detail: a.detail,
      href: a.projectSlug ? `/projects/${a.projectSlug}` : undefined,
      month: null,
      order: order++,
    });
  }

  // Chronological by year; inside a year, entries with a known month go by month, the rest keep content order.
  entries.sort((x, y) => {
    if (x.year !== y.year) return x.year - y.year;
    if (x.month !== null && y.month !== null && x.month !== y.month) return x.month - y.month;
    return x.order - y.order;
  });

  const years: TimelineYear[] = [];
  for (const item of entries) {
    const entry: TimelineEntry = {
      id: item.id,
      kind: item.kind,
      year: item.year,
      title: item.title,
      subtitle: item.subtitle,
      period: item.period,
      detail: item.detail,
      current: item.current,
      href: item.href,
    };
    const last = years[years.length - 1];
    if (last && last.year === entry.year) last.entries.push(entry);
    else years.push({ year: entry.year, entries: [entry] });
  }
  return years;
}
