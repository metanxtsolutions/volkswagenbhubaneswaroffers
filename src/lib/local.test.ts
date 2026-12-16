import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Location } from "@/db/schema";
import { seedLocations } from "@/db/seed/content";
import { areaName, cityFaqs, cityIntro, locationFaqs, nearbyCities, networkFor, wordCount } from "./local";
import { cities, cityBySlug } from "./odisha-cities";

const locations = seedLocations.map(
  (l, i) =>
    ({
      id: i + 1,
      description: "",
      addressLine: "",
      locality: "",
      city: "Bhubaneswar",
      state: "Odisha",
      pincode: "",
      phone: "",
      whatsapp: "",
      email: "",
      hours: [],
      facilities: [],
      latitude: null,
      longitude: null,
      mapsUrl: null,
      reviewUrl: null,
      areasServed: [],
      localInfo: "",
      image: null,
      isVerified: false,
      isPublished: true,
      sortOrder: 100,
      seoTitle: null,
      seoDescription: null,
      updatedAt: new Date(),
      ...l,
    }) as Location,
);
const net = networkFor(locations, { salesPhone: "+91 89814 46268", servicePhone: "+91 91471 06210" });
const BANNED = /tata|osl|kolkata|bengal|\u2014/i;

describe("town pages", () => {
  it("has 22 towns with unique slugs", () => {
    assert.equal(cities.length, 22);
    assert.equal(new Set(cities.map((c) => c.slug)).size, 22);
  });

  it("opens every town page with a 40 to 60 word answer", () => {
    for (const c of cities) {
      const n = wordCount(cityIntro(c, net));
      assert.ok(n >= 40 && n <= 60, `${c.slug}: ${n} words`);
    }
  });

  it("never implies a showroom in a town outside Bhubaneswar", () => {
    for (const c of cities.filter((x) => x.distanceKm > 0)) {
      const text = [cityIntro(c, net), ...cityFaqs(c, net).flatMap((f) => [f.q, f.a])].join(" ");
      assert.doesNotMatch(text, new RegExp(`our (showroom|branch|service centre|outlet) in ${c.name}`, "i"), c.slug);
      const showroomFaq = cityFaqs(c, net)[0];
      assert.match(showroomFaq.a, new RegExp(`does not have a showroom in ${c.name}`));
      assert.match(cityIntro(c, net), /from our sales showroom at Pahal, Bhubaneswar/);
    }
  });

  it("keeps brand names of other makers and em dashes out of the copy", () => {
    for (const c of cities) {
      const text = [JSON.stringify(c), cityIntro(c, net), ...cityFaqs(c, net).flatMap((f) => [f.q, f.a])].join(" ");
      assert.doesNotMatch(text, BANNED, c.slug);
    }
  });

  it("links to the nearest towns, not the town itself", () => {
    const cuttack = cityBySlug("cuttack")!;
    const near = nearbyCities(cuttack, cities, 3).map((c) => c.slug);
    assert.equal(near.length, 3);
    assert.ok(!near.includes("cuttack"));
    assert.ok(near.includes("bhubaneswar"));
    assert.deepEqual(nearbyCities(cityBySlug("rourkela")!, cities, 1).map((c) => c.slug), ["sambalpur"]);
  });
});

describe("centre FAQs", () => {
  it("answers from the centre's own details", () => {
    const [showroom, workshop] = locations;
    assert.equal(areaName(showroom), "Pahal");
    const sales = locationFaqs(showroom, "+91 89814 46268");
    assert.match(sales[0].a, /Plot No\. 4/);
    const service = locationFaqs(workshop, "+91 91471 06210");
    assert.ok(service.some((f) => f.q.includes("What services") && f.a.startsWith("Periodic maintenance, General repairs and Genuine Volkswagen parts")));
    for (const f of [...sales, ...service]) assert.doesNotMatch(`${f.q} ${f.a}`, BANNED);
  });
});

describe("address and price text", () => {
  it("does not repeat a locality already in the address line", async () => {
    const { fullAddress } = await import("./maps");
    assert.equal(
      fullAddress({ addressLine: "National Highway 16, Bhanpur, Gopalpur", locality: "Bhanpur", city: "Bhubaneswar", state: "Odisha", pincode: "753011" }),
      "National Highway 16, Bhanpur, Gopalpur, Bhubaneswar, Odisha 753011",
    );
  });

  it("prints exact rupees, never a rounded Lakh figure", async () => {
    const { rupees } = await import("./maps");
    assert.equal(rupees(1099900), "Rs 10,99,900");
  });
});
