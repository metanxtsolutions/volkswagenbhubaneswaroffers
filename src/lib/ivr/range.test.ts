import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { daysAgo, reportChunks, syncStart } from "./range";

const now = new Date("2026-12-10T09:30:00Z"); // 3 pm in India

describe("reportChunks", () => {
  it("covers 1 Oct to today in back-to-back months, oldest first", () => {
    assert.deepEqual(reportChunks(new Date("2026-10-01T00:00:00+05:30"), now), [
      ["2026-10-01", "2026-10-31"],
      ["2026-11-01", "2026-12-01"],
      ["2026-12-02", "2026-12-10"],
    ]);
  });

  it("is one day for a sync of today", () => {
    assert.deepEqual(reportChunks(daysAgo(1, now), now), [["2026-12-10", "2026-12-10"]]);
  });

  it("uses India dates, not UTC: 1 am in India is still that day", () => {
    assert.deepEqual(reportChunks(new Date("2026-12-09T19:45:00Z"), now), [["2026-12-10", "2026-12-10"]]);
  });

  it("splits into the chunk size asked for", () => {
    assert.deepEqual(reportChunks(new Date("2026-12-01T10:00:00+05:30"), now, 4), [
      ["2026-12-01", "2026-12-04"],
      ["2026-12-05", "2026-12-08"],
      ["2026-12-09", "2026-12-10"],
    ]);
  });

  it("is empty when the start is after the end", () => {
    assert.deepEqual(reportChunks(new Date("2026-12-11T10:00:00+05:30"), now), []);
  });
});

describe("syncStart", () => {
  it("starts at midnight India time on the day given", () => {
    assert.equal(syncStart("2026-10-01", now).toISOString(), "2026-09-30T18:30:00.000Z");
  });

  it("never starts in the future", () => {
    assert.equal(syncStart("2027-01-05", now).getTime(), now.getTime());
  });

  it("reaches back a year at most", () => {
    assert.equal(syncStart("2020-01-01", now).toISOString(), "2025-12-09T18:30:00.000Z");
  });

  it("treats a malformed date as today", () => {
    assert.equal(syncStart("1 Oct", now).getTime(), now.getTime());
  });
});
