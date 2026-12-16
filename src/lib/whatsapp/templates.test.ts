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
  TEMPLATE_NAMES,
  toWhatsAppNumber,
  variableOrder,
} from "./templates";

const lead = (over: Partial<Lead> = {}) =>
  ({
    id: "0b7f2c3e-4d5a-4e6f-8a9b-1c2d3e4f5a6b",
    leadCode: "VWB-S-2611-0042",
    enquiryType: "test_drive",
    name: "Rahul Das",
    phone: "9437012345",
    vehicleName: "Volkswagen Taigun",
    locationName: "Volkswagen Showroom, Pahal",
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

const defs = templateDefinitions({ salesPhone: "+91 89814 46268", servicePhone: "+91 91471 06210", siteUrl: "https://volkswagenbhubaneswaroffers.in" });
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
    for (const input of ["9437012345", "+91 94370 12345", "09437012345", "919437012345"]) assert.equal(toWhatsAppNumber(input), "919437012345");
  });
  it("rejects anything that is not an Indian mobile", () => {
    assert.equal(toWhatsAppNumber("12345"), null);
    assert.equal(toWhatsAppNumber("5830012345"), null);
  });
  it("converts webhook numbers back to the stored 10 digits", () => {
    assert.equal(fromWhatsAppNumber("919437012345"), "9437012345");
    assert.equal(displayMobile("9437012345"), "+91 94370 12345");
  });
});

describe("messages for a lead", () => {
  it("builds the test drive confirmation", () => {
    const m = customerMessage(lead());
    assert.deepEqual(m, {
      template: "vwb_test_drive_confirmation_v1",
      params: { customer_name: "Rahul Das", vehicle: "Volkswagen Taigun", showroom: "Volkswagen Showroom, Pahal", lead_id: "VWB-S-2611-0042" },
    });
  });
  it("fills blanks on the service confirmation", () => {
    const m = customerMessage(lead({ enquiryType: "service", vehicleName: null, serviceType: null, locationName: "Volkswagen Service Centre, Bhanpur" }));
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
      template: "vwb_enquiry_received_v1",
      params: { customer_name: "Rahul Das", enquiry: "Price request", vehicle: "To be discussed", lead_id: "VWB-S-2611-0042" },
    });
    const team = teamMessage(
      lead({
        enquiryType: "used_car",
        vehicleName: null,
        message: "Car to sell: Volkswagen Polo, 2018\nSingle owner",
        utmSource: "fb",
        utmMedium: "paid_social",
        utmCampaign: "meta_leads_used-car_prospecting_bhubaneswar_2026-12",
      }),
      on,
    );
    assert.equal(team?.template, "vwb_team_enquiry_v1");
    assert.equal(team?.params.enquiry, "Das WeltAuto (pre-owned)");
    assert.equal(team?.params.vehicle, "Not specified");
    assert.equal(team?.params.details, "Car to sell: Volkswagen Polo, 2018; Single owner");
    assert.equal(team?.params.campaign, "Meta Ads · meta_leads_used-car_prospecting_bhubaneswar_2026-12");
    assert.equal(team?.buttonParam, lead().id);
    // Test drives and service keep their own templates.
    assert.equal(customerMessage(lead(), on)?.template, "vwb_test_drive_confirmation_v1");
    assert.equal(teamMessage(lead({ enquiryType: "service" }), on)?.template, "vwb_team_service_v1");
  });
  it("marks repeat enquiries and links the alert to the lead", () => {
    const m = teamMessage(lead(), { repeat: true });
    assert.equal(m?.params.lead_id, "VWB-S-2611-0042, repeat enquiry");
    assert.equal(m?.params.preferred_date, "8 Nov 2026, Morning");
    assert.equal(m?.params.campaign, "Direct");
    assert.equal(m?.buttonParam, lead().id);
  });
  it("names the campaign from UTM tags or ad click IDs", () => {
    assert.equal(teamMessage(lead({ utmSource: "newsletter", utmMedium: "email" }))?.params.campaign, "newsletter / email");
    assert.equal(teamMessage(lead({ utmSource: "google", utmMedium: "cpc" }))?.params.campaign, "Google Ads");
    assert.equal(teamMessage(lead({ gclid: "abc", utmCampaign: "google_leads_virtus_model_bhubaneswar_2026-11" }))?.params.campaign, "Google Ads · google_leads_virtus_model_bhubaneswar_2026-11");
    assert.equal(teamMessage(lead({ utmSource: "ig", utmMedium: "paid_social", utmCampaign: "meta_x" }))?.params.campaign, "Meta Ads · meta_x");
  });
});

describe("template definitions", () => {
  it("are Volkswagen Bhubaneswar templates under the vwb_ prefix", () => {
    for (const t of defs) {
      assert.match(t.name, /^vwb_[a-z_]+_v\d+$/, t.name);
      const text = [t.body, t.footer ?? "", ...Object.values(t.examples)].join("\n");
      assert.ok(!/tata|osl|kolkata/i.test(text), `${t.name} still names the old dealership`);
    }
    assert.ok(defs.some((t) => t.body.includes("Volkswagen Bhubaneswar")));
  });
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
    assert.deepEqual(variableOrder("vwb_team_service_v1"), ["lead_id", "customer_name", "mobile", "vehicle", "workshop", "service_type", "registration", "preferred_date"]);
    assert.deepEqual(variableOrder("not_a_template"), []);
  });
  it("give the service confirmation its variables in body order", () => {
    assert.deepEqual(variableOrder("vwb_service_request_received_v1"), ["customer_name", "vehicle", "workshop", "service_type", "lead_id"]);
  });
  it("send every current template under its own name", () => {
    assert.equal(customerMessage(lead({ enquiryType: "service" }))?.template, "vwb_service_request_received_v1");
    for (const name of Object.values(TEMPLATE_NAMES)) assert.equal(currentTemplate(name), name);
    assert.equal(currentTemplate("not_a_template"), "not_a_template");
  });
  it("submit with POSITIONAL samples in the same order", () => {
    const t = defs[0];
    const payload = templateCreatePayload(t, "positional");
    assert.equal(payload.parameter_format, "POSITIONAL");
    assert.deepEqual(payload.components[0], {
      type: "BODY",
      text: positionalBody(t.body),
      example: { body_text: [["Rahul Das", "Volkswagen Taigun", "Volkswagen Showroom, Pahal", "VWB-S-2612-0042"]] },
    });
    assert.equal(templateCreatePayload(t, "named").parameter_format, "NAMED");
  });
});
