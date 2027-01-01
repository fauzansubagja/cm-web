import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

/** Kartu OG 1200x630 bertema gelap, dipakai bersama oleh semua halaman. */
export function renderOg(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #0a0a0f 0%, #1a0b10 100%)",
          color: "#f1f1f4",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "#e11d48",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 36,
              fontWeight: 800,
            }}
          >
            CM
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, color: "#a1a1aa" }}>Clan Master</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
          <div style={{ fontSize: 36, color: "#a1a1aa", maxWidth: 900 }}>{subtitle}</div>
        </div>
        <div style={{ height: 8, width: 200, background: "#e11d48", borderRadius: 4 }} />
      </div>
    ),
    { ...OG_SIZE },
  );
}
