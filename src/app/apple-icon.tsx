import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: "SK" monogram on near-black with the cyan signal dot and a hairline frame. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          background: "#05070d",
          color: "#ece8df",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 14,
            left: 14,
            right: 14,
            bottom: 14,
            display: "flex",
            border: "1px solid rgba(236, 232, 223, 0.14)",
            borderRadius: 34,
          }}
        />
        <div style={{ display: "flex", fontSize: 84, letterSpacing: -5, fontWeight: 500 }}>SK</div>
        <div
          style={{
            position: "absolute",
            top: 40,
            right: 40,
            width: 16,
            height: 16,
            borderRadius: 16,
            background: "#4cc9ff",
            boxShadow: "0 0 18px rgba(76, 201, 255, 0.7)",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
