import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEAD_TYPES } from "@/db/schema";
import { formatLeadCode, leadCodePeriod, leadCounterKey, LEGACY_LEAD_CODE, parseLeadCode, planLegacyLeadCodes, type LegacyLead } from "./code-format";
import { leadSegment } from "./segment";

describe("lead IDs", () => {
  it("gives sales and after-sales leads their own series", () => {
    assert.equal(formatLeadCode("sales", "2611", 1), "VWB-S-2611-0001");
    assert.equal(formatLeadCode("after_sales", "2611", 1), "VWB-AS-2611-0001");
    assert.equal(formatLeadCode("sales", "2612", 1234), "VWB-S-2612-1234");
  });

  it("counts each segment and month separately", () => {
    assert.equal(leadCounterKey("sales", "2611"), "S-2611");
    assert.equal(leadCounterKey("after_sales", "2611"), "AS-2611");
    // The counter rows of the earlier VWB-YYMM-NNNN IDs were plain "2611"; the new keys never collide with them.
    assert.notEqual(leadCounterKey("sales", "2611"), "2611");
  });

  it("numbers by the month in India", () => {
    assert.equal(leadCodePeriod(new Date("2026-11-13T06:00:00Z")), "2611");
    // 30 Nov 20:00 UTC is already 1 Dec in India.
    assert.equal(leadCodePeriod(new Date("2026-11-30T20:00:00Z")), "2612");
    assert.equal(leadCodePeriod(new Date("2027-01-01T00:00:00+05:30")), "2701");
  });

  it("tells the segment from every enquiry type's ID", () => {
    for (const t of LEAD_TYPES) {
      const code = formatLeadCode(leadSegment(t), "2611", 7);
      assert.match(code, leadSegment(t) === "after_sales" ? /^VWB-AS-2611-0007$/ : /^VWB-S-2611-0007$/, t);
    }
    assert.equal(formatLeadCode(leadSegment("service"), "2611", 7), "VWB-AS-2611-0007");
    assert.equal(formatLeadCode(leadSegment("test_drive"), "2611", 7), "VWB-S-2611-0007");
    // Das WeltAuto pre-owned enquiries are numbered in the after-sales series.
    assert.equal(formatLeadCode(leadSegment("used_car"), "2612", 3), "VWB-AS-2612-0003");
  });
});

describe("old lead IDs", () => {
  it("recognises only the old format", () => {
    assert.ok(LEGACY_LEAD_CODE.test("VWB-2611-0007"));
    assert.ok(!LEGACY_LEAD_CODE.test("VWB-S-2611-0007"));
    assert.ok(!LEGACY_LEAD_CODE.test("VWB-AS-2611-0007"));
    assert.ok(!LEGACY_LEAD_CODE.test("VWB-RECEIVED"));
  });

  it("reads the counter and number of a new ID", () => {
    assert.deepEqual(parseLeadCode("VWB-S-2611-0017"), { key: "S-2611", n: 17 });
    assert.deepEqual(parseLeadCode("VWB-AS-2611-0001"), { key: "AS-2611", n: 1 });
    assert.equal(parseLeadCode("VWB-2611-0007"), null);
  });

  it("moves old leads after the IDs already issued, in the order they arrived", () => {
    // The nine November leads still on old IDs on 16 Nov 2026, oldest first, after VWB-S-…0017 and VWB-AS-…0001.
    const rows: LegacyLead[] = [
      { id: "a", code: "VWB-2611-0001", type: "service" },
      { id: "b", code: "VWB-2611-0002", type: "service" },
      { id: "c", code: "VWB-2611-0003", type: "service" },
      { id: "d", code: "VWB-2611-0004", type: "price_request" },
      { id: "e", code: "VWB-2611-0005", type: "service" },
      { id: "f", code: "VWB-2611-0008", type: "ev_enquiry" },
      { id: "g", code: "VWB-2611-0006", type: "offer" },
      { id: "h", code: "VWB-2611-0007", type: "service" },
      { id: "i", code: "VWB-2611-0010", type: "price_request" },
    ];
    const { moves, counters } = planLegacyLeadCodes(rows, new Map([["S-2611", 17], ["AS-2611", 1]]));
    assert.deepEqual(
      moves.map((m) => `${m.from} → ${m.to}`),
      [
        "VWB-2611-0001 → VWB-AS-2611-0002",
        "VWB-2611-0002 → VWB-AS-2611-0003",
        "VWB-2611-0003 → VWB-AS-2611-0004",
        "VWB-2611-0004 → VWB-S-2611-0018",
        "VWB-2611-0005 → VWB-AS-2611-0005",
        "VWB-2611-0008 → VWB-S-2611-0019",
        "VWB-2611-0006 → VWB-S-2611-0020",
        "VWB-2611-0007 → VWB-AS-2611-0006",
        "VWB-2611-0010 → VWB-S-2611-0021",
      ],
    );
    assert.equal(counters.get("S-2611"), 21);
    assert.equal(counters.get("AS-2611"), 6);
    // No new ID repeats one already issued or another move's.
    assert.equal(new Set(moves.map((m) => m.to)).size, moves.length);
  });

  it("keeps each month in its own series and starts a series that has no IDs yet", () => {
    const { moves } = planLegacyLeadCodes(
      [
        { id: "x", code: "VWB-2610-0042", type: "insurance" },
        { id: "y", code: "VWB-2610-0043", type: "test_drive" },
      ],
      new Map(),
    );
    assert.deepEqual(moves.map((m) => m.to), ["VWB-AS-2610-0001", "VWB-S-2610-0001"]);
  });

  it("leaves IDs that are already new alone", () => {
    assert.deepEqual(planLegacyLeadCodes([{ id: "z", code: "VWB-S-2611-0003", type: "test_drive" }], new Map()).moves, []);
  });
});
