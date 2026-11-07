import { ImageResponse } from "next/og";
import { categoryLabels, getProject, profile, projectSlugs } from "@/content";

/*
 * Social card per case study. Image output cannot read CSS variables, so the dark-theme
 * token values are written out here (background #05070d, ivory #ece8df, muted #9aa1b2,
 * hairline rgba(236,232,223,0.12)). The project accent comes from content.
 */
const BG = "#05070d";
const INK = "#ece8df";
const MUTED = "#9aa1b2";
const HAIRLINE = "rgba(236, 232, 223, 0.12)";

export const alt = `Case study by ${profile.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  const title = project?.title ?? "Projects";
  const tagline = project?.tagline ?? profile.title;
  const accent = project?.accent ?? "#4cc9ff";
  const status = project?.status.label;
  const categories = project ? project.categories.map((c) => categoryLabels[c]).join(" / ") : "";
  const titleSize = title.length > 34 ? 72 : title.length > 20 ? 92 : 120;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: BG,
          backgroundImage: `radial-gradient(circle at 88% 8%, ${accent}33, transparent 46%)`,
          color: INK,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 22, letterSpacing: 4, color: MUTED }}>
            <div style={{ width: 48, height: 2, background: accent }} />
            <span>CASE STUDY</span>
            {categories ? <span style={{ color: MUTED }}>· {categories.toUpperCase()}</span> : null}
          </div>
          {project ? (
            <div style={{ display: "flex", fontSize: 22, color: MUTED }}>{project.year}</div>
          ) : null}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: titleSize, lineHeight: 1, letterSpacing: -2, color: INK }}>
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 34, lineHeight: 1.3, color: MUTED, maxWidth: 980 }}>{tagline}</div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${HAIRLINE}`,
            paddingTop: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: accent }} />
            <span>{profile.name}</span>
          </div>
          {status ? (
            <div
              style={{
                display: "flex",
                fontSize: 22,
                color: accent,
                border: `1px solid ${accent}88`,
                borderRadius: 999,
                padding: "8px 20px",
              }}
            >
              {status}
            </div>
          ) : null}
        </div>
      </div>
    ),
    { ...size },
  );
}
