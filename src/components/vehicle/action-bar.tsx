"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { formatLakh } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Desktop bar fixed to the bottom of a car page: model, ex-showroom price and the two enquiries. It appears once the
 * page's own price buttons (#model-actions) scroll out of view and slides away when the enquiry forms (#enquire)
 * reach the screen, so it never repeats buttons already on screen or covers the forms and footer.
 * Phones have the site-wide bottom bar instead.
 */
export function VehicleActionBar({ name, price, priceLabel, ev }: { name: string; price: number | null; priceLabel: string; ev: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actions = document.getElementById("model-actions");
    const forms = document.getElementById("enquire");
    if (!forms) return;
    const update = () => {
      const pastActions = !actions || actions.getBoundingClientRect().bottom < 72; // 72px: the fixed header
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
        "fixed inset-x-0 bottom-0 z-40 hidden border-t border-line bg-white/95 shadow-[0_-12px_30px_-20px_rgb(10_15_26/0.35)] backdrop-blur-xl transition-transform duration-300 lg:block",
        !visible && "translate-y-full",
      )}
    >
      <div className="container-x flex h-[68px] items-center justify-between gap-6">
        <div className="flex min-w-0 items-baseline gap-4">
          <p className="font-display truncate text-lg font-extrabold">{name}</p>
          <p className="text-sm whitespace-nowrap text-muted">
            {price ? (
              <>
                {priceLabel} <strong className="font-display text-base text-ink">{formatLakh(price)}*</strong> ex-showroom
              </>
            ) : (
              "Price on request"
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-3">
          <a href="#test-drive" className={buttonClass("secondary", "md")}>Book a Test Drive</a>
          <a href="#price" className={buttonClass(ev ? "ev" : "primary", "md")}>{price ? "Get On-road Price" : "Request Price"}</a>
        </div>
      </div>
    </div>
  );
}
