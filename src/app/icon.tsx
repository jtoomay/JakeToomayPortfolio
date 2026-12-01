import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

/** A slanted crimson "T" tile that echoes the TOOMAY banner. */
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
        }}
      >
        <div
          style={{
            width: 26,
            height: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#880830",
            borderRadius: 3,
            transform: "skewX(-8deg)",
            color: "#ffffff",
            fontSize: 22,
            fontWeight: 900,
          }}
        >
          T
        </div>
      </div>
    ),
    { ...size },
  );
}
