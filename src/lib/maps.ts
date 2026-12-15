import type { Location } from "@/db/schema";

export function fullAddress(l: Pick<Location, "addressLine" | "locality" | "city" | "state" | "pincode">) {
  return [l.addressLine, l.locality, l.city, [l.state, l.pincode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/** The districts the network covers, in display order: "Kolkata, North 24 Parganas and Hooghly". */
export function networkAreas(locations: Pick<Location, "city">[]) {
  const areas = [...new Set(locations.map((l) => l.city).filter(Boolean))];
  return areas.length > 1 ? `${areas.slice(0, -1).join(", ")} and ${areas.at(-1)}` : (areas[0] ?? "");
}

/** "5 showrooms & 4 workshops" (a combined showroom-and-workshop counts in both). */
export function networkCounts(locations: Pick<Location, "type">[]) {
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const showrooms = locations.filter((l) => l.type !== "workshop").length;
  const workshops = locations.filter((l) => l.type !== "showroom").length;
  return [showrooms && n(showrooms, "showroom"), workshops && n(workshops, "workshop")].filter(Boolean).join(" & ");
}

function query(l: Location) {
  return `${l.name.replace(/^TATA /, "TATA Motors ")}, ${fullAddress(l)}`;
}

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
  workshop: "Workshop",
  showroom_workshop: "Showroom & workshop",
};
