"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { captureAttribution, trackClicks, trackEvent } from "@/lib/tracking";

export function AttributionCapture() {
  const pathname = usePathname();
  useEffect(() => {
    captureAttribution();
    document.addEventListener("click", trackClicks, { capture: true });
    return () => document.removeEventListener("click", trackClicks, { capture: true });
  }, []);
  useEffect(() => {
    trackEvent("page_view_spa", { page_path: pathname });
    if (pathname === "/contact") trackEvent("contact_page_view", { page_path: pathname });
  }, [pathname]);
  return null;
}
