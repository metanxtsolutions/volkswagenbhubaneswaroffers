import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isMetaTestLead,
  leadgenIds,
  metaAnswers,
  metaEnquiryType,
  metaLeadHistoryAction,
  metaLeadTime,
  metaLeadValues,
  questionLabel,
  vehicleFromAdName,
  type MetaLead,
} from "./meta-lead-map";

const vehicles = [
  { slug: "volkswagen-taigun", name: "Volkswagen Taigun" },
  { slug: "volkswagen-virtus", name: "Volkswagen Virtus" },
  { slug: "volkswagen-tayron-r-line", name: "Volkswagen Tayron R-Line" },
  { slug: "volkswagen-tiguan-r-line", name: "Volkswagen Tiguan R-Line" },
  { slug: "volkswagen-golf-gti", name: "Volkswagen Golf GTI" },
  // A shorter slug that prefixes a longer one, to prove the longest match wins.
  { slug: "volkswagen-tayron", name: "Volkswagen Tayron" },
];

// Shaped like the Graph API's answer for an "all models" instant form (IDs are made up).
const lead = (over: Partial<MetaLead> = {}): MetaLead => ({
  id: "1234567890123456",
  created_time: "2026-11-14T10:20:30+0000",
  field_data: [
    { name: "what_are_you_looking_for?", values: ["SUV"] },
    { name: "best_time_to_reach_you", values: ["This week"] },
    { name: "full_name", values: ["Rahul Das"] },
    { name: "phone_number", values: ["+919437012345"] },
  ],
  form_id: "1217823943813079",
  ad_id: "120252476611030234",
  ad_name: "taigun-kv-01",
  adset_id: "120252476556790234",
  adset_name: "bhubaneswar-18-65-instant-form",
  campaign_id: "120252476550450234",
  campaign_name: "meta_leads_all-models_prospecting_bhubaneswar_2026-11_ice",
  platform: "fb",
  is_organic: false,
  ...over,
});

describe("Meta lead fields", () => {
  it("reads Meta's time format", () => {
    assert.equal(metaLeadTime("2026-11-14T10:20:30+0000").toISOString(), "2026-11-14T10:20:30.000Z");
    assert.equal(metaLeadTime("2026-11-14T15:50:30+0530").toISOString(), "2026-11-14T10:20:30.000Z");
    assert.ok(Math.abs(metaLeadTime("not a date").getTime() - Date.now()) < 5000);
  });
  it("keys answers by field name and drops blanks", () => {
    assert.deepEqual(metaAnswers({ field_data: [{ name: "Full_Name", values: [" Rahul "] }, { name: "email", values: [""] }, { name: "x", values: ["a", "b"] }] }), {
      full_name: "Rahul",
      x: "a, b",
    });
  });
  it("turns question field names into text", () => {
    assert.equal(questionLabel("what_are_you_looking_for?"), "What are you looking for?");
    assert.equal(questionLabel("best_time_to_reach_you"), "Best time to reach you");
  });
});

describe("model from the ad name", () => {
  it("picks the longest matching model", () => {
    assert.equal(vehicleFromAdName("taigun-kv-01", vehicles)?.slug, "volkswagen-taigun");
    assert.equal(vehicleFromAdName("tayron-r-line-kv-01", vehicles)?.slug, "volkswagen-tayron-r-line");
    assert.equal(vehicleFromAdName("tayron-carousel-01", vehicles)?.slug, "volkswagen-tayron");
    assert.equal(vehicleFromAdName("Golf GTI Reel 01", vehicles)?.slug, "volkswagen-golf-gti");
    assert.equal(vehicleFromAdName("virtus-kv-01", vehicles)?.slug, "volkswagen-virtus");
  });
  it("finds nothing for ads not named by model", () => {
    assert.equal(vehicleFromAdName("Diwali | Lead Gen | Creative 01", vehicles), null);
    assert.equal(vehicleFromAdName("golfgti-kv-01", vehicles), null);
    assert.equal(vehicleFromAdName(undefined, vehicles), null);
  });
  it("calls every Meta lead a price request, never an EV enquiry", () => {
    for (const v of [null, ...vehicles]) {
      assert.equal(metaEnquiryType(v, []), "price_request", v?.slug);
      assert.equal(metaEnquiryType(v, ["Electric (EV)"]), "price_request", v?.slug);
    }
    assert.equal(metaEnquiryType(vehicles[0], ["SUV", "This week"]), "price_request");
  });
});

