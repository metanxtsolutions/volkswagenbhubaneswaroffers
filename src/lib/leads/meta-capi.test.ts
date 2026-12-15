import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import type { Lead, LeadJourney } from "@/db/schema";
import { leadEvents, outcomeEvents, sendLeadToMeta, sendOutcomesToMeta } from "./meta-capi";

const sha = (v: string) => [createHash("sha256").update(v).digest("hex")];
const createdAt = new Date("2026-11-06T10:00:00Z");
const lead = (over: Partial<Lead> = {}) =>
  ({
    leadCode: "VWB-S-2611-0042",
    enquiryType: "price_request",
    name: " Rahul  Kumar Das ",
    phone: "9876543210",
    email: "Rahul.Das@Example.com",
    vehicleName: "Volkswagen Taigun",
    sourcePage: "/cars/volkswagen-taigun",
    fbclid: null,
    createdAt,
    ...over,
  }) as Lead;
const visitor = { ip: "203.0.113.7", userAgent: "Mozilla/5.0", fbp: "fb.1.1762400000000.123456789" };

describe("leadEvents", () => {
  it("sends a Lead with hashed contact details and the lead code as event ID", () => {
    const [event, ...rest] = leadEvents(lead(), visitor);
    assert.equal(rest.length, 0);
    assert.equal(event.event_name, "Lead");
    assert.equal(event.event_id, "VWB-S-2611-0042");
    assert.equal(event.event_time, createdAt.getTime() / 1000);
    assert.equal(event.action_source, "website");
    assert.match(event.event_source_url, /\/cars\/volkswagen-taigun$/);
    assert.ok("custom_data" in event);
    assert.deepEqual(event.custom_data, { content_name: "Volkswagen Taigun", content_category: "price_request" });
    const u = event.user_data;
    assert.deepEqual(u.ph, sha("919876543210"));
    assert.deepEqual(u.em, sha("rahul.das@example.com"));
    assert.deepEqual(u.fn, sha("rahul"));
    assert.deepEqual(u.ln, sha("das"));
    assert.deepEqual(u.country, sha("in"));
    assert.equal(u.client_ip_address, "203.0.113.7");
    assert.equal(u.fbp, visitor.fbp);
    assert.equal(u.fbc, undefined);
  });

  it("adds Schedule for test drives with the same event ID", () => {
    const events = leadEvents(lead({ enquiryType: "test_drive" }), visitor);
    assert.deepEqual(events.map((e) => [e.event_name, e.event_id]), [["Lead", "VWB-S-2611-0042"], ["Schedule", "VWB-S-2611-0042"]]);
  });

  it("builds fbc from the saved fbclid when the pixel cookie is missing, and prefers the cookie", () => {
    assert.equal(leadEvents(lead({ fbclid: "IwAR0abc" }), visitor)[0].user_data.fbc, `fb.1.${createdAt.getTime()}.IwAR0abc`);
    assert.equal(leadEvents(lead({ fbclid: "IwAR0abc" }), { ...visitor, fbc: "fb.1.1.cookie" })[0].user_data.fbc, "fb.1.1.cookie");
  });

  it("leaves out what the lead doesn't have", () => {
    const u = leadEvents(lead({ name: "Rahul", email: null }), { ip: "", userAgent: "" })[0].user_data;
    assert.equal(u.ln, undefined);
    assert.equal(u.em, undefined);
    assert.equal(u.client_ip_address, undefined);
    assert.equal(u.client_user_agent, undefined);
    assert.equal(JSON.stringify(u).includes("undefined"), false);
  });
});

