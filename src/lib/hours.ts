import type { OpeningHours } from "@/db/schema";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type Day = (typeof DAYS)[number];

function day(word: string): number {
  const w = word.trim().toLowerCase().slice(0, 3);
  return DAYS.findIndex((d) => d.toLowerCase().startsWith(w));
}

/** "Monday to Saturday", "Mon-Sat", "Mon, Wed, Fri", "Sunday", "Daily" → the days, or null if unreadable. */
export function parseDays(text: string): Day[] | null {
  const t = text.trim().toLowerCase();
  if (/^(daily|every ?day|all days|all week|7 days)$/.test(t)) return [...DAYS];
  const out = new Set<Day>();
  for (const part of t.split(/\s*(?:,|&|\band\b)\s*/)) {
    if (!part) continue;
    const range = /^([a-z]+)\.?\s*(?:to|-|\u2013|\u2014|through)\s*([a-z]+)\.?$/.exec(part);
    if (range) {
      const a = day(range[1]);
      const b = day(range[2]);
      if (a < 0 || b < 0) return null;
      for (let i = a; ; i = (i + 1) % 7) {
        out.add(DAYS[i]);
        if (i === b) break;
      }
      continue;
    }
    const single = day(part.replace(/\.$/, ""));
    if (single < 0 || part.replace(/\.$/, "").length < 3) return null;
    out.add(DAYS[single]);
  }
  return out.size ? DAYS.filter((d) => out.has(d)) : null;
}

/** "9:30 AM", "18:30", "6 pm" → "09:30" / "18:30" / "18:00". */
function time24(text: string): string | null {
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/i.exec(text.trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  const ampm = m[3]?.toLowerCase().replace(/\./g, "");
  if (ampm === "pm" && h < 12) h += 12;
  if (ampm === "am" && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** "9:30 AM to 6:30 PM" (hyphen, en and em dashes also read) → opens/closes, or null for "Closed" or text that can't be read. */
export function parseHours(text: string): { opens: string; closes: string } | null {
  const [a, b] = text.split(/\s*(?:\u2013|\u2014|-|\bto\b)\s*/i);
  if (!a || !b) return null;
  const opens = time24(a);
  const closes = time24(b);
  return opens && closes ? { opens, closes } : null;
}

/** schema.org openingHoursSpecification for the hours entered in the admin. Rows that can't be read are left out. */
export function openingHoursSpecification(hours: OpeningHours[]) {
  return hours.flatMap((h) => {
    const days = parseDays(h.days);
    const time = parseHours(h.hours);
    if (!days || !time) return [];
    return [{ "@type": "OpeningHoursSpecification", dayOfWeek: days.map((d) => `https://schema.org/${d}`), ...time }];
  });
}