describe("lead row from a Meta lead", () => {
  it("maps contact details, answers and the ad", () => {
    const v = metaLeadValues(lead(), vehicles);
    assert.equal(v.metaLeadId, "1234567890123456");
    assert.equal(v.name, "Rahul Das");
    assert.equal(v.phone, "9437012345");
    assert.equal(v.email, null);
    assert.equal(v.enquiryType, "price_request");
    assert.equal(v.vehicleSlug, "volkswagen-taigun");
    assert.equal(v.message, "What are you looking for?: SUV\nBest time to reach you: This week");
    assert.equal(v.formId, "meta:1217823943813079");
    assert.equal(v.createdAt.toISOString(), "2026-11-14T10:20:30.000Z");
    assert.equal(v.consent, true);
  });
  it("tags the lead like a Meta ad click so the Campaigns report counts it", () => {
    const v = metaLeadValues(lead(), vehicles);
    assert.equal(v.channel, "paid_social");
    assert.equal(v.adPlatform, "meta_ads");
    assert.equal(v.utmSource, "fb");
    assert.equal(v.utmMedium, "paid_social");
    assert.equal(v.utmCampaign, "meta_leads_all-models_prospecting_bhubaneswar_2026-11_ice");
    assert.equal(v.utmId, "120252476550450234");
    assert.equal(v.utmTerm, "bhubaneswar-18-65-instant-form");
    assert.equal(v.utmContent, "taigun-kv-01");
    assert.deepEqual(v.lastTouch, v.firstTouch);
    assert.equal(v.lastTouch.ad_group, "120252476556790234");
    assert.equal(v.lastTouch.ad_id, "120252476611030234");
  });
  it("handles Instagram, organic forms and missing details", () => {
    assert.equal(metaLeadValues(lead({ platform: "ig" }), vehicles).utmSource, "ig");
    const organic = metaLeadValues(lead({ is_organic: true, ad_name: undefined, campaign_name: undefined }), vehicles);
    assert.equal(organic.utmMedium, "social");
    assert.equal(organic.adPlatform, null);
    assert.equal(organic.channel, "social");
    assert.equal(organic.vehicleSlug, null);
    const bare = metaLeadValues(lead({ field_data: [{ name: "first_name", values: ["Priya"] }, { name: "last_name", values: ["Sen"] }, { name: "email", values: ["PRIYA@Example.com"] }] }), vehicles);
    assert.equal(bare.name, "Priya Sen");
    assert.equal(bare.email, "priya@example.com");
    assert.equal(bare.phone, "");
    assert.equal(bare.message, null);
  });
  it("keeps a non-Indian number as digits", () => {
    const v = metaLeadValues(lead({ field_data: [{ name: "phone_number", values: ["+44 20 7946 0958"] }] }), vehicles);
    assert.equal(v.phone, "+442079460958");
  });
  it("writes a history line naming the form and ad", () => {
    assert.equal(metaLeadHistoryAction(lead()), "Lead received from a Meta lead ad (form 1217823943813079, ad taigun-kv-01)");
  });
});

describe("leadgen webhook", () => {
  it("collects lead IDs for our Page once each", () => {
    const body = {
      object: "page",
      entry: [
        { id: "100000000000001", changes: [{ field: "leadgen", value: { leadgen_id: 111, page_id: "100000000000001", form_id: "1" } }] },
        { id: "100000000000001", changes: [{ field: "leadgen", value: { leadgen_id: "111", page_id: 100000000000001 } }, { field: "feed", value: { leadgen_id: "222" } }] },
        { id: "999", changes: [{ field: "leadgen", value: { leadgen_id: "333", page_id: "999" } }] },
      ],
    };
    assert.deepEqual(leadgenIds(body, "100000000000001"), ["111"]);
    assert.deepEqual(leadgenIds(body, undefined), ["111", "333"]);
    assert.deepEqual(leadgenIds({}, "100000000000001"), []);
  });
});

describe("Meta test leads", () => {
  it("recognises leads from the Lead Ads Testing Tool", () => {
    assert.ok(
      isMetaTestLead({
        field_data: [
          { name: "full_name", values: ["<test lead: dummy data for full_name>"] },
          { name: "phone_number", values: ["<test lead: dummy data for phone_number>"] },
        ],
      }),
    );
    assert.ok(isMetaTestLead({ field_data: [{ name: "email", values: ["  <Test lead: dummy data for email>"] }] }));
  });

  it("imports real leads, even ones that mention a test", () => {
    assert.ok(!isMetaTestLead({ field_data: [{ name: "full_name", values: ["Rahul Das"] }, { name: "phone_number", values: ["+919437012345"] }] }));
    assert.ok(!isMetaTestLead({ field_data: [{ name: "what_are_you_looking_for?", values: ["test drive of the Taigun <test lead>"] }] }));
    assert.ok(!isMetaTestLead({}));
  });
});
