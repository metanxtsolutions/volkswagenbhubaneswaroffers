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
  { slug: "tata-tiago", name: "Tata Tiago", isElectric: false },
  { slug: "tata-tiago-ev", name: "Tata Tiago.ev", isElectric: true },
  { slug: "tata-punch", name: "Tata Punch", isElectric: false },
  { slug: "tata-punch-ev", name: "Tata Punch.ev", isElectric: true },
  { slug: "tata-harrier", name: "Tata Harrier", isElectric: false },
  { slug: "tata-harrier-ev", name: "Tata Harrier.ev", isElectric: true },
  { slug: "tata-aeris", name: "Tata Aeris", isElectric: false },
];

// Shaped like the Graph API's answer for the "OSL TATA Universal form 2026" instant form.
const lead = (over: Partial<MetaLead> = {}): MetaLead => ({
  id: "1234567890123456",
  created_time: "2026-11-14T10:20:30+0000",
  field_data: [
    { name: "what_are_you_looking_for?", values: ["SUV"] },
    { name: "best_time_to_reach_you", values: ["This week"] },
    { name: "full_name", values: ["Rahul Das"] },
    { name: "phone_number", values: ["+919830012345"] },
  ],
  form_id: "1217823943813079",
  ad_id: "120252476611030234",
  ad_name: "tiago-kv-01",
  adset_id: "120252476556790234",
  adset_name: "osl-branches-18-65-instant-form",
  campaign_id: "120252476550450234",
  campaign_name: "meta_leads_all-models_prospecting_kolkata_2026-11_ice",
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
    assert.equal(vehicleFromAdName("tiago-kv-01", vehicles)?.slug, "tata-tiago");
    assert.equal(vehicleFromAdName("tiago-ev-kv-01", vehicles)?.slug, "tata-tiago-ev");
    assert.equal(vehicleFromAdName("punch-ev-carousel-01", vehicles)?.slug, "tata-punch-ev");
    assert.equal(vehicleFromAdName("Harrier KV 01", vehicles)?.slug, "tata-harrier");
    assert.equal(vehicleFromAdName("aeris-kv-01", vehicles)?.slug, "tata-aeris");
  });
  it("finds nothing for ads not named by model", () => {
    assert.equal(vehicleFromAdName("Sierra Olive | Lead Gen | Creative 01", vehicles), null);
    assert.equal(vehicleFromAdName("tiagoev-kv-01", vehicles), null);
    assert.equal(vehicleFromAdName(undefined, vehicles), null);
  });
  it("calls it an EV enquiry for electric models or an EV answer", () => {
    assert.equal(metaEnquiryType(vehicles[1], []), "ev_enquiry");
    assert.equal(metaEnquiryType(null, ["Electric (EV)"]), "ev_enquiry");
    assert.equal(metaEnquiryType(vehicles[0], ["SUV", "This week"]), "price_request");
  });
});

describe("lead row from a Meta lead", () => {
  it("maps contact details, answers and the ad", () => {
    const v = metaLeadValues(lead(), vehicles);
    assert.equal(v.metaLeadId, "1234567890123456");
    assert.equal(v.name, "Rahul Das");
    assert.equal(v.phone, "9830012345");
    assert.equal(v.email, null);
    assert.equal(v.enquiryType, "price_request");
    assert.equal(v.vehicleSlug, "tata-tiago");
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
    assert.equal(v.utmCampaign, "meta_leads_all-models_prospecting_kolkata_2026-11_ice");
    assert.equal(v.utmId, "120252476550450234");
    assert.equal(v.utmTerm, "osl-branches-18-65-instant-form");
    assert.equal(v.utmContent, "tiago-kv-01");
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
    assert.equal(metaLeadHistoryAction(lead()), "Lead received from a Meta lead ad (form 1217823943813079, ad tiago-kv-01)");
  });
});

describe("leadgen webhook", () => {
  it("collects lead IDs for our Page once each", () => {
    const body = {
      object: "page",
      entry: [
        { id: "427910577067619", changes: [{ field: "leadgen", value: { leadgen_id: 111, page_id: "427910577067619", form_id: "1" } }] },
        { id: "427910577067619", changes: [{ field: "leadgen", value: { leadgen_id: "111", page_id: 427910577067619 } }, { field: "feed", value: { leadgen_id: "222" } }] },
        { id: "999", changes: [{ field: "leadgen", value: { leadgen_id: "333", page_id: "999" } }] },
      ],
    };
    assert.deepEqual(leadgenIds(body, "427910577067619"), ["111"]);
    assert.deepEqual(leadgenIds(body, undefined), ["111", "333"]);
    assert.deepEqual(leadgenIds({}, "427910577067619"), []);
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
    assert.ok(!isMetaTestLead({ field_data: [{ name: "full_name", values: ["Rahul Das"] }, { name: "phone_number", values: ["+919830012345"] }] }));
    assert.ok(!isMetaTestLead({ field_data: [{ name: "what_are_you_looking_for?", values: ["test drive of the Nexon <test lead>"] }] }));
    assert.ok(!isMetaTestLead({}));
  });
});
