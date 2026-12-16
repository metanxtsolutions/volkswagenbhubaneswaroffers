import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEAD_TYPES } from "@/db/schema";
import { metaEnquiryType } from "./meta-lead-map";
import { alertTeam, isLeadSegment, leadSegment, SEGMENT_PATHS, SEGMENT_TYPES } from "./segment";

describe("leadSegment", () => {
  it("puts workshop enquiries in after-sales", () => {
    assert.equal(leadSegment("service"), "after_sales");
    assert.equal(leadSegment("insurance"), "after_sales");
    assert.equal(leadSegment("accessories"), "after_sales");
  });

  it("puts Das WeltAuto pre-owned enquiries (buy and sell) in after-sales", () => {
    assert.equal(leadSegment("used_car"), "after_sales");
    assert.ok(SEGMENT_TYPES.after_sales.includes("used_car"));
    assert.ok(!SEGMENT_TYPES.sales.includes("used_car"));
  });

  it("puts every other enquiry in sales", () => {
    for (const t of ["test_drive", "vehicle_enquiry", "price_request", "callback", "offer", "ev_enquiry", "contact", "finance", "exchange"] as const) {
      assert.equal(leadSegment(t), "sales", t);
    }
  });

  it("files Meta lead ad leads under sales", () => {
    assert.equal(leadSegment(metaEnquiryType(null, [])), "sales");
    assert.equal(leadSegment(metaEnquiryType(null, ["Diesel"])), "sales");
  });
});

describe("SEGMENT_TYPES", () => {
  it("lists every enquiry type in exactly one segment", () => {
    const all = [...SEGMENT_TYPES.sales, ...SEGMENT_TYPES.after_sales];
    assert.equal(all.length, LEAD_TYPES.length);
    assert.deepEqual([...all].sort(), [...LEAD_TYPES].sort());
    for (const t of LEAD_TYPES) assert.ok(SEGMENT_TYPES[leadSegment(t)].includes(t), t);
  });

  it("keeps the form order within each segment", () => {
    assert.deepEqual(SEGMENT_TYPES.after_sales, ["service", "insurance", "accessories", "used_car"]);
    assert.equal(SEGMENT_TYPES.sales[0], "test_drive");
  });
});

describe("segment helpers", () => {
  it("recognises only the two segment keys", () => {
    assert.ok(isLeadSegment("sales"));
    assert.ok(isLeadSegment("after_sales"));
    assert.ok(!isLeadSegment("after-sales"));
    assert.ok(!isLeadSegment("service"));
    assert.ok(!isLeadSegment(undefined));
  });

  it("gives each segment its own list under /admin/leads", () => {
    assert.equal(SEGMENT_PATHS.sales, "/admin/leads/sales");
    assert.equal(SEGMENT_PATHS.after_sales, "/admin/leads/after-sales");
  });
});

describe("alertTeam", () => {
  it("sends after-sales WhatsApp alerts to the service team", () => {
    assert.equal(alertTeam("service", 2), "service");
    assert.equal(alertTeam("insurance", 2), "service");
    assert.equal(alertTeam("accessories", 1), "service");
    assert.equal(alertTeam("used_car", 1), "service");
  });

  it("sends every sales enquiry to the sales team", () => {
    for (const t of SEGMENT_TYPES.sales) assert.equal(alertTeam(t, 2), "sales", t);
  });

  it("falls back to the sales team when no service numbers are set", () => {
    assert.equal(alertTeam("service", 0), "sales");
    assert.equal(alertTeam("insurance", 0), "sales");
    assert.equal(alertTeam("used_car", 0), "sales");
  });
});
