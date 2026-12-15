import type { Vehicle } from "@/db/schema";
import { formatLakh } from "@/lib/format";

export const COMPARE_FIELDS = [
  "Price (ex-showroom)",
  "Body type",
  "Fuel",
  "Transmission",
  "Powertrains",
  "Battery",
  "Certified range",
  "Safety rating",
  "Airbags",
  "Driver assistance",
  "Seating",
  "Boot space",
];

export function buildCompareValues(v: Vehicle): Record<string, string> {
  const boot = v.specs.find((s) => /boot/i.test(s.label))?.value ?? "";
  return {
    "Price (ex-showroom)": v.startingPrice && v.priceSourceUrl ? `${v.priceLabel} ${formatLakh(v.startingPrice)}*` : "On request",
    "Body type": v.bodyType,
    Fuel: v.fuelTypes.join(", "),
    Transmission: v.transmissions.join(", "),
    Powertrains: v.powertrains.map((p) => [p.name, p.power].filter(Boolean).join(" · ")).join(" / "),
    Battery: v.ev?.battery ?? "",
    "Certified range": v.ev?.range ?? "",
    "Safety rating": v.safety.rating ?? "",
    Airbags: v.safety.airbags ?? "",
    "Driver assistance": v.safety.adas ?? "",
    Seating: v.seating,
    "Boot space": boot,
  };
}

