import type { ReactElement } from "react";
import type { Achievement, Project } from "@/content";
import { profile, projects, skillClusters, siteConfig } from "@/content";

/* =================================================================================================
 * Résumé data — one derivation shared by the web résumé (/resume) and the PDF (/resume/pdf).
 * Built only from `@/content`. There is deliberately no phone field anywhere in this shape.
 * ===============================================================================================*/

export const RESUME_FILENAME = `${profile.name.replace(/\s+/g, "-")}-Resume.pdf`;

const STANDING_LABEL: Record<Achievement["standing"], string> = {
  "national-finalist": "National Finalist",
  finalist: "Finalist",
  participant: "Participant",
  milestone: "Milestone",
};

export interface ResumeProject {
  slug: string;
  title: string;
  year: string;
  tagline: string;
  role: string;
  /** "Solo" or "Team" — read from the case study's factual team description. */
  team: "Solo" | "Team";
  status: string;
  recognition?: string;
  /** Kausik's own contributions, first two only. */
  highlights: string[];
  stack: string[];
  href: string;
}

export interface ResumeData {
  name: string;
  title: string;
  location: string;
  email: string;
  links: { label: string; href: string; display: string }[];
  summary: string;
  availability: string;
  education: { institution: string; location?: string; credential: string; period: string; score?: string }[];
  featured: ResumeProject[];
  other: ResumeProject[];
  skills: { label: string; items: string[] }[];
  achievements: { label: string; event: string; standing: string; year: string; detail: string }[];
  leadership: { org: string; role: string; period: string }[];
}

function displayUrl(href: string): string {
  try {
    const url = new URL(href);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
  } catch {
    return href;
  }
}

function toResumeProject(project: Project): ResumeProject {
  const team = /^solo\b/i.test(project.role.team.trim()) ? "Solo" : "Team";
  return {
    slug: project.slug,
    title: project.title,
    year: project.year,
    tagline: project.tagline,
    role: project.role.title,
    team,
    status: project.status.label,
    recognition: project.recognition,
    highlights: project.role.contributions.slice(0, 2),
    stack: project.stack
      .filter((group) => !/planned/i.test(group.group))
      .flatMap((group) => group.items)
      .slice(0, 7),
    href: `${siteConfig.url}/projects/${project.slug}`,
  };
}

export function getResumeData(): ResumeData {
  return {
    name: profile.name,
    title: profile.title,
    location: profile.location,
    email: profile.email,
    links: [
      { label: "Portfolio", href: siteConfig.url, display: displayUrl(siteConfig.url) },
      { label: "GitHub", href: profile.links.github, display: displayUrl(profile.links.github) },
      { label: "LinkedIn", href: profile.links.linkedin, display: displayUrl(profile.links.linkedin) },
      { label: "LeetCode", href: profile.links.leetcode, display: displayUrl(profile.links.leetcode) },
    ],
    summary: profile.intro,
    availability: profile.availability,
    education: profile.education.map((e) => ({ ...e })),
    featured: projects.filter((p) => p.featured).map(toResumeProject),
    other: projects.filter((p) => !p.featured).map(toResumeProject),
    skills: skillClusters
      .map((cluster) => ({
        label: cluster.label,
        items: cluster.skills.filter((s) => s.depth === "core" || s.depth === "working").map((s) => s.name),
      }))
      .filter((cluster) => cluster.items.length > 0),
    achievements: profile.achievements.map((a) => ({
      label: a.title,
      event: a.event,
      standing: STANDING_LABEL[a.standing],
      year: a.year,
      detail: a.detail,
    })),
    leadership: profile.leadership.map(({ org, role, period }) => ({ org, role, period })),
  };
}

/* =================================================================================================
 * PDF rendering (@react-pdf/renderer, server only)
 * The renderer is imported lazily so pages that only need `getResumeData()` never load it.
 * ===============================================================================================*/

type PdfModule = typeof import("@react-pdf/renderer");

/**
 * The built-in PDF fonts (Helvetica, Times) only cover WinAnsi. Map the few typographic characters
 * content may use outside that set, and drop anything else rather than render a broken glyph.
 */
