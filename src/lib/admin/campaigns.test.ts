import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { campaignBreakdown, summariseCampaigns, type CampaignRow } from "./campaigns";

const row = (over: Partial<CampaignRow>): CampaignRow => ({
  enquiryType: "test_drive",
  status: "new",
  channel: "direct",
  adPlatform: null,
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  utmId: null,
  utmTerm: null,
  utmContent: null,
  gclid: null,
  fbclid: null,
  referrer: null,
  landingPage: "/",
  lastTouch: null,
  firstTouch: null,
  journey: null,
  vehicleName: null,
  locationName: null,
  ...over,
});

const META = { utm_source: "ig", utm_medium: "paid_social", utm_campaign: "meta_testdrive_taigun_prospecting_bhubaneswar_2026-11" };
const metaLead = (over: Partial<CampaignRow> = {}) =>
  row({ channel: "paid_social", adPlatform: "meta_ads", utmSource: "ig", utmMedium: "paid_social", utmCampaign: META.utm_campaign, utmTerm: "broad", utmContent: "reel-01", ...over });

describe("summariseCampaigns", () => {
  it("counts last-click leads and outcomes per platform and campaign", () => {
    const s = summariseCampaigns([
      metaLead({ status: "booked", vehicleName: "Volkswagen Taigun" }),
      metaLead({ status: "test_drive_scheduled", lastTouch: { placement: "Instagram_Stories" } }),
      row({ channel: "paid_search", adPlatform: "google_ads", gclid: "g", utmCampaign: "google_leads_virtus_model_bhubaneswar_2026-11", utmSource: "google", utmMedium: "cpc", status: "lost" }),
      row({ channel: "paid_search", adPlatform: "google_ads", gclid: "g2" }),
      row({ channel: "organic_search", referrer: "https://www.google.com/" }),
    ]);
    assert.equal(s.total.leads, 5);
    assert.equal(s.ads.leads, 4);
    assert.equal(s.platforms.meta_ads.leads, 2);
    assert.equal(s.platforms.meta_ads.booked, 1);
    assert.equal(s.platforms.google_ads.lost, 1);
    assert.equal(s.untaggedGoogle, 1);
    const meta = s.campaigns[0];
    assert.equal(meta.key, META.utm_campaign);
    assert.equal(meta.leads, 2);
    assert.equal(meta.testDrivesScheduled, 2);
  });

  it("counts Das WeltAuto (pre-owned) leads from a campaign like any other enquiry", () => {
    const used = { utm_source: "fb", utm_medium: "paid_social", utm_campaign: "meta_leads_used-car_prospecting_bhubaneswar_2026-12" };
    const s = summariseCampaigns([
      row({ enquiryType: "used_car", channel: "paid_social", adPlatform: "meta_ads", utmSource: "fb", utmMedium: "paid_social", utmCampaign: used.utm_campaign, status: "converted" }),
      row({ enquiryType: "used_car", channel: "paid_social", adPlatform: "meta_ads", utmSource: "fb", utmMedium: "paid_social", utmCampaign: used.utm_campaign }),
    ]);
    assert.equal(s.platforms.meta_ads.leads, 2);
    assert.equal(s.platforms.meta_ads.converted, 1);
    assert.equal(s.campaigns[0].key, used.utm_campaign);
    assert.equal(s.campaigns[0].leads, 2);
  });

  it("credits campaigns that started or helped a journey ending in another channel", () => {
    const s = summariseCampaigns([
      row({
        channel: "organic_search",
        referrer: "https://www.google.com/",
        firstTouch: META,
        journey: { visits: 4, touches: [META, { referrer: "https://www.google.com/" }] },
      }),
      // Older lead without a journey: first and last touch only.
      row({ channel: "direct", firstTouch: { gclid: "g", utm_campaign: "google_brand" } }),
    ]);
    assert.equal(s.ads.leads, 0);
    assert.equal(s.assistedLeads, 2);
    const meta = s.campaigns.find((c) => c.key === META.utm_campaign)!;
    assert.equal(meta.leads, 0);
    assert.equal(meta.firstClick, 1);
    assert.equal(meta.assisted, 1);
    assert.equal(s.campaigns.find((c) => c.key === "google_brand")?.assisted, 1);
  });

  it("does not count a campaign as assisting its own lead", () => {
    const s = summariseCampaigns([metaLead({ firstTouch: META, journey: { visits: 2, touches: [META, META] } })]);
    assert.equal(s.campaigns[0].assisted, 0);
    assert.equal(s.campaigns[0].firstClick, 1);
  });

  it("credits a lead to the ad platform saved with it, as the Leads filter does", () => {
    const s = summariseCampaigns([row({ utmSource: "google", utmMedium: "cpc", utmCampaign: "c" })]);
    assert.equal(s.ads.leads, 0);
  });

  it("flags Facebook and Instagram links that carried no tags", () => {
    const s = summariseCampaigns([row({ channel: "social", fbclid: "x" })]);
    assert.equal(s.untaggedFacebook, 1);
    assert.equal(s.ads.leads, 0);
  });
});

describe("campaignBreakdown", () => {
  it("splits one campaign by ad set, ad, placement and model", () => {
    const b = campaignBreakdown(
      [
        metaLead({ vehicleName: "Volkswagen Taigun", lastTouch: { placement: "Instagram_Reels" } }),
        metaLead({ utmContent: "carousel-02", vehicleName: "Volkswagen Taigun", status: "booked" }),
        row({ channel: "paid_search", adPlatform: "google_ads", gclid: "g", utmCampaign: META.utm_campaign }), // same name on Google: kept apart
      ],
      "meta_ads",
      META.utm_campaign,
    );
    assert.equal(b.total.leads, 2);
    assert.deepEqual(b.adGroups.map((g) => [g.label, g.leads]), [["broad", 2]]);
    assert.deepEqual(b.ads.map((g) => g.label).sort(), ["carousel-02", "reel-01"]);
    assert.deepEqual(b.publishers.map((g) => g.label).sort(), ["Instagram", "Instagram · Instagram Reels"]);
    assert.equal(b.models[0].booked, 1);
  });
});
