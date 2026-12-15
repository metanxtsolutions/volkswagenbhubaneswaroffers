/**
 * The service page and the workshop pages offer service rather than test drives: the floating bar and the header
 * call the service team, open a service chat on WhatsApp and jump to the page's own booking form.
 */

export type ServiceContacts = { phone: string; whatsapp: string };
export type WorkshopContacts = { slug: string; name: string; phone: string; whatsapp: string };

export type ServicePageCtas = {
  /** In-page anchor of the booking form. */
  bookHref: string;
  phone: string;
  whatsapp: string;
  whatsappMessage: string;
};

export function servicePageCtas(pathname: string, service: ServiceContacts, workshops: WorkshopContacts[]): ServicePageCtas | null {
  if (pathname === "/service") {
    return {
      bookHref: "#book",
      phone: service.phone,
      whatsapp: service.whatsapp,
      whatsappMessage: "Hello OSL Future, I'd like to book a service for my TATA car.",
    };
  }
  const slug = /^\/locations\/([^/]+)$/.exec(pathname)?.[1];
  const workshop = slug ? workshops.find((w) => w.slug === slug) : undefined;
  if (!workshop) return null;
  return {
    bookHref: "#enquire",
    phone: workshop.phone || service.phone,
    whatsapp: workshop.whatsapp || service.whatsapp,
    whatsappMessage: `Hello OSL Future, I'd like to book a service at ${workshop.name}.`,
  };
}
