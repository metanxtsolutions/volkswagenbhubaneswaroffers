import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/**
 * Permanent redirects from URLs of the previous volkswagenbhubaneswaroffers.in build, so indexed pages, ads and
 * shared links land on the matching page of this site. Pages that kept their URL (the 22 /volkswagen-showroom/[city]
 * pages, /lp/[campaign], /offers, /finance, /service, /accessories, /used-cars, /news, /contact) need no entry.
 */
const LEGACY_REDIRECTS: { source: string; destination: string }[] = [
  { source: "/models", destination: "/cars" },
  { source: "/models/:slug", destination: "/cars/:slug" },
  { source: "/book-test-drive", destination: "/test-drive" },
  { source: "/dealership", destination: "/about" },
  { source: "/reviews", destination: "/about" },
  { source: "/car-loan-emi-calculator", destination: "/finance" },
  { source: "/home", destination: "/" },
  { source: "/offer", destination: "/offers" },
  { source: "/electric-vehicles", destination: "/cars" },
  { source: "/cars/category/:category(electric|hatchback|fleet)", destination: "/cars" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // CMS content: refreshed on every admin edit via updateTag, hourly otherwise.
    content: { stale: 300, revalidate: 3600, expire: 60 * 60 * 24 * 30 },
    // Offers must disappear soon after their validity ends.
    offers: { stale: 300, revalidate: 300, expire: 3600 },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85, 90],
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return LEGACY_REDIRECTS.map((r) => ({ ...r, permanent: true }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
