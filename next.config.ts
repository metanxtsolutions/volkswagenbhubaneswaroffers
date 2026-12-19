import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/**
 * Permanent (308) redirects from URLs of the previous volkswagenbhubaneswaroffers.in build, so indexed pages, ads and
 * shared links land on the matching page of this site. Pages that kept their URL need no entry: the 22
 * /volkswagen-showroom/[city] pages and their index, /on-road-price-bhubaneswar (rebuilt as a page, it ranks for its
 * own query), /lp/[campaign], /offers, /finance, /service, /accessories, /used-cars, /news and /news/[slug] (same
 * slugs), /contact, /privacy-policy and /terms. Model slugs are unchanged, so /models/:slug maps one to one.
 * scripts/check-urls.ts requests every source below and checks the 308 and its destination.
 */
/**
 * Temporary (307) redirects for models taken off the site, so the URLs can come back. If Volkswagen India lists the model
 * again, delete its entry here and publish the model in the admin.
 */
export const HIDDEN_MODEL_REDIRECTS: { source: string; destination: string }[] = [
  // Tiguan R-Line: no longer listed on volkswagen.co.in (Dec 2026).
  { source: "/cars/volkswagen-tiguan-r-line", destination: "/cars" },
  { source: "/lp/tiguan", destination: "/lp/test-drive" },
];

export const LEGACY_REDIRECTS: { source: string; destination: string }[] = [
  { source: "/models", destination: "/cars" },
  { source: "/models/:slug", destination: "/cars/:slug" },
  { source: "/book-test-drive", destination: "/test-drive" },
  { source: "/dealership", destination: "/about" },
  { source: "/reviews", destination: "/about#reviews" },
  { source: "/car-loan-emi-calculator", destination: "/finance" },
  { source: "/home", destination: "/" },
  { source: "/offer", destination: "/offers" },
  // URLs of the dealer platform this site is built on (category pages it does not use), in case any were crawled.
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
    return [...LEGACY_REDIRECTS.map((r) => ({ ...r, permanent: true })), ...HIDDEN_MODEL_REDIRECTS.map((r) => ({ ...r, permanent: false }))];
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
