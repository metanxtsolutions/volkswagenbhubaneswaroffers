import type { Location } from "@/db/schema";
import { getLocations } from "@/lib/data/public";
import type { ServiceContacts, WorkshopContacts } from "@/lib/service-pages";
import { HeaderBar } from "./header-bar";

export type NavModel = { slug: string; shortName: string; category: string };

type Props = {
  models: NavModel[];
  phone: string;
  logoUrl: string;
  service: ServiceContacts;
  workshops: WorkshopContacts[];
  /** Opening hours line for the utility bar. Read from the showroom's record when not given. */
  hours?: string;
};

const DAY_SHORT: [RegExp, string][] = [
  [/\bMonday\b/g, "Mon"],
  [/\bTuesday\b/g, "Tue"],
  [/\bWednesday\b/g, "Wed"],
  [/\bThursday\b/g, "Thu"],
  [/\bFriday\b/g, "Fri"],
  [/\bSaturday\b/g, "Sat"],
  [/\bSunday\b/g, "Sun"],
];

/** "Pahal showroom: Mon to Sat 10:00 AM to 7:00 PM, Sun 10:00 AM to 6:30 PM", from the first showroom's hours. */
export function showroomHoursLine(locations: Pick<Location, "type" | "locality" | "hours">[]) {
  const showroom = locations.find((l) => l.type !== "workshop");
  if (!showroom || showroom.hours.length === 0) return "";
  const slots = showroom.hours.map((h) => DAY_SHORT.reduce((s, [re, short]) => s.replace(re, short), `${h.days} ${h.hours}`));
  return `${showroom.locality ? `${showroom.locality} showroom` : "Showroom"}: ${slots.join(", ")}`;
}

/**
 * Site header: a thin dealer utility bar (hours, Locations, Contact, sales phone) that scrolls away, and a sticky
 * main bar with the Volkswagen navigation order and the persistent test drive action.
 */
export async function Header({ hours, ...props }: Props) {
  const line = hours ?? showroomHoursLine(await getLocations());
  return <HeaderBar {...props} hours={line} />;
}
