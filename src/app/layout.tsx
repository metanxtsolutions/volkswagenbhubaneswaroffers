import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import { TrackingScripts } from "@/components/analytics/tracking-scripts";
import { BRAND } from "@/lib/brand";
import { getActiveTracking } from "@/lib/data/public";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

/** Body and interface. */
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

/**
 * Display. Volkswagen's own faces (VW Head, VW Text) are proprietary, so headlines use Outfit, a geometric grotesque
 * set at light weights with tight tracking to sit in the same register. It is never presented as the house face.
 */
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["200", "300", "400", "500", "600"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl("/")),
  title: {
    default: `${BRAND.name} | Authorised ${BRAND.oem} Dealer in ${BRAND.state}`,
    template: `%s | ${BRAND.name}`,
  },
  description: `${BRAND.name} is an authorised ${BRAND.oemCountryName} dealer in ${BRAND.state}, with a sales showroom at Pahal and a service centre at Bhanpur on NH 16. Explore the range, book a test drive, request prices and book a service.`,
  applicationName: BRAND.name,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#001e50",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const tracking = await getActiveTracking();
  return (
    <html lang="en-IN" className={`${inter.variable} ${outfit.variable}`}>
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before hydration. */}
      <body suppressHydrationWarning>
        {children}
        <TrackingScripts tracking={tracking} />
      </body>
    </html>
  );
}
