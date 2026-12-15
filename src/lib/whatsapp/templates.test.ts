import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Lead } from "@/db/schema";
import {
  cleanParam,
  currentTemplate,
  customerMessage,
  displayMobile,
  fromWhatsAppNumber,
  positionalBody,
  teamMessage,
  templateCreatePayload,
  templateDefinitions,
  templateVariables,
  toWhatsAppNumber,
  variableOrder,
} from "./templates";

const lead = (over: Partial<Lead> = {}) =>
  ({
    id: "0b7f2c3e-4d5a-4e6f-8a9b-1c2d3e4f5a6b",
    leadCode: "OSL-2611-0042",
    enquiryType: "test_drive",
    name: "Rahul Das",
    phone: "9830012345",
    vehicleName: "Tata Nexon",
    locationName: "TATA Showroom, Beleghata",
    preferredDate: "2026-11-08",
    preferredTime: "Morning",
    serviceType: null,
    registrationNumber: null,
    campaignName: null,
    utmSource: null,
    utmMedium: null,
    gclid: null,
    fbclid: null,
    referrer: null,
    ...over,
  }) as Lead;

const defs = templateDefinitions({ salesPhone: "+91 91474 16536", servicePhone: "+91 91477 67545", siteUrl: "https://oslfuture.com" });
const variables = (body: string) => [...body.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);

describe("cleanParam", () => {
  it("flattens line breaks, tabs and runs of spaces", () => {
    assert.equal(cleanParam("Rahul\n\tDas    Jr", "x"), "Rahul Das Jr");
  });
  it("uses the fallback for blank values", () => {
    assert.equal(cleanParam("   ", "To be confirmed"), "To be confirmed");
    assert.equal(cleanParam(null, "Not given"), "Not given");
  });
  it("caps the length", () => {
    assert.equal(cleanParam("a".repeat(200), "x", 60).length, 60);
  });
});

describe("phone numbers", () => {
  it("formats Indian mobiles for WhatsApp", () => {
    for (const input of ["9830012345", "+91 98300 12345", "09830012345", "919830012345"]) assert.equal(toWhatsAppNumber(input), "919830012345");
  });
  it("rejects anything that is not an Indian mobile", () => {
    assert.equal(toWhatsAppNumber("12345"), null);
    assert.equal(toWhatsAppNumber("5830012345"), null);
  });
  it("converts webhook numbers back to the stored 10 digits", () => {
    assert.equal(fromWhatsAppNumber("919830012345"), "9830012345");
    assert.equal(displayMobile("9830012345"), "+91 98300 12345");
  });
});

describe("messages for a lead", () => {
  it("builds the test drive confirmation", () => {
    const m = customerMessage(lead());
    assert.deepEqual(m, {
      template: "osl_test_drive_received_v1",
      params: { customer_name: "Rahul Das", vehicle: "Tata Nexon", showroom: "TATA Showroom, Beleghata", lead_id: "OSL-2611-0042" },
    });
  });
  it("fills blanks on the service confirmation", () => {
    const m = customerMessage(lead({ enquiryType: "service", vehicleName: null, serviceType: null, locationName: "TATA Workshop, Arupota" }));
    assert.equal(m?.params.vehicle, "Not specified");
    assert.equal(m?.params.service_type, "To be discussed");
  });
  it("sends nothing for other enquiry types until the enquiry templates are switched on", () => {
    assert.equal(customerMessage(lead({ enquiryType: "price_request" })), null);
    assert.equal(teamMessage(lead({ enquiryType: "contact" })), null);
  });
  it("uses the enquiry templates for other enquiry types once switched on", () => {
    const on = { enquiryTemplates: true };
    assert.deepEqual(customerMessage(lead({ enquiryType: "price_request", vehicleName: null }), on), {
      template: "osl_enquiry_received_v1",
      params: { customer_name: "Rahul Das", enquiry: "Price request", vehicle: "To be discussed", lead_id: "OSL-2611-0042" },
    });
    const team = teamMessage(
      lead({
        enquiryType: "ev_enquiry",
        vehicleName: "Tata Nexon.ev",
        message: "What are you looking for?: SUV\nBest time to reach you: This week",
        utmSource: "fb",
        utmMedium: "paid_social",
        utmCampaign: "meta_leads_all-models_prospecting_kolkata_2026-11_ev",
      }),
      on,
    );
    assert.equal(team?.template, "osl_team_enquiry_v1");
    assert.equal(team?.params.enquiry, "EV enquiry");
    assert.equal(team?.params.details, "What are you looking for?: SUV; Best time to reach you: This week");
    assert.equal(team?.params.campaign, "Meta Ads · meta_leads_all-models_prospecting_kolkata_2026-11_ev");
    assert.equal(team?.buttonParam, lead().id);
    // Test drives and service keep their own templates.
    assert.equal(customerMessage(lead(), on)?.template, "osl_test_drive_received_v1");
    assert.equal(teamMessage(lead({ enquiryType: "service" }), on)?.template, "osl_team_service_v1");
  });
  it("marks repeat enquiries and links the alert to the lead", () => {
    const m = teamMessage(lead(), { repeat: true });
    assert.equal(m?.params.lead_id, "OSL-2611-0042, repeat enquiry");
    assert.equal(m?.params.preferred_date, "8 Nov 2026, Morning");
    assert.equal(m?.params.campaign, "Direct");
    assert.equal(m?.buttonParam, lead().id);
  });
  it("names the campaign from UTM tags or ad click IDs", () => {
    assert.equal(teamMessage(lead({ utmSource: "newsletter", utmMedium: "email" }))?.params.campaign, "newsletter / email");
    assert.equal(teamMessage(lead({ utmSource: "google", utmMedium: "cpc" }))?.params.campaign, "Google Ads");
    assert.equal(teamMessage(lead({ gclid: "abc", utmCampaign: "google_leads_nexon_model_kolkata_2026-11" }))?.params.campaign, "Google Ads · google_leads_nexon_model_kolkata_2026-11");
    assert.equal(teamMessage(lead({ utmSource: "ig", utmMedium: "paid_social", utmCampaign: "meta_x" }))?.params.campaign, "Meta Ads · meta_x");
  });
});

