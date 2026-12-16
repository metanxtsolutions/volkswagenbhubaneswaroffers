import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { businessProfileUrl, leadChannel } from "./channel";

describe("leadChannel", () => {
  it("treats search engine referrers without tags as organic search", () => {
    assert.equal(leadChannel({ referrer: "https://www.google.com/" }), "organic_search");
    assert.equal(leadChannel({ referrer: "https://www.google.co.in/" }), "organic_search");
    assert.equal(leadChannel({ referrer: "https://www.bing.com/search?q=volkswagen+showroom" }), "organic_search");
    assert.equal(leadChannel({ referrer: "android-app://com.google.android.googlequicksearchbox/" }), "organic_search");
    assert.equal(leadChannel({ utm_source: "google", utm_medium: "organic" }), "organic_search");
  });

  it("separates the Business Profile link from other Google traffic", () => {
    assert.equal(leadChannel({ utm_source: "gbp", utm_medium: "organic", referrer: "https://www.google.com/" }), "google_business_profile");
    assert.equal(leadChannel({ utm_source: "GMB" }), "google_business_profile");
  });

  it("recognises AI assistants by referrer or ChatGPT's own tag", () => {
    assert.equal(leadChannel({ utm_source: "chatgpt.com" }), "ai_assistant");
    assert.equal(leadChannel({ referrer: "https://www.perplexity.ai/" }), "ai_assistant");
    assert.equal(leadChannel({ referrer: "https://gemini.google.com/" }), "ai_assistant");
  });

  it("puts paid clicks ahead of everything else", () => {
    assert.equal(leadChannel({ gclid: "abc", referrer: "https://www.google.com/" }), "paid_search");
    assert.equal(leadChannel({ utm_source: "google", utm_medium: "cpc" }), "paid_search");
    assert.equal(leadChannel({ utm_source: "facebook", utm_medium: "paid" }), "paid_social");
    assert.equal(leadChannel({ utm_source: "ig", utm_medium: "cpc" }), "paid_social");
  });

  it("classifies social, email, WhatsApp, referral and direct visits", () => {
    assert.equal(leadChannel({ referrer: "https://l.facebook.com/" }), "social");
    assert.equal(leadChannel({ fbclid: "x" }), "social");
    assert.equal(leadChannel({ utm_source: "instagram", utm_medium: "social" }), "social");
    assert.equal(leadChannel({ referrer: "https://mail.google.com/" }), "email");
    assert.equal(leadChannel({ utm_source: "whatsapp" }), "whatsapp");
    assert.equal(leadChannel({ utm_source: "newsletter", utm_medium: "email" }), "email");
    assert.equal(leadChannel({ utm_source: "dealer-locator" }), "campaign");
    assert.equal(leadChannel({ referrer: "https://www.carwale.com/" }), "referral");
    assert.equal(leadChannel({}), "direct");
    assert.equal(leadChannel(null), "direct");
  });
});

describe("businessProfileUrl", () => {
  it("tags each centre's website link with its own campaign", () => {
    assert.equal(
      businessProfileUrl("https://volkswagenbhubaneswaroffers.in/locations/volkswagen-showroom-pahal", "volkswagen-showroom-pahal"),
      "https://volkswagenbhubaneswaroffers.in/locations/volkswagen-showroom-pahal?utm_source=gbp&utm_medium=organic&utm_campaign=showroom-pahal",
    );
    assert.equal(
      businessProfileUrl("https://volkswagenbhubaneswaroffers.in/locations/volkswagen-service-bhanpur", "volkswagen-service-bhanpur"),
      "https://volkswagenbhubaneswaroffers.in/locations/volkswagen-service-bhanpur?utm_source=gbp&utm_medium=organic&utm_campaign=service-bhanpur",
    );
  });
});
