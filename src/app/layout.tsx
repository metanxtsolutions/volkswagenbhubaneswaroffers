import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { TrackingScripts } from "@/components/analytics/tracking-scripts";
import { getActiveTracking } from "@/lib/data/public";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], weight: ["500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl("/")),
  title: { default: "TATA OSL Future | Authorised TATA Motors Dealer in Kolkata", template: "%s | OSL Future" },
  description:
    "TATA OSL Future is an authorised TATA Motors dealer in Kolkata. Explore TATA cars and Tata.ev, book a test drive, request prices and book a service.",
  applicationName: "TATA OSL Future",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0a0f1a",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const tracking = await getActiveTracking();
  return (
    <html lang="en-IN" className={`${inter.variable} ${manrope.variable}`}>
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before hydration. */}
      <body suppressHydrationWarning>
        {children}
        <TrackingScripts tracking={tracking} />
      </body>
    </html>
  );
}
