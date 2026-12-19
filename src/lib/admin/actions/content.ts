"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { banners, locations, offers, posts, testimonials } from "@/db/schema";
import { bool, compact, date, fail, int, json, lines, multi, ok, optStr, str, type ActionState } from "@/lib/admin/form";
import { checkImages } from "@/lib/admin/images";
import { requireAdmin } from "@/lib/auth/dal";
import { slugify } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

function uniqueError(e: unknown, slug: string): ActionState | null {
  return e instanceof Error && /unique/i.test(e.message) ? fail(`The URL slug "${slug}" is already in use.`) : null;
}

/* ------------------------------- Offers -------------------------------- */

const OFFER_TYPES = ["dealership", "exchange", "finance", "corporate", "festival", "limited"] as const;

export async function saveOffer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(fd, "id");
  const title = str(fd, "title");
  const validFrom = date(fd, "validFrom");
  const validTo = date(fd, "validTo");
  if (!title) return fail("Title is required");
  if (!validFrom || !validTo) return fail("Validity dates are required");
  if (validTo < validFrom) return fail("'Valid to' must be on or after 'Valid from'");
  const offerType = OFFER_TYPES.find((t) => t === str(fd, "offerType")) ?? "dealership";
  const bannerImage = optStr(fd, "bannerImage");
  const imgErr = checkImages([bannerImage]);
  if (imgErr) return fail(imgErr);
  const isPublished = bool(fd, "isPublished");
  const isVerified = bool(fd, "isVerified");
  if (isPublished && !isVerified) return fail("Confirm the offer has been verified before publishing it.");
  if (isPublished && !str(fd, "terms")) return fail("Published offers need terms and conditions.");

  const slug = slugify(str(fd, "slug") || title);
  const data = {
    slug,
    title,
    subtitle: str(fd, "subtitle"),
    description: str(fd, "description"),
    offerType,
    vehicleSlugs: multi(fd, "vehicleSlugs"),
    bannerImage,
    validFrom,
    validTo,
    terms: str(fd, "terms"),
    ctaLabel: str(fd, "ctaLabel") || "Enquire Now",
    isPublished,
    isVerified,
    sortOrder: int(fd, "sortOrder", 100) ?? 100,
    seoTitle: optStr(fd, "seoTitle"),
    seoDescription: optStr(fd, "seoDescription"),
    updatedAt: new Date(),
  };
  try {
    if (id) await db.update(offers).set(data).where(eq(offers.id, id));
    else {
      const [row] = await db.insert(offers).values(data).returning({ id: offers.id });
      updateTag("offers");
      redirect(`/admin/offers/${row.id}?created=1`);
    }
  } catch (e) {
    const u = uniqueError(e, slug);
    if (u) return u;
    throw e;
  }
  updateTag("offers");
  return ok(isPublished ? "Offer saved. It is live while the dates are valid." : "Offer saved as a draft.");
}

export async function deleteOffer(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (id) await db.delete(offers).where(eq(offers.id, id));
  updateTag("offers");
  redirect("/admin/offers");
}

/* ------------------------------- Banners ------------------------------- */

export async function saveBanner(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(fd, "id");
  const title = str(fd, "title");
  if (!title) return fail("Title is required");
  const image = optStr(fd, "image");
  const mobileImage = optStr(fd, "mobileImage");
  const imgErr = checkImages([image, mobileImage]);
  if (imgErr) return fail(imgErr);
  const data = {
    eyebrow: str(fd, "eyebrow"),
    title,
    subtitle: str(fd, "subtitle"),
    image,
    mobileImage,
    vehicleSlug: optStr(fd, "vehicleSlug"),
    ctaLabel: str(fd, "ctaLabel") || "Explore",
    ctaHref: str(fd, "ctaHref") || "/cars",
    secondaryCtaLabel: optStr(fd, "secondaryCtaLabel"),
    secondaryCtaHref: optStr(fd, "secondaryCtaHref"),
    theme: str(fd, "theme") === "artwork" ? ("artwork" as const) : ("dark" as const),
    isActive: bool(fd, "isActive"),
    startsAt: date(fd, "startsAt"),
    endsAt: date(fd, "endsAt"),
    sortOrder: int(fd, "sortOrder", 100) ?? 100,
  };
  if (id) await db.update(banners).set(data).where(eq(banners.id, id));
  else {
    const [row] = await db.insert(banners).values(data).returning({ id: banners.id });
    updateTag("banners");
    redirect(`/admin/banners/${row.id}?created=1`);
  }
  updateTag("banners");
  return ok("Banner saved.");
}

export async function deleteBanner(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (id) await db.delete(banners).where(eq(banners.id, id));
  updateTag("banners");
  redirect("/admin/banners");
}

/* ------------------------------ Locations ------------------------------ */

const LOC_TYPES = ["showroom", "workshop", "showroom_workshop"] as const;

