import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Browser-tab icon: "SK" monogram on near-black with the cyan signal dot. */
export default function Icon() {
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
          borderRadius: 8,
          color: "#ece8df",
          fontSize: 17,
          fontWeight: 600,
          letterSpacing: -1,
        }}
      >
        SK
        <div
          style={{
            position: "absolute",
            top: 4,
            right: 4,
            width: 5,
            height: 5,
            borderRadius: 5,
            background: "#4cc9ff",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
