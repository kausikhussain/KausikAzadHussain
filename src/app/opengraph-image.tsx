import { ImageResponse } from "next/og";
import { profile, siteConfig } from "@/content";

export const alt = `${profile.name}: ${profile.title}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#05070d";
const INK = "#ece8df";
const SOFT = "#b9b5ab";
const MUTED = "#9aa1b2";
const SIGNAL = "#4cc9ff";
const LINE = "rgba(236, 232, 223, 0.08)";

const host = siteConfig.url.replace(/^https?:\/\//, "");

/**
 * Social card: dark editorial layout with a hairline measurement grid fading in from the right,
 * the name set large, the title line in mono-style caps and the headline beneath.
 * Uses the font bundled with next/og so generation never depends on a network fetch.
 */
export default function OpengraphImage() {
  const [first, ...rest] = profile.headline.split(". ");
  const second = rest.join(". ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          background: BG,
          color: INK,
          padding: "64px 72px",
        }}
      >
        {/* Hairline grid, strongest on the right */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            backgroundImage: `linear-gradient(to right, ${LINE} 1px, transparent 1px), linear-gradient(to bottom, ${LINE} 1px, transparent 1px)`,
            backgroundSize: "64px 64px",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            backgroundImage: `linear-gradient(to right, ${BG} 0%, ${BG} 38%, rgba(5, 7, 13, 0.55) 70%, rgba(5, 7, 13, 0.1) 100%)`,
          }}
        />
        {/* Signal node motif */}
        <div
          style={{
            position: "absolute",
            right: 150,
            top: 170,
            width: 14,
            height: 14,
            borderRadius: 14,
            background: SIGNAL,
            boxShadow: `0 0 40px ${SIGNAL}`,
          }}
        />
        <div style={{ position: "absolute", right: 156, top: 184, width: 1, height: 190, background: "rgba(76, 201, 255, 0.35)" }} />
        <div style={{ position: "absolute", right: 92, top: 374, width: 128, height: 1, background: "rgba(76, 201, 255, 0.35)" }} />
        <div style={{ position: "absolute", right: 86, top: 368, width: 12, height: 12, borderRadius: 12, border: `1px solid ${SIGNAL}` }} />

        {/* Top row */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, position: "relative" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 52,
              height: 52,
              borderRadius: 52,
              border: "1px solid rgba(236, 232, 223, 0.22)",
              fontSize: 22,
              letterSpacing: -1,
            }}
          >
            SK
          </div>
          <div style={{ display: "flex", fontSize: 18, letterSpacing: 4, textTransform: "uppercase", color: MUTED }}>
            Portfolio <span style={{ color: SIGNAL, margin: "0 12px" }}>/</span> Signal → System
          </div>
        </div>

        {/* Name + lines */}
        <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
          <div style={{ display: "flex", fontSize: 104, letterSpacing: -5, lineHeight: 1, fontWeight: 500 }}>{profile.name}</div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: SIGNAL }}>
            {profile.title}
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 26, fontSize: 34, lineHeight: 1.25, color: SOFT }}>
            <span>{second ? `${first}.` : first}</span>
            {second ? <span style={{ color: MUTED }}>{second}</span> : null}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            position: "relative",
            borderTop: "1px solid rgba(236, 232, 223, 0.12)",
            paddingTop: 22,
            fontSize: 19,
            color: MUTED,
            letterSpacing: 1,
          }}
        >
          <span>{host}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: 8, background: "#3ddc97" }} />
            {profile.availability}
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