describe("outcomeEvents", () => {
  const at = new Date("2026-11-12T09:30:00Z");
  const outcomes = [
    { outcome: "test_drive_scheduled" as const, eventName: "QualifiedLead", value: null },
    { outcome: "booked" as const, eventName: "LeadBooked", value: 5000 },
  ];

  it("sends one website event per outcome, at the status change, with its own event ID", () => {
    const events = outcomeEvents(lead({ userAgent: "Mozilla/5.0 (iPhone)", fbclid: "IwAR0abc" }), outcomes, at);
    assert.deepEqual(
      events.map((e) => [e.event_name, e.event_id, e.event_time, e.action_source]),
      [
        ["QualifiedLead", "VWB-S-2611-0042-test_drive_scheduled", at.getTime() / 1000, "website"],
        ["LeadBooked", "VWB-S-2611-0042-booked", at.getTime() / 1000, "website"],
      ],
    );
    assert.match(events[0].event_source_url, /\/cars\/volkswagen-taigun$/);
    assert.deepEqual(events[0].custom_data, { lead_stage: "test_drive_scheduled", content_name: "Volkswagen Taigun", content_category: "price_request" });
    assert.deepEqual(events[1].custom_data, { lead_stage: "booked", content_name: "Volkswagen Taigun", content_category: "price_request", value: 5000, currency: "INR" });
  });

  it("matches the customer the way the Lead event did: hashed contact details, saved browser and click ID", () => {
    const u = outcomeEvents(lead({ userAgent: "Mozilla/5.0 (iPhone)", fbclid: "IwAR0abc" }), outcomes, at)[0].user_data;
    assert.deepEqual(u.ph, sha("919876543210"));
    assert.deepEqual(u.em, sha("rahul.das@example.com"));
    assert.equal(u.client_user_agent, "Mozilla/5.0 (iPhone)");
    assert.equal(u.client_ip_address, undefined);
    assert.equal(u.fbc, `fb.1.${createdAt.getTime()}.IwAR0abc`);
  });

  it("uses the newest Meta click in the journey when the last touch had none", () => {
    const journey: LeadJourney = { visits: 2, touches: [{ fbclid: "IwAR0journey", at: "2026-11-01T08:00:00.000Z" }, { utm_source: "google", utm_medium: "organic" }] };
    const u = outcomeEvents(lead({ journey }), outcomes, at)[0].user_data;
    assert.equal(u.fbc, `fb.1.${Date.parse("2026-11-01T08:00:00.000Z")}.IwAR0journey`);
  });
});

describe("sending to Meta", () => {
  const env = { ...process.env };
  let fetchMock: ReturnType<typeof mock.method<typeof globalThis, "fetch">>;
  const respond = (status: number, body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const sentBody = (i = 0) => JSON.parse(String(fetchMock.mock.calls[i].arguments[1]?.body));

  beforeEach(() => {
    process.env.META_CAPI_ACCESS_TOKEN = "test-token";
    delete process.env.META_CAPI_TEST_EVENT_CODE;
    fetchMock = mock.method(globalThis, "fetch", respond(200, { events_received: 1 }));
    mock.method(console, "error", () => {});
  });
  afterEach(() => {
    mock.restoreAll();
    process.env = { ...env };
  });

  it("posts one request with the outcome events to the pixel's dataset", async () => {
    const result = await sendOutcomesToMeta(lead({ userAgent: "Mozilla/5.0" }), [{ outcome: "booked", eventName: "LeadBooked", value: null }], new Date(), "123456789012345");
    assert.deepEqual(result, { ok: true, test: false });
    assert.equal(fetchMock.mock.callCount(), 1);
    const [url, init] = fetchMock.mock.calls[0].arguments;
    assert.equal(url, "https://graph.facebook.com/v26.0/123456789012345/events");
    assert.equal((init?.headers as Record<string, string>).Authorization, "Bearer test-token");
    const body = sentBody();
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].event_name, "LeadBooked");
    assert.equal(body.data[0].event_id, "VWB-S-2611-0042-booked");
    assert.equal(body.test_event_code, undefined);
  });

  it("adds the test event code and says so", async () => {
    process.env.META_CAPI_TEST_EVENT_CODE = "TEST4321";
    const result = await sendOutcomesToMeta(lead(), [{ outcome: "booked", eventName: "LeadBooked", value: null }], new Date(), "123456789012345");
    assert.deepEqual(result, { ok: true, test: true });
    assert.equal(sentBody().test_event_code, "TEST4321");
  });

  it("returns Meta's error instead of throwing", async () => {
    fetchMock.mock.mockImplementation(respond(400, { error: { message: "Invalid parameter", error_user_msg: "event_time is too old" } }));
    const result = await sendOutcomesToMeta(lead(), [{ outcome: "booked", eventName: "LeadBooked", value: null }], new Date(), "123456789012345");
    assert.deepEqual(result, { ok: false, test: false, error: "HTTP 400: event_time is too old" });
    fetchMock.mock.mockImplementation(() => Promise.reject(new Error("network down")));
    assert.deepEqual(await sendLeadToMeta(lead(), visitor, "123456789012345"), false);
  });

  it("sends nothing without a token, a numeric pixel ID or outcomes", async () => {
    delete process.env.META_CAPI_ACCESS_TOKEN;
    assert.equal(await sendOutcomesToMeta(lead(), [{ outcome: "booked", eventName: "LeadBooked", value: null }], new Date(), "123456789012345"), null);
    process.env.META_CAPI_ACCESS_TOKEN = "test-token";
    assert.equal(await sendOutcomesToMeta(lead(), [{ outcome: "booked", eventName: "LeadBooked", value: null }], new Date(), "abc"), null);
    assert.equal(await sendOutcomesToMeta(lead(), [], new Date(), "123456789012345"), null);
    assert.equal(fetchMock.mock.callCount(), 0);
  });
});
