import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { updateAttribution } from "../attribution";
import { campaignDetails } from "../leads/campaign";
import { leadChannel } from "../leads/channel";
import { campaignName, exampleClick, googleFinalUrlSuffix, LINK_PRESETS, META_URL_PARAMETERS, modelPart, slugPart, taggedUrl } from "./utm";

describe("campaignName", () => {
  it("joins the parts in a fixed order, lowercase with hyphens", () => {
    assert.equal(
      campaignName({ platform: "meta_ads", objective: "testdrive", model: modelPart("volkswagen-tiguan-r-line"), audience: "retargeting", month: "2026-11" }),
      "meta_testdrive_tiguan-r-line_retargeting_bhubaneswar_2026-11",
    );
    assert.equal(
      campaignName({ platform: "google_ads", objective: "offer", audience: "generic", area: "Howrah & Salt Lake", month: "2026-12", extra: "Year End_Sale" }),
      "google_offer_all-models_generic_howrah-salt-lake_2026-12_year-end-sale",
    );
  });

  it("keeps parts free of underscores and edge hyphens", () => {
    assert.equal(slugPart("  Tiguan_R Line  "), "tiguan-r-line");
    assert.equal(slugPart("x".repeat(60)).length, 40);
  });
});

describe("tracking strings", () => {
  it("tags Google clicks with the campaign name and ValueTrack IDs", () => {
    const suffix = googleFinalUrlSuffix("google_leads_virtus_model_bhubaneswar_2026-11");
    assert.match(suffix, /^utm_source=google&utm_medium=cpc&utm_campaign=google_leads_virtus_model_bhubaneswar_2026-11&utm_id=\{campaignid\}/);
    assert.doesNotMatch(googleFinalUrlSuffix(), /utm_campaign/);
  });

  it("uses Meta's dynamic parameters", () => {
    assert.match(META_URL_PARAMETERS, /utm_campaign=\{\{campaign\.name\}\}/);
    assert.match(META_URL_PARAMETERS, /utm_source=\{\{site_source_name\}\}/);
  });

  it("produces clicks the site files under the right platform, campaign and channel", () => {
    const name = "meta_testdrive_tiguan-r-line_retargeting_bhubaneswar_2026-11";
    const meta = updateAttribution(null, exampleClick("meta_ads", "https://volkswagenbhubaneswaroffers.in/cars/volkswagen-tiguan-r-line", name), "", Date.now()).last;
    assert.equal(leadChannel(meta), "paid_social");
    assert.equal(campaignDetails(meta).key, name);
    assert.equal(campaignDetails(meta).publisher, "Instagram");

    const gname = "google_leads_virtus_model_bhubaneswar_2026-11";
    const google = updateAttribution(null, exampleClick("google_ads", "https://volkswagenbhubaneswaroffers.in/test-drive", gname), "https://www.google.com/", Date.now()).last;
    assert.equal(leadChannel(google), "paid_search");
    assert.equal(campaignDetails(google).key, gname);
    assert.equal(campaignDetails(google).keyword, "volkswagen taigun price bhubaneswar");
    assert.equal(google.placement, undefined); // empty ValueTracks are not stored
  });

  it("tags manual links so they land in the intended channel", () => {
    const expect: Record<string, string> = { whatsapp: "whatsapp", email: "email", instagram: "social", facebook: "social", youtube: "social", qr: "campaign" };
    for (const p of LINK_PRESETS) {
      if (!expect[p.id]) continue;
      const url = new URL(taggedUrl("https://volkswagenbhubaneswaroffers.in/offers", { utm_source: p.source, utm_medium: p.medium, utm_campaign: "diwali-2026", utm_content: "" }));
      assert.equal(url.searchParams.has("utm_content"), false);
      assert.equal(leadChannel({ utm_source: url.searchParams.get("utm_source"), utm_medium: url.searchParams.get("utm_medium") }), expect[p.id], p.id);
    }
  });
});
