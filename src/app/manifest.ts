import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/** Volkswagen blue (DESIGN.md) for the browser chrome and splash screen. */
const VW_BLUE = "#001e50";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: "VW Bhubaneswar",
    description: `Authorised ${BRAND.oemCountryName} dealer in ${BRAND.city}, ${BRAND.state}: new Volkswagen cars, test drives, finance, Das WeltAuto and service.`,
    start_url: "/",
    display: "standalone",
    background_color: VW_BLUE,
    theme_color: VW_BLUE,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
