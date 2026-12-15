import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adPlatform, campaignDetails, UNTAGGED_CAMPAIGN } from "./campaign";
import { leadChannel, touchLabel } from "./channel";

describe("adPlatform", () => {
  it("recognises Google Ads clicks by click ID or paid Google tags", () => {
    assert.equal(adPlatform({ gclid: "x" }), "google_ads");
    assert.equal(adPlatform({ gbraid: "x" }), "google_ads");
    assert.equal(adPlatform({ gad_source: "1" }), "google_ads"); // gclid stripped by iOS
    assert.equal(adPlatform({ utm_source: "google", utm_medium: "cpc" }), "google_ads");
    assert.equal(adPlatform({ utm_source: "youtube", utm_medium: "cpv" }), "google_ads");
  });

  it("recognises Meta ads from every site_source_name and a paid medium", () => {
    for (const source of ["fb", "ig", "msg", "an", "facebook", "Instagram", "meta"]) {
      assert.equal(adPlatform({ utm_source: source, utm_medium: "paid_social" }), "meta_ads", source);
    }
    assert.equal(adPlatform({ utm_source: "partner", utm_medium: "paid", fbclid: "x" }), "meta_ads");
  });

  it("does not treat organic posts or untagged Facebook links as ads", () => {
    assert.equal(adPlatform({ fbclid: "x" }), null);
    assert.equal(adPlatform({ utm_source: "instagram", utm_medium: "social" }), null);
    assert.equal(adPlatform({ utm_source: "google", utm_medium: "organic" }), null);
    assert.equal(adPlatform({ referrer: "https://www.google.com/" }), null);
    assert.equal(adPlatform(null), null);
  });
});

describe("campaignDetails", () => {
  it("reads Meta's ad set, ad, publisher and placement", () => {
    const d = campaignDetails({
      utm_source: "ig",
      utm_medium: "paid_social",
      utm_campaign: "meta_testdrive_taigun_prospecting_bhubaneswar_2026-11",
      utm_id: "1202",
      utm_term: "broad-25-45",
      utm_content: "reel-01",
      placement: "Instagram_Reels",
    });
    assert.equal(d.platform, "meta_ads");
    assert.equal(d.key, "meta_testdrive_taigun_prospecting_bhubaneswar_2026-11");
    assert.equal(d.adGroup, "broad-25-45");
    assert.equal(d.ad, "reel-01");
    assert.equal(d.publisher, "Instagram");
    assert.equal(d.placement, "Instagram Reels");
  });

  it("reads Google's ad group, keyword, network, device and match type", () => {
    const d = campaignDetails({ gclid: "g", utm_source: "google", utm_medium: "cpc", utm_campaign: "google_leads_virtus_model_bhubaneswar_2026-11", utm_term: "virtus price", utm_content: "7001", ad_group: "1601", network: "g", device: "m", match_type: "p" });
    assert.equal(d.adGroup, "Ad group 1601");
    assert.equal(d.ad, "Ad 7001");
    assert.equal(d.keyword, "virtus price");
    assert.equal(d.publisher, "Google Search");
    assert.equal(d.device, "Mobile");
    assert.equal(d.matchType, "Phrase");
  });

  it("falls back to the campaign ID, then to an untagged group", () => {
    assert.equal(campaignDetails({ gclid: "g", utm_id: "2100" }).key, "id:2100");
    assert.equal(campaignDetails({ gclid: "g", gad_campaignid: "2101" }).label, "Campaign ID 2101");
    assert.equal(campaignDetails({ gclid: "g" }).key, UNTAGGED_CAMPAIGN);
  });
});

describe("channels for ad clicks", () => {
  it("puts every Meta placement under paid social", () => {
    assert.equal(leadChannel({ utm_source: "an", utm_medium: "paid_social" }), "paid_social");
    assert.equal(leadChannel({ utm_source: "msg", utm_medium: "paid_social" }), "paid_social");
    assert.equal(leadChannel({ utm_source: "linkedin", utm_medium: "paid_social" }), "paid_social");
    assert.equal(leadChannel({ gad_source: "1" }), "paid_search");
  });

  it("describes a touch in one line", () => {
    assert.equal(touchLabel({ utm_source: "ig", utm_medium: "paid_social", utm_campaign: "meta_x" }), "Meta Ads · Instagram · meta_x");
    assert.equal(touchLabel({ referrer: "https://www.google.co.in/" }), "Organic search · google.co.in");
    assert.equal(touchLabel({ utm_source: "whatsapp", utm_medium: "broadcast", utm_campaign: "diwali" }), "WhatsApp · whatsapp / broadcast · diwali");
    assert.equal(touchLabel(null), "Direct");
  });
});