const PDF_REPLACEMENTS: [RegExp, string][] = [
  [/→/g, "->"],
  [/←/g, "<-"],
  [/↔/g, "<->"],
  [/≤/g, "<="],
  [/≥/g, ">="],
  [/≈/g, "~"],
  [/−/g, "-"],
  [/[    ]/g, " "],
  [/θ/g, "theta"],
  [/α/g, "alpha"],
  [/λ/g, "lambda"],
  [/∎/g, ""],
];
const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";

export function pdfSafe(text: string): string {
  let out = text;
  for (const [pattern, replacement] of PDF_REPLACEMENTS) out = out.replace(pattern, replacement);
  return Array.from(out)
    .filter((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || ch === "\n" || WIN_ANSI_EXTRA.includes(ch);
    })
    .join("");
}

const INK = "#0c1120";
const SOFT = "#3a4256";
const MUTED = "#5d6577";
const ACCENT = "#1f4fe0";
const RULE = "#d9d5cc";

function buildDocument(P: PdfModule, data: ResumeData): ReactElement<import("@react-pdf/renderer").DocumentProps> {
  const { Document, Page, Text, View, Link, StyleSheet } = P;
  const t = pdfSafe;

  const s = StyleSheet.create({
    page: { paddingTop: 42, paddingBottom: 48, paddingHorizontal: 46, fontFamily: "Helvetica", fontSize: 9, color: INK, lineHeight: 1.42 },
    name: { fontFamily: "Times-Roman", fontSize: 30, letterSpacing: -0.6, lineHeight: 1 },
    title: { marginTop: 6, fontSize: 9.5, color: SOFT, letterSpacing: 0.2 },
    contact: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", fontSize: 8.4, color: SOFT },
    contactItem: { marginRight: 12, marginBottom: 2 },
    link: { color: INK, textDecoration: "none" },
    rule: { marginTop: 14, borderBottomWidth: 0.75, borderBottomColor: INK },
    section: { flexDirection: "row", marginTop: 14 },
    sectionLabel: { width: 92, paddingTop: 1.5, fontFamily: "Helvetica-Bold", fontSize: 7, letterSpacing: 1.3, color: ACCENT, textTransform: "uppercase" },
    sectionBody: { flex: 1 },
    para: { color: SOFT },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
    strong: { fontFamily: "Helvetica-Bold", color: INK },
    meta: { fontSize: 8, color: MUTED },
    item: { marginBottom: 8, paddingBottom: 8, borderBottomWidth: 0.5, borderBottomColor: RULE },
    itemLast: { marginBottom: 0 },
    bullet: { flexDirection: "row", marginTop: 2 },
    bulletDot: { width: 9, color: ACCENT },
    bulletText: { flex: 1, color: SOFT },
    tag: { fontSize: 7.6, color: MUTED, marginTop: 3 },
    footer: { position: "absolute", bottom: 22, left: 46, right: 46, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: MUTED },
  });

  const section = (label: string, body: ReactElement, opts?: { wrap?: boolean }) => (
    <View style={s.section} wrap={opts?.wrap ?? true} key={label}>
      <Text style={s.sectionLabel}>{t(label)}</Text>
      <View style={s.sectionBody}>{body}</View>
    </View>
  );

  const bullet = (text: string, key: string | number) => (
    <View style={s.bullet} key={key}>
      <Text style={s.bulletDot}>–</Text>
      <Text style={s.bulletText}>{t(text)}</Text>
    </View>
  );

  const projectItem = (p: ResumeProject, last: boolean) => (
    <View key={p.slug} style={last ? [s.item, s.itemLast, { borderBottomWidth: 0, paddingBottom: 0 }] : s.item} wrap={false}>
      <View style={s.row}>
        <Text style={{ flex: 1 }}>
          <Link src={p.href} style={[s.link, s.strong]}>
            {t(p.title)}
          </Link>
          <Text style={{ color: MUTED }}>{t(`  ·  ${p.team} · ${p.role}`)}</Text>
        </Text>
        <Text style={[s.meta, { marginLeft: 8 }]}>{t(`${p.year} · ${p.status}`)}</Text>
      </View>
      <Text style={[s.para, { marginTop: 2 }]}>{t(p.tagline)}</Text>
      {p.recognition ? <Text style={[s.meta, { color: ACCENT, marginTop: 2 }]}>{t(p.recognition)}</Text> : null}
      {p.highlights.map((h, i) => bullet(h, i))}
      {p.stack.length ? <Text style={s.tag}>{t(p.stack.join(" · "))}</Text> : null}
    </View>
  );

  return (
    <Document
      title={t(`${data.name} — Résumé`)}
      author={t(data.name)}
      subject={t(data.title)}
      keywords={t(siteConfig.keywords.join(", "))}
      creator={t(data.name)}
      producer="@react-pdf/renderer"
      language="en-IN"
    >
      <Page size="A4" style={s.page}>
        {/* Masthead */}
        <View>
          <Text style={s.name}>{t(data.name)}</Text>
          <Text style={s.title}>{t(data.title)}</Text>
          <View style={s.contact}>
            <Text style={s.contactItem}>{t(data.location)}</Text>
            <Link src={`mailto:${data.email}`} style={[s.link, s.contactItem]}>
              {t(data.email)}
            </Link>
            {data.links.map((l) => (
              <Link key={l.label} src={l.href} style={[s.link, s.contactItem]}>
                {t(l.display)}
              </Link>
            ))}
          </View>
          <View style={s.rule} />
        </View>

        {section(
          "Profile",
          <>
            <Text style={s.para}>{t(data.summary)}</Text>
            <Text style={[s.meta, { marginTop: 3 }]}>{t(data.availability)}</Text>
          </>,
        )}

        {section(
          "Education",
          <>
            {data.education.map((e, i) => (
              <View key={e.institution} style={[s.row, { marginTop: i === 0 ? 0 : 4 }]} wrap={false}>
                <Text style={{ flex: 1 }}>
                  <Text style={s.strong}>{t(e.institution)}</Text>
                  <Text style={{ color: SOFT }}>{t(`  ·  ${e.credential}${e.score ? ` · ${e.score}` : ""}`)}</Text>
                </Text>
                <Text style={[s.meta, { marginLeft: 8 }]}>{t(e.period)}</Text>
              </View>
            ))}
          </>,
        )}

        {section(
          "Selected work",
          <>{data.featured.map((p, i) => projectItem(p, i === data.featured.length - 1))}</>,
        )}

        {section(
          "Also built",
          <>
            {data.other.map((p) => (
              <Text key={p.slug} style={[s.para, { marginBottom: 2 }]}>
                <Link src={p.href} style={[s.link, s.strong]}>
                  {t(p.title)}
                </Link>
                <Text>{t(` (${p.team.toLowerCase()}, ${p.year}) — ${p.tagline}`)}</Text>
              </Text>
            ))}
          </>,
        )}

        {section(
          "Skills",
          <>
            {data.skills.map((g) => (
              <Text key={g.label} style={[s.para, { marginBottom: 1.5 }]}>
                <Text style={s.strong}>{t(g.label)}: </Text>
                {t(g.items.join(", "))}
              </Text>
            ))}
          </>,
        )}

        {section(
          "Achievements",
          <>
            {data.achievements.map((a) => (
              <View key={`${a.event}-${a.year}`} style={[s.row, { marginBottom: 2 }]} wrap={false}>
                <Text style={{ flex: 1 }}>
                  <Text style={s.strong}>{t(a.event)}</Text>
                  <Text style={{ color: SOFT }}>{t(` — ${a.label}`)}</Text>
                </Text>
                <Text style={[s.meta, { marginLeft: 8 }]}>{t(a.year)}</Text>
              </View>
            ))}
          </>,
        )}

        {section(
          "Leadership",
          <>
            {data.leadership.map((l) => (
              <View key={`${l.role}-${l.period}`} style={[s.row, { marginBottom: 2 }]} wrap={false}>
                <Text style={{ flex: 1 }}>
                  <Text style={s.strong}>{t(l.role)}</Text>
                  <Text style={{ color: SOFT }}>{t(`  ·  ${l.org}`)}</Text>
                </Text>
                <Text style={[s.meta, { marginLeft: 8 }]}>{t(l.period)}</Text>
              </View>
            ))}
          </>,
        )}

        <View style={s.footer} fixed>
          <Text>{t(`${data.name} · ${displayUrl(siteConfig.url)}`)}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/** Renders the résumé PDF from content. Server only. */
export async function renderResumePdf(): Promise<Buffer> {
  const P = await import("@react-pdf/renderer");
  return P.renderToBuffer(buildDocument(P, getResumeData()));
}
