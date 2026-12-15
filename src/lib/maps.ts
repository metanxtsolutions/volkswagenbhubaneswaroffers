import type { Location } from "@/db/schema";

export function fullAddress(l: Pick<Location, "addressLine" | "locality" | "city" | "state" | "pincode">) {
  return [l.addressLine, l.locality, l.city, [l.state, l.pincode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/** The cities the network covers, in display order: "Bhubaneswar", or "Bhubaneswar and Cuttack". */
export function networkAreas(locations: Pick<Location, "city">[]) {
  const areas = [...new Set(locations.map((l) => l.city).filter(Boolean))];
  return areas.length > 1 ? `${areas.slice(0, -1).join(", ")} and ${areas.at(-1)}` : (areas[0] ?? "");
}

type CountWords = {
  /** What a sales centre is called. Default "showroom". */
  showroom?: string;
  /** What a service centre is called. Default "workshop"; Volkswagen copy uses "service centre". */
  workshop?: string;
  /** Joins the two counts. Default " & ". */
  joiner?: string;
};

/**
 * "1 showroom & 1 workshop" (a combined showroom-and-workshop counts in both). Pass words to match the page's
 * vocabulary: networkCounts(l, { workshop: "service centre", joiner: " and " }) gives "1 showroom and 1 service centre".
 */
export function networkCounts(locations: Pick<Location, "type">[], words: CountWords = {}) {
  const { showroom = "showroom", workshop = "workshop", joiner = " & " } = words;
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const showrooms = locations.filter((l) => l.type !== "workshop").length;
  const workshops = locations.filter((l) => l.type !== "showroom").length;
  return [showrooms && n(showrooms, showroom), workshops && n(workshops, workshop)].filter(Boolean).join(joiner);
}

function query(l: Pick<Location, "name" | "addressLine" | "locality" | "city" | "state" | "pincode">) {
  return `${l.name}, ${fullAddress(l)}`;
}

/** Google Maps directions: the admin's map link first, then the pin, then a search for the name and address. */
export function directionsUrl(l: Location) {
  if (l.mapsUrl) return l.mapsUrl;
  if (l.latitude && l.longitude) return `https://www.google.com/maps/dir/?api=1&destination=${l.latitude},${l.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query(l))}`;
}

export function embedUrl(l: Location) {
  const q = l.latitude && l.longitude ? `${l.latitude},${l.longitude}` : query(l);
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
}

export const LOCATION_TYPE_LABELS: Record<Location["type"], string> = {
  showroom: "Showroom",
  workshop: "Service centre",
  showroom_workshop: "Showroom & service centre",
};
