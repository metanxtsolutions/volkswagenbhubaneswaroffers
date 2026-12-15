import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { landingPath, summariseLeads, type GrowthRow } from "./growth";

const row = (over: Partial<GrowthRow>): GrowthRow => ({
  channel: "direct",
  enquiryType: "test_drive",
  status: "new",
  landingPage: "/",
  locationName: null,
  vehicleName: null,
  firstTouch: null,
  ...over,
});

describe("summariseLeads", () => {
  it("counts outcomes by channel and keeps organic channels together", () => {
    const s = summariseLeads([
      row({ channel: "organic_search", status: "booked", landingPage: "/cars/tata-nexon?x=1", vehicleName: "Tata Nexon" }),
      row({ channel: "google_business_profile", enquiryType: "service", status: "converted", landingPage: "/locations/tata-workshop-arupota?utm_source=gbp" }),
      row({ channel: "paid_search", status: "lost" }),
      row({ channel: null, firstTouch: { referrer: "https://www.google.com/" } }),
    ]);
    assert.equal(s.total.leads, 4);
    assert.equal(s.total.organic, 2);
    assert.equal(s.total.service, 1);
    assert.equal(s.total.booked, 2);
    assert.equal(s.total.converted, 1);
    assert.equal(s.total.lost, 1);
    assert.equal(s.organicFirstTouch, 1);
    assert.deepEqual(
      s.byChannel.map((c) => [c.channel, c.leads]),
      [["organic_search", 1], ["google_business_profile", 1], ["paid_search", 1], ["direct", 1]],
    );
    assert.equal(s.byLandingPage.find((p) => p.label === "/cars/tata-nexon")?.organic, 1);
    assert.equal(s.byModel[0].label, "Tata Nexon");
  });
});

describe("landingPath", () => {
  it("drops query strings and handles missing pages", () => {
    assert.equal(landingPath("/locations/x?utm_source=gbp"), "/locations/x");
    assert.equal(landingPath("?gclid=1"), "/");
    assert.equal(landingPath(null), "(not recorded)");
  });
});
