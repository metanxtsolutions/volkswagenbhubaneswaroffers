"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { vehicles, type EvInfo, type NewVehicle } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { bool, compact, date, fail, int, json, lines, multi, ok, optStr, str, type ActionState } from "@/lib/admin/form";
import { checkImages } from "@/lib/admin/images";
import { slugify } from "@/lib/utils";

const rows = <T extends z.ZodRawShape>(shape: T) => z.array(z.object(shape));
const s = z.string().default("");

const CATEGORIES = ["suv", "sedan", "performance"] as const;
const SILHOUETTES = ["hatchback", "sedan", "compact-suv", "suv", "coupe-suv", "boxy-suv"] as const;

function parseVehicle(fd: FormData): { data?: Omit<NewVehicle, "id">; error?: string } {
  const name = str(fd, "name");
  if (!name) return { error: "Name is required" };
  const slug = slugify(str(fd, "slug") || name);
  const category = str(fd, "category") as (typeof CATEGORIES)[number];
  if (!CATEGORIES.includes(category)) return { error: "Choose a category" };
  const silhouette = (SILHOUETTES as readonly string[]).includes(str(fd, "silhouette")) ? (str(fd, "silhouette") as (typeof SILHOUETTES)[number]) : "suv";

  const startingPrice = int(fd, "startingPrice");
  const priceSourceUrl = optStr(fd, "priceSourceUrl");
  if (startingPrice && !priceSourceUrl) return { error: "A starting price needs its official source URL (e.g. the model page on volkswagen.co.in) so it can be shown." };

  const isElectric = bool(fd, "isElectric");
  const ev: EvInfo | null = isElectric
    ? {
        battery: str(fd, "ev.battery") || undefined,
        range: str(fd, "ev.range") || undefined,
        realWorldRange: str(fd, "ev.realWorldRange") || undefined,
        warranty: str(fd, "ev.warranty") || undefined,
        v2l: str(fd, "ev.v2l") || undefined,
        v2v: str(fd, "ev.v2v") || undefined,
        charging: compact(json(fd, "ev.charging", rows({ method: s, time: s }), [])),
      }
    : null;

  const exteriorGallery = compact(json(fd, "exteriorGallery", rows({ src: s, alt: s }), [])).filter((g) => g.src);
  const interiorGallery = compact(json(fd, "interiorGallery", rows({ src: s, alt: s }), [])).filter((g) => g.src);
  const heroImage = optStr(fd, "heroImage");
  const heroImageMobile = optStr(fd, "heroImageMobile");
  const cardImage = optStr(fd, "cardImage");
  const imgErr = checkImages([heroImage, heroImageMobile, cardImage, ...exteriorGallery.map((g) => g.src), ...interiorGallery.map((g) => g.src)]);
  if (imgErr) return { error: imgErr };

  return {
    data: {
      slug,
      name,
      shortName: str(fd, "shortName") || name.replace(/^Volkswagen\s+/i, ""),
      tagline: str(fd, "tagline"),
      shortDescription: str(fd, "shortDescription"),
      overview: str(fd, "overview"),
      category,
      bodyType: str(fd, "bodyType") || "SUV",
      silhouette,
      accentColor: /^#[0-9a-f]{6}$/i.test(str(fd, "accentColor")) ? str(fd, "accentColor").toUpperCase() : "#1E50A2",
      fuelTypes: multi(fd, "fuelTypes"),
      transmissions: multi(fd, "transmissions"),
      seating: str(fd, "seating"),
      isElectric,
      startingPrice,
      priceLabel: str(fd, "priceLabel") || "Starting from",
      priceNote: str(fd, "priceNote"),
      priceSourceUrl,
      priceVerifiedAt: date(fd, "priceVerifiedAt"),
      highlights: lines(fd, "highlights"),
      keyFeatures: lines(fd, "keyFeatures"),
      technology: lines(fd, "technology"),
      powertrains: compact(json(fd, "powertrains", rows({ name: s, fuel: s, power: s, torque: s, transmission: s }), [])).map((p) => ({
        name: p.name,
        fuel: p.fuel,
        ...(p.power ? { power: p.power } : {}),
        ...(p.torque ? { torque: p.torque } : {}),
        ...(p.transmission ? { transmission: p.transmission } : {}),
      })),
      safety: {
        rating: str(fd, "safety.rating") || undefined,
        airbags: str(fd, "safety.airbags") || undefined,
        adas: str(fd, "safety.adas") || undefined,
        features: lines(fd, "safety.features"),
      },
      specs: compact(json(fd, "specs", rows({ group: s, label: s, value: s }), [])),
      variants: compact(json(fd, "variants", rows({ name: s, highlights: s }), [])).map((x) => ({ name: x.name, ...(x.highlights ? { highlights: x.highlights } : {}) })),
      colours: compact(json(fd, "colours", rows({ name: s, hex: s }), [])).map((x) => ({ name: x.name, ...(x.hex ? { hex: x.hex.toUpperCase() } : {}) })),
      faqs: compact(json(fd, "faqs", rows({ q: s, a: s }), [])),
      ev,
      heroImage,
      heroImageMobile,
      cardImage,
      exteriorGallery,
      interiorGallery,
      sourceUrl: optStr(fd, "sourceUrl"),
      isPublished: bool(fd, "isPublished"),
      isFeatured: bool(fd, "isFeatured"),
      isNewLaunch: bool(fd, "isNewLaunch"),
      sortOrder: int(fd, "sortOrder", 100) ?? 100,
      seoTitle: optStr(fd, "seoTitle"),
      seoDescription: optStr(fd, "seoDescription"),
      updatedAt: new Date(),
    },
  };
}

export async function saveVehicle(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(fd, "id");
  const { data, error } = parseVehicle(fd);
  if (!data) return fail(error ?? "Invalid data");
  try {
    if (id) {
      await db.update(vehicles).set(data).where(eq(vehicles.id, id));
    } else {
      const [row] = await db.insert(vehicles).values(data).returning({ id: vehicles.id });
      updateTag("vehicles");
      redirect(`/admin/vehicles/${row.id}?created=1`);
    }
  } catch (e) {
    if (e instanceof Error && /unique/i.test(e.message)) return fail(`The URL slug "${data.slug}" is already used by another vehicle.`);
    throw e;
  }
  updateTag("vehicles");
  return ok("Vehicle saved and published changes are live.");
}

export async function deleteVehicle(fd: FormData) {
  await requireAdmin("admin");
  const id = int(fd, "id");
  if (id) await db.delete(vehicles).where(eq(vehicles.id, id));
  updateTag("vehicles");
  redirect("/admin/vehicles");
}
