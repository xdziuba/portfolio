import { ImageResponse } from "next/og";
import { HERO } from "@/content/site";

/** Satori supports flexbox only and no external fonts without loading them; keep it to boxes. */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${HERO.name}, ${HERO.role}`;

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0a0a0b",
          padding: 64,
          fontFamily: "monospace",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 20,
            background: "rgba(255,255,255,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "18px 24px",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            {["#3a3a3f", "#3a3a3f", "#3a3a3f"].map((c, i) => (
              <div key={i} style={{ width: 14, height: 14, borderRadius: 14, background: c, display: "flex" }} />
            ))}
            <div style={{ display: "flex", marginLeft: 16, fontSize: 22, color: "#75757d" }}>~/</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", padding: "48px 56px", gap: 18 }}>
            <div style={{ display: "flex", fontSize: 30, color: "#7cffc4" }}>$ whoami</div>
            <div style={{ display: "flex", fontSize: 92, color: "#f2f2f3", letterSpacing: -3, fontWeight: 700 }}>
              {HERO.name}
            </div>
            <div style={{ display: "flex", fontSize: 34, color: "#a1a1a8" }}>{HERO.role}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 36, fontSize: 26, color: "#75757d" }}>
              github.com/xdziuba
              <div style={{ display: "flex", width: 16, height: 30, background: "#7cffc4" }} />
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
