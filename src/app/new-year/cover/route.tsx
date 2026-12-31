import { ImageResponse } from "next/og";
export function GET() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#2549ef", padding: 58 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            background: "#fff8e5",
            border: "8px solid #101940",
            borderRadius: 30,
            color: "#101940",
            boxShadow: "16px 16px #101940",
          }}
        >
          <div
            style={{
              display: "flex",
              background: "#b6f95a",
              padding: "16px 40px",
              fontSize: 38,
              borderBottom: "6px solid #101940",
            }}
          >
            FRIENDSHIP OS / v2027.0
          </div>
          <div style={{ display: "flex", margin: "auto", fontSize: 142, fontWeight: 900 }}>Hello, 2027!</div>
          <div
            style={{
              display: "flex",
              margin: "0 auto 56px",
              background: "#ffce39",
              padding: "12px 34px",
              fontSize: 42,
              transform: "rotate(-3deg)",
            }}
          >
            A little surprise from Dhruv
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
