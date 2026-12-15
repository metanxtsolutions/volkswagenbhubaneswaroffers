import assert from "node:assert/strict";
import { test } from "node:test";
import { LEAD_STATUSES } from "../../db/schema";
import { addDays, followUpState, istToday, remarkOf, SEGMENT_STATUSES, STATUS_LABELS, STATUS_TONES, statusLabel } from "./status";

test("each team's list matches its sheet, and every status has a label and colour", () => {
  assert.deepEqual(SEGMENT_STATUSES.after_sales.map((s) => statusLabel(s, "after_sales")), [
    "New",
    "Contacted",
    "Follow-up",
    "Booked",
    "Serviced",
    "Not reachable",
    "Not interested",
    "Complaint",
    "Closed",
  ]);
  assert.ok(SEGMENT_STATUSES.sales.includes("lost_to_competitor"));
  assert.ok(!SEGMENT_STATUSES.sales.includes("complaint"));
  for (const s of LEAD_STATUSES) {
    assert.ok(STATUS_LABELS[s], s);
    assert.ok(STATUS_TONES[s], s);
  }
});

test("converted reads Delivered for sales and Serviced for after-sales", () => {
  assert.equal(statusLabel("converted", "sales"), "Delivered");
  assert.equal(statusLabel("converted", "after_sales"), "Serviced");
  assert.equal(statusLabel("converted"), "Delivered / serviced");
  assert.equal(statusLabel("lost", "sales"), "Not interested");
});

test("IST day and day arithmetic", () => {
  assert.equal(istToday(new Date("2026-12-10T19:00:00Z")), "2026-12-11"); // 00:30 IST next day
  assert.equal(istToday(new Date("2026-12-10T18:00:00Z")), "2026-12-10"); // 23:30 IST
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("follow-up state", () => {
  assert.equal(followUpState("2026-12-10", "follow_up", "2026-12-11"), "overdue");
  assert.equal(followUpState("2026-12-11", "booked", "2026-12-11"), "today");
  assert.equal(followUpState("2026-12-12", "new", "2026-12-11"), "upcoming");
  assert.equal(followUpState("2026-12-10", "closed", "2026-12-11"), null);
  assert.equal(followUpState(null, "new", "2026-12-11"), null);
});

test("remarks from new and old history entries", () => {
  assert.equal(remarkOf({ action: "Remark", remark: "Ringing" }), "Ringing");
  assert.equal(remarkOf({ action: "Note: Call cut" }), "Call cut");
  assert.equal(remarkOf({ action: "Status: new → booked" }), null);
});