describe("template definitions", () => {
  it("follow Meta's body rules", () => {
    for (const t of defs) {
      assert.ok(t.body.length <= 1024, `${t.name} is too long`);
      assert.ok(!/^\s*\{\{/.test(t.body) && !/\}\}\s*$/.test(t.body), `${t.name} starts or ends with a variable`);
      for (const v of variables(t.body)) assert.ok(t.examples[v], `${t.name} has no example for ${v}`);
      assert.ok(!t.footer || (t.footer.length <= 60 && !t.footer.includes("{{")), `${t.name} footer must be static and short`);
      // Meta turns down templates with "too many variables for its length"; seven fixed words per variable has passed.
      const fixedWords = t.body.replace(/\{\{\w+\}\}/g, " ").split(/\s+/).filter(Boolean).length;
      assert.ok(fixedWords >= 7 * variables(t.body).length, `${t.name} has too few words for its ${variables(t.body).length} variables`);
    }
  });
  it("match the values the code sends", () => {
    const cases = [
      customerMessage(lead()),
      customerMessage(lead({ enquiryType: "service" })),
      teamMessage(lead()),
      teamMessage(lead({ enquiryType: "service" })),
      customerMessage(lead({ enquiryType: "price_request" }), { enquiryTemplates: true }),
      teamMessage(lead({ enquiryType: "price_request", message: "Best time: This week" }), { enquiryTemplates: true }),
    ];
    for (const m of cases) {
      const def = defs.find((d) => d.name === m?.template);
      assert.ok(def && m, `no definition for ${m?.template}`);
      assert.deepEqual(Object.keys(m.params).sort(), variables(def.body).sort());
      for (const v of Object.values(m.params)) assert.ok(v.trim() && !/[\n\t]/.test(v));
      assert.equal(Boolean(m.buttonParam), def.buttons.some((b) => b.type === "URL" && b.url.includes("{{1}}")));
    }
  });
});

describe("positional templates", () => {
  it("number variables in order of first appearance", () => {
    assert.deepEqual(templateVariables("{{b}} and {{a}}, then {{b}} again"), ["b", "a"]);
    assert.equal(positionalBody("Hi {{name}}, ref {{ref}} for {{name}}."), "Hi {{1}}, ref {{2}} for {{1}}.");
    assert.deepEqual(variableOrder("osl_team_service_v1"), ["lead_id", "customer_name", "mobile", "vehicle", "workshop", "service_type", "registration", "preferred_date"]);
    assert.deepEqual(variableOrder("not_a_template"), []);
  });
  it("keep the variable order of a retired version for queued and resent messages", () => {
    const order = ["customer_name", "vehicle", "workshop", "service_type", "lead_id"];
    assert.deepEqual(variableOrder("osl_service_request_received_v2"), order);
    assert.deepEqual(variableOrder("osl_service_request_received_v1"), order);
  });
  it("send service confirmations, including ones queued as v2, as the approved v1", () => {
    assert.equal(customerMessage(lead({ enquiryType: "service" }))?.template, "osl_service_request_received_v1");
    assert.equal(currentTemplate("osl_service_request_received_v2"), "osl_service_request_received_v1");
    assert.equal(currentTemplate("osl_team_service_v1"), "osl_team_service_v1");
  });
  it("submit with POSITIONAL samples in the same order", () => {
    const t = defs[0];
    const payload = templateCreatePayload(t, "positional");
    assert.equal(payload.parameter_format, "POSITIONAL");
    assert.deepEqual(payload.components[0], {
      type: "BODY",
      text: positionalBody(t.body),
      example: { body_text: [["Rahul Das", "Tata Nexon", "TATA Showroom, Beleghata", "OSL-2611-0042"]] },
    });
    assert.equal(templateCreatePayload(t, "named").parameter_format, "NAMED");
  });
});
