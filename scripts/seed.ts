/**
 * Seeds reference content. Safe to run repeatedly: existing rows (matched by slug/key)
 * are left untouched so CMS edits are never overwritten. Pass --reset-vehicles to
 * overwrite vehicle rows with the latest seed data.
 */
import bcrypt from "bcryptjs";
import { and, eq, inArray, isNull, lt, sql as dsql } from "drizzle-orm";
import { createClient } from "./db-client";
import * as s from "../src/db/schema";
import { vehicles as vwVehicles } from "../src/db/seed/vehicles";
import { buildFaqs } from "../src/db/seed/faqs";
import { previousSeedCardImages, vehicleImages } from "../src/db/seed/vehicle-images";
import { seedBanners, seedLocations, seedOffers, seedPosts, seedSeoPages } from "../src/db/seed/content";
import { leadChannel } from "../src/lib/leads/channel";
import { DEFAULT_ABOUT, DEFAULT_HOMEPAGE, DEFAULT_SITE, DEFAULT_TRACKING } from "../src/lib/settings-types";

const resetVehicles = process.argv.includes("--reset-vehicles");

async function main() {
  const { sql, db } = createClient();

  const vehicles = vwVehicles.map((v) => ({
    ...v,
    ...(vehicleImages[v.slug] ?? {}),
    // Generic dealership FAQs with the model-specific ones from the vehicle seed merged in.
    faqs: buildFaqs(v),
    // Left empty unless set in the data: the car page builds its title and description from the current price.
    seoTitle: v.seoTitle ?? null,
    seoDescription: v.seoDescription ?? null,
  }));

  for (const v of vehicles) {
    if (resetVehicles) {
      await db
        .insert(s.vehicles)
        .values(v)
        .onConflictDoUpdate({ target: s.vehicles.slug, set: { ...v, updatedAt: new Date() } });
    } else {
      await db.insert(s.vehicles).values(v).onConflictDoNothing({ target: s.vehicles.slug });
      // Move rows still on an image set the seed shipped before to the current official images. Images set in the admin
      // are left alone.
      const img = vehicleImages[v.slug];
      if (img && img.cardImage && !previousSeedCardImages(v.slug).includes(img.cardImage)) {
        await db
          .update(s.vehicles)
          .set({ ...img, updatedAt: new Date() })
          .where(and(eq(s.vehicles.slug, v.slug), inArray(s.vehicles.cardImage, previousSeedCardImages(v.slug))));
      }
    }
  }
  // One-time: hide the Tiguan R-Line (no longer on volkswagen.co.in, Dec 2026). Only rows nobody has edited since, so a
  // later re-publish in the admin is kept.
  await db
    .update(s.vehicles)
    .set({ isPublished: false, updatedAt: new Date() })
    .where(and(eq(s.vehicles.slug, "volkswagen-tiguan-r-line"), eq(s.vehicles.isPublished, true), lt(s.vehicles.updatedAt, new Date("2026-12-19T00:00:00Z"))));
  // Copy saved in the database before the Tiguan R-Line was hidden: drop it from the model lists. Idempotent.
  const tiguanCopy: [string, string][] = [
    [", Tiguan R-Line and Golf GTI", " and Golf GTI"],
    [", Tiguan R-Line or Golf GTI", " or Golf GTI"],
    ["All five Volkswagen models", "All four Volkswagen models"],
    ["Five ways into a Volkswagen", "Four ways into a Volkswagen"],
    ["Tayron or Tiguan,", "Tayron or Golf GTI,"],
  ];
  for (const [from, to] of tiguanCopy) {
    await db.execute(dsql`update seo_pages set description = replace(description, ${from}, ${to}) where description like ${"%" + from + "%"}`);
    await db.execute(dsql`update settings set value = replace(value::text, ${from}, ${to})::jsonb where value::text like ${"%" + from + "%"}`);
  }
  console.log(`✓ Vehicles: ${vehicles.length}${resetVehicles ? " (reset)" : ""}`);

  // New centres are inserted; for existing ones, local details added after launch (area served, directions, hours,
  // map pin) fill only fields that are still empty, so anything entered in Admin, Locations is kept.
  let filled = 0;
  for (const l of seedLocations) {
    const fill = (col: string, empty: string) => dsql.raw(`case when locations.${col} ${empty} then excluded.${col} else locations.${col} end`);
    const res = await db
      .insert(s.locations)
      .values(l)
      .onConflictDoUpdate({
        target: s.locations.slug,
        set: {
          areasServed: fill("areas_served", "= '[]'::jsonb"),
          localInfo: fill("local_info", "= ''"),
          hours: fill("hours", "= '[]'::jsonb"),
          latitude: fill("latitude", "is null"),
          longitude: fill("longitude", "is null"),
        },
        setWhere: dsql`locations.areas_served = '[]'::jsonb or locations.local_info = '' or (locations.hours = '[]'::jsonb and excluded.hours <> '[]'::jsonb) or (locations.latitude is null and excluded.latitude is not null)`,
      })
      .returning({ inserted: dsql<boolean>`(xmax = 0)` });
    filled += res.filter((r) => !r.inserted).length;
  }
  console.log(`✓ Locations: ${seedLocations.length}${filled ? ` (local details filled on ${filled})` : ""}`);

  // Channel for leads saved before the channel column existed, from the attribution stored on each lead.
  const unclassified = await db
    .select({ id: s.leads.id, utmSource: s.leads.utmSource, utmMedium: s.leads.utmMedium, gclid: s.leads.gclid, fbclid: s.leads.fbclid, referrer: s.leads.referrer })
    .from(s.leads)
    .where(isNull(s.leads.channel));
  for (const r of unclassified) {
    const channel = leadChannel({ utm_source: r.utmSource, utm_medium: r.utmMedium, gclid: r.gclid, fbclid: r.fbclid, referrer: r.referrer });
    await db.update(s.leads).set({ channel }).where(eq(s.leads.id, r.id));
  }
  if (unclassified.length) console.log(`✓ Lead channels classified: ${unclassified.length}`);

  const bannersWithImages = seedBanners.map((b) => {
    const img = b.vehicleSlug ? vehicleImages[b.vehicleSlug] : undefined;
    return { ...b, image: b.image ?? img?.heroImage ?? null, mobileImage: b.mobileImage ?? img?.heroImageMobile ?? null };
  });
  const [{ count: bannerCount }] = await db.select({ count: dsql<number>`count(*)::int` }).from(s.banners);
  if (bannerCount === 0) await db.insert(s.banners).values(bannersWithImages);
  else {
    // Fill in official banner images on existing banners that still have none.
    for (const b of bannersWithImages) {
      if (!b.vehicleSlug || !b.image) continue;
      await db
        .update(s.banners)
        .set({ image: b.image, mobileImage: b.mobileImage })
        .where(dsql`${s.banners.vehicleSlug} = ${b.vehicleSlug} and ${s.banners.image} is null`);
    }
  }
  console.log(`✓ Banners: ${bannerCount === 0 ? seedBanners.length : "kept existing"}`);

  for (const o of seedOffers) await db.insert(s.offers).values(o).onConflictDoNothing({ target: s.offers.slug });
  for (const p of seedPosts) await db.insert(s.posts).values(p).onConflictDoNothing({ target: s.posts.slug });
  for (const p of seedSeoPages) await db.insert(s.seoPages).values(p).onConflictDoNothing({ target: s.seoPages.path });
  console.log(`✓ Offers (draft), posts, SEO pages`);

  const defaults: [string, unknown][] = [
    ["site", DEFAULT_SITE],
    ["tracking", DEFAULT_TRACKING],
    ["homepage", DEFAULT_HOMEPAGE],
    ["about", DEFAULT_ABOUT],
  ];
  for (const [key, value] of defaults) {
    await db.insert(s.settings).values({ key, value }).onConflictDoNothing({ target: s.settings.key });
  }
  console.log("✓ Settings");

  const [{ count: userCount }] = await db.select({ count: dsql<number>`count(*)::int` }).from(s.users);
  if (userCount === 0) {
    const email = process.env.SEED_ADMIN_EMAIL;
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!email || !password || password === "change-me") {
      console.warn("! No users exist. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create the first admin.");
    } else {
      await db.insert(s.users).values({
        email: email.toLowerCase(),
        name: process.env.SEED_ADMIN_NAME || "Administrator",
        passwordHash: await bcrypt.hash(password, 12),
        role: "admin",
      });
      console.log(`✓ Admin user created: ${email} (password from SEED_ADMIN_PASSWORD)`);
    }
  }

  // One-time admin password reset: set SEED_ADMIN_RESET to a new value (e.g. today's date) and deploy. The reset runs
  // once per value, so leaving the variable in place cannot reset the password again on later deploys.
  const resetToken = process.env.SEED_ADMIN_RESET;
  const resetEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const resetPassword = process.env.SEED_ADMIN_PASSWORD;
  if (resetToken && resetEmail && resetPassword) {
    const [done] = await db.select().from(s.settings).where(eq(s.settings.key, "adminReset")).limit(1);
    if ((done?.value as { token?: string } | undefined)?.token === resetToken) {
      console.log("✓ Admin password reset already used for this SEED_ADMIN_RESET value");
    } else {
      const updated = await db
        .update(s.users)
        .set({ passwordHash: await bcrypt.hash(resetPassword, 12), active: true, role: "admin" })
        .where(eq(s.users.email, resetEmail))
        .returning({ id: s.users.id });
      const value = { token: resetToken, at: new Date().toISOString() };
      await db.insert(s.settings).values({ key: "adminReset", value }).onConflictDoUpdate({ target: s.settings.key, set: { value, updatedAt: new Date() } });
      console.log(updated.length ? `✓ Admin password reset for ${resetEmail} (password from SEED_ADMIN_PASSWORD)` : `! SEED_ADMIN_RESET: no user ${resetEmail}`);
    }
  }

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
