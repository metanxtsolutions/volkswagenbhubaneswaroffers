import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const logoData = await readFile(join(process.cwd(), "public/images/brand/tata-cars-logo.png"), "base64");
const logoSrc = `data:image/png;base64,${logoData}`;

export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg,#0a0f1a 0%,#122347 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img */}
          <img src={logoSrc} alt="TATA.CARS" width={367} height={40} />
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <div style={{ fontSize: 28, fontWeight: 700 }}>OSL Future</div>
            <div style={{ fontSize: 16, letterSpacing: 4, opacity: 0.6 }}>AUTHORISED DEALER</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>Discover the World of TATA Motors</div>
          <div style={{ fontSize: 30, marginTop: 20, opacity: 0.7 }}>Cars · Tata.ev · Test drives · Service | Kolkata</div>
        </div>
        <div style={{ height: 6, width: 220, background: "#4A7BD0", borderRadius: 3 }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
