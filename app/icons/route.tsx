import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const param = new URL(request.url).searchParams.get("s");
  const s = param === "512" ? 512 : 192;
  const px = (ratio: number) => Math.round(s * ratio);

  return new ImageResponse(
    (
      <div
        style={{
          width: s,
          height: s,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#7C3AED",
        }}
      >
        <div
          style={{
            width: px(0.62),
            height: px(0.5),
            borderRadius: "50%",
            background: "#FBC02D",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            alignItems: "stretch",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: px(0.14),
              left: px(0.16),
              width: px(0.07),
              height: px(0.07),
              borderRadius: "50%",
              background: "#1E1B4B",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: px(0.14),
              right: px(0.16),
              width: px(0.07),
              height: px(0.07),
              borderRadius: "50%",
              background: "#1E1B4B",
            }}
          />
          <div style={{ height: px(0.05), background: "#1E1B4B", marginBottom: px(0.05) }} />
          <div style={{ height: px(0.05), background: "#1E1B4B", marginBottom: px(0.05) }} />
        </div>
      </div>
    ),
    { width: s, height: s }
  );
}