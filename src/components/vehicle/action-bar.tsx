"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { formatLakh } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Desktop bar fixed to the bottom of a car page: model, ex-showroom price and the two enquiries. It appears once the
 * page's own price buttons (#model-actions) scroll out of view and slides away when the enquiry forms (#enquire)
 * reach the screen, so it never repeats buttons already on screen or covers the forms and footer.
 * Phones have the site-wide bottom bar instead. Flat: a hairline on top, no shadow.
 */
export function VehicleActionBar({
  name,
  price,
  priceLabel,
}: {
  name: string;
  price: number | null;
  priceLabel: string;
  /** Accepted for older callers; no longer changes anything. */
  ev?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actions = document.getElementById("model-actions");
    const forms = document.getElementById("enquire");
    if (!forms) return;
    const update = () => {
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 72;
      const pastActions = !actions || actions.getBoundingClientRect().bottom < header;
      setVisible(pastActions && forms.getBoundingClientRect().top > window.innerHeight);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Lets the floating WhatsApp button sit above the bar while it is showing.
  useEffect(() => {
    const root = document.documentElement;
    if (visible) root.dataset.actionBar = "";
    else delete root.dataset.actionBar;
    return () => {
      delete root.dataset.actionBar;
    };
  }, [visible]);

  return (
    <div
      data-cta-location="vehicle_action_bar"
      inert={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 hidden border-t border-hairline bg-white transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block",
        !visible && "translate-y-full",
      )}
    >
      <div className="shell flex h-[72px] items-center justify-between gap-6">
        <div className="flex min-w-0 items-baseline gap-5">
          <p className="font-display truncate text-xl font-light tracking-tight text-vw-blue">{name}</p>
          <p className="text-sm whitespace-nowrap text-ink-soft">
            {price ? (
              <>
                {priceLabel} <span className="font-display text-base text-vw-blue">{formatLakh(price)}*</span> ex-showroom
              </>
            ) : (
              "Request current price"
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-3">
          <a href="#test-drive" className={buttonClass("secondary", "md")}>
            Book a test drive
          </a>
          <a href="#price" className={buttonClass("primary", "md")}>
            {price ? "Get on-road price" : "Request price"}
          </a>
        </div>
      </div>
    </div>
  );
}