export async function saveLocation(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(fd, "id");
  const name = str(fd, "name");
  if (!name) return fail("Name is required");
  const image = optStr(fd, "image");
  const imgErr = checkImages([image]);
  if (imgErr) return fail(imgErr);
  const lat = str(fd, "latitude");
  const lng = str(fd, "longitude");
  const reviewUrl = optStr(fd, "reviewUrl");
  if (reviewUrl && !/^https:\/\//.test(reviewUrl)) return fail("The Google review link should start with https://");
  if ((lat && !/^-?\d+(\.\d+)?$/.test(lat)) || (lng && !/^-?\d+(\.\d+)?$/.test(lng))) return fail("Latitude and longitude must be decimal numbers");
  const slug = slugify(str(fd, "slug") || name);
  const data = {
    slug,
    name,
    type: LOC_TYPES.find((t) => t === str(fd, "type")) ?? "showroom",
    description: str(fd, "description"),
    addressLine: str(fd, "addressLine"),
    locality: str(fd, "locality"),
    city: str(fd, "city") || BRAND.city,
    state: str(fd, "state") || "Odisha",
    pincode: str(fd, "pincode"),
    phone: str(fd, "phone"),
    whatsapp: str(fd, "whatsapp"),
    email: str(fd, "email"),
    hours: compact(json(fd, "hours", z.array(z.object({ days: z.string().default(""), hours: z.string().default("") })), [])),
    facilities: lines(fd, "facilities"),
    latitude: lat || null,
    longitude: lng || null,
    mapsUrl: optStr(fd, "mapsUrl"),
    reviewUrl,
    areasServed: lines(fd, "areasServed"),
    localInfo: str(fd, "localInfo"),
    image,
    isVerified: bool(fd, "isVerified"),
    isPublished: bool(fd, "isPublished"),
    sortOrder: int(fd, "sortOrder", 100) ?? 100,
    seoTitle: optStr(fd, "seoTitle"),
    seoDescription: optStr(fd, "seoDescription"),
    updatedAt: new Date(),
  };
  try {
    if (id) await db.update(locations).set(data).where(eq(locations.id, id));
    else {
      const [row] = await db.insert(locations).values(data).returning({ id: locations.id });
      updateTag("locations");
      redirect(`/admin/locations/${row.id}?created=1`);
    }
  } catch (e) {
    const u = uniqueError(e, slug);
    if (u) return u;
    throw e;
  }
  updateTag("locations");
  return ok("Location saved.");
}

export async function deleteLocation(fd: FormData) {
  await requireAdmin("admin");
  const id = int(fd, "id");
  if (id) await db.delete(locations).where(eq(locations.id, id));
  updateTag("locations");
  redirect("/admin/locations");
}

/* -------------------------------- Posts -------------------------------- */

export async function savePost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(fd, "id");
  const title = str(fd, "title");
  if (!title) return fail("Title is required");
  const coverImage = optStr(fd, "coverImage");
  const imgErr = checkImages([coverImage]);
  if (imgErr) return fail(imgErr);
  const isPublished = bool(fd, "isPublished");
  const publishedAt = date(fd, "publishedAt");
  if (isPublished && !publishedAt) return fail("Set a publish date to publish this post.");
  const slug = slugify(str(fd, "slug") || title);
  const data = {
    slug,
    title,
    excerpt: str(fd, "excerpt"),
    content: str(fd, "content"),
    coverImage,
    category: str(fd, "category") || "News",
    author: str(fd, "author") || BRAND.name,
    sourceUrl: optStr(fd, "sourceUrl"),
    isPublished,
    publishedAt,
    seoTitle: optStr(fd, "seoTitle"),
    seoDescription: optStr(fd, "seoDescription"),
    updatedAt: new Date(),
  };
  try {
    if (id) await db.update(posts).set(data).where(eq(posts.id, id));
    else {
      const [row] = await db.insert(posts).values(data).returning({ id: posts.id });
      updateTag("posts");
      redirect(`/admin/posts/${row.id}?created=1`);
    }
  } catch (e) {
    const u = uniqueError(e, slug);
    if (u) return u;
    throw e;
  }
  updateTag("posts");
  return ok("Post saved.");
}

export async function deletePost(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (id) await db.delete(posts).where(eq(posts.id, id));
  updateTag("posts");
  redirect("/admin/posts");
}

/* ----------------------------- Testimonials ---------------------------- */

export async function saveTestimonial(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = int(fd, "id");
  const customerName = str(fd, "customerName");
  const quote = str(fd, "quote");
  if (!customerName || !quote) return fail("Customer name and quote are required");
  const hasConsent = bool(fd, "hasConsent");
  const isPublished = bool(fd, "isPublished");
  if (isPublished && !hasConsent) return fail("Record the customer's consent before publishing their testimonial.");
  const rating = int(fd, "rating");
  const data = {
    customerName,
    locality: str(fd, "locality"),
    vehicle: str(fd, "vehicle"),
    quote,
    rating: rating && rating >= 1 && rating <= 5 ? rating : null,
    hasConsent,
    isPublished,
    sortOrder: int(fd, "sortOrder", 100) ?? 100,
  };
  if (id) await db.update(testimonials).set(data).where(eq(testimonials.id, id));
  else {
    const [row] = await db.insert(testimonials).values(data).returning({ id: testimonials.id });
    updateTag("testimonials");
    redirect(`/admin/testimonials/${row.id}?created=1`);
  }
  updateTag("testimonials");
  return ok("Testimonial saved.");
}

export async function deleteTestimonial(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (id) await db.delete(testimonials).where(eq(testimonials.id, id));
  updateTag("testimonials");
  redirect("/admin/testimonials");
}
