import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

/** Volkswagen design tokens (DESIGN.md): VW blue, cyan accent. */
const VW_BLUE = "#001e50";
const CYAN = "#00b0f0";

/** The default social sharing image (1200 x 630) for pages without their own. Text only: no logo artwork is drawn. */
export async function GET() {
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
          background: VW_BLUE,
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 34, fontWeight: 600 }}>{BRAND.name}</div>
          <div style={{ fontSize: 18, letterSpacing: 4, opacity: 0.7 }}>{`AUTHORISED ${BRAND.oemCountryName.toUpperCase()} DEALER`}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 72, fontWeight: 300, lineHeight: 1.08 }}>Volkswagen cars, test drives and service in Odisha</div>
          <div style={{ fontSize: 28, marginTop: 24, opacity: 0.75 }}>New cars, Das WeltAuto pre-owned, finance and service | Bhubaneswar</div>
        </div>
        <div style={{ height: 6, width: 220, background: CYAN }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
