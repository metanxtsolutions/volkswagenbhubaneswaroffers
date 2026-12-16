import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

/**
 * Search crawlers index the public site; the admin, APIs, ad landing pages (/lp/*, noindex) and confirmation pages
 * stay out. Google's AdsBot crawlers skip the "*" group and follow only rules that name them, so they get their own
 * group that allows everything: an ad whose landing page AdsBot cannot fetch is disapproved.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/lp/", "/thank-you"] },
      { userAgent: ["AdsBot-Google", "AdsBot-Google-Mobile"], allow: "/" },
    ],
    sitemap: siteUrl("/sitemap.xml"),
    host: siteUrl("/"),
  };
}
