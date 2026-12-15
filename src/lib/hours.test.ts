import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openingHoursSpecification, parseDays, parseHours } from "./hours";

describe("parseDays", () => {
  it("reads ranges, lists and single days", () => {
    assert.deepEqual(parseDays("Monday to Sunday"), ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
    assert.deepEqual(parseDays("Mon–Sat"), ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    assert.deepEqual(parseDays("Mon, Wed & Fri"), ["Monday", "Wednesday", "Friday"]);
    assert.deepEqual(parseDays("Sunday"), ["Sunday"]);
    assert.equal(parseDays("Daily")?.length, 7);
  });

  it("gives up on text it cannot read", () => {
    assert.equal(parseDays("Public holidays"), null);
    assert.equal(parseDays(""), null);
  });
});

describe("parseHours", () => {
  it("converts 12-hour and 24-hour times", () => {
    assert.deepEqual(parseHours("9:30 AM – 6:30 PM"), { opens: "09:30", closes: "18:30" });
    assert.deepEqual(parseHours("10 am to 7 pm"), { opens: "10:00", closes: "19:00" });
    assert.deepEqual(parseHours("09:00-18:00"), { opens: "09:00", closes: "18:00" });
  });

  it("returns null for closed days", () => {
    assert.equal(parseHours("Closed"), null);
  });
});

describe("openingHoursSpecification", () => {
  it("builds schema.org rows and drops unreadable ones", () => {
    const spec = openingHoursSpecification([
      { days: "Monday to Saturday", hours: "9:30 AM – 6:30 PM" },
      { days: "Sunday", hours: "Closed" },
    ]);
    assert.equal(spec.length, 1);
    assert.equal(spec[0].dayOfWeek.length, 6);
    assert.equal(spec[0].opens, "09:30");
  });
});
