"use client";

import { CalendarCheck, MessageCircle, Phone, Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { telHref, whatsappHref } from "@/lib/format";
import { servicePageCtas, type ServiceContacts, type WorkshopContacts } from "@/lib/service-pages";

type Props = {
  phone: string;
  whatsapp: string;
  greeting: string;
  models: { slug: string; name: string }[];
  service: ServiceContacts;
  workshops: WorkshopContacts[];
};

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="currentColor">
      <path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8C29 8.7 23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.5 10.5 0 0 1-1.7-5.7C5.1 10 10 5.2 16 5.2S26.9 10 26.9 15.8 22 26.4 16 26.4Zm6-7.8c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5v-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.1 1.4 3.4c.2.2 2.3 3.5 5.6 4.9.8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z" />
    </svg>
  );
}

/**
 * Floating WhatsApp button (desktop) and sticky Call / WhatsApp / Test Drive bar (mobile). On a car page both carry
 * the model, so the WhatsApp message names it and the test drive form opens with it selected. On the service page and
 * the workshop pages they reach the service team instead: Call service / WhatsApp / Book service.
 * Clicks are tracked by the site-wide listener in AttributionCapture.
 */
export function FloatingCtas({ phone: salesPhone, whatsapp: salesWhatsapp, greeting, models, service, workshops }: Props) {
  const pathname = usePathname();
  const serviceCtas = servicePageCtas(pathname, service, workshops);
  const slug = /^\/cars\/([^/]+)$/.exec(pathname)?.[1];
  const model = slug ? models.find((m) => m.slug === slug) : undefined;
  const phone = serviceCtas ? serviceCtas.phone || salesPhone : salesPhone;
  const whatsapp = serviceCtas ? serviceCtas.whatsapp || salesWhatsapp : salesWhatsapp;
  const message = serviceCtas ? serviceCtas.whatsappMessage : model ? `${greeting} I'm interested in the ${model.name}.` : greeting;
  const waUrl = whatsapp ? whatsappHref(whatsapp, message) : null;
  const callHref = phone ? telHref(phone) : "/contact#callback";
  const callLabel = !phone ? "Callback" : serviceCtas ? "Call service" : "Call now";

  return (
    <>
      {waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-cta-location="floating_whatsapp"
          className="wa-float fixed right-6 bottom-6 z-40 hidden size-14 place-items-center rounded-full bg-whatsapp text-white shadow-[0_12px_30px_-8px_rgb(37_211_102/0.7)] transition-transform hover:scale-105 lg:grid"
          aria-label={serviceCtas ? "Chat with our service team on WhatsApp" : "Chat with us on WhatsApp"}
        >
          <WhatsAppGlyph className="size-7" />
        </a>
      )}

      <div data-cta-location="mobile_bar" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-3">
          <a
            href={callHref}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold tracking-wide text-ink uppercase"
          >
            <Phone className="size-5 text-tata" aria-hidden />
            {callLabel}
          </a>
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1 border-x border-line py-2.5 text-[11px] font-bold tracking-wide text-ink uppercase"
            >
              <WhatsAppGlyph className="size-5 text-whatsapp" />
              WhatsApp
            </a>
          ) : (
            <Link href="/contact" className="flex flex-col items-center gap-1 border-x border-line py-2.5 text-[11px] font-bold tracking-wide text-ink uppercase">
              <MessageCircle className="size-5 text-tata" aria-hidden />
              Enquire
            </Link>
          )}
          {serviceCtas ? (
            <a href={serviceCtas.bookHref} data-cta="book_service" className="flex flex-col items-center gap-1 bg-tata py-2.5 text-[11px] font-bold tracking-wide text-white uppercase">
              <Wrench className="size-5" aria-hidden />
              Book service
            </a>
          ) : (
            <Link href={model ? `/test-drive?model=${model.slug}` : "/test-drive"} className="flex flex-col items-center gap-1 bg-tata py-2.5 text-[11px] font-bold tracking-wide text-white uppercase">
              <CalendarCheck className="size-5" aria-hidden />
              Test drive
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
