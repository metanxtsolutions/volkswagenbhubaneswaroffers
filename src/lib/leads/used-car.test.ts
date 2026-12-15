import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEAD_TYPE_LABELS } from "@/lib/format";
import { SPAM_TRAP_CODE, usedCarSummary, usedCarYears, USED_CAR_INTENTS, withDetails } from "./options";
import { leadInputSchema } from "./schema";
import { leadSegment } from "./segment";

const base = { name: "Rahul Das", phone: "9437012345", consent: "on" } as const;

describe("Das WeltAuto (used_car) enquiries", () => {
  it("are labelled and filed under after-sales", () => {
    assert.equal(LEAD_TYPE_LABELS.used_car, "Das WeltAuto (pre-owned)");
    assert.equal(leadSegment("used_car"), "after_sales");
  });

  it("summarise a sell enquiry as the car's model and year", () => {
    assert.deepEqual(usedCarSummary({ intent: "sell", carModel: " Honda City ", carYear: "2019" }), {
      serviceType: "Das WeltAuto: sell my car (valuation)",
      details: "Car to sell: Honda City, 2019",
    });
    assert.deepEqual(usedCarSummary({ intent: "sell", carModel: "Polo" }), { serviceType: "Das WeltAuto: sell my car (valuation)", details: "Car to sell: Polo" });
  });

  it("summarise a buy enquiry as budget and preferred model", () => {
    assert.deepEqual(usedCarSummary({ intent: "buy", budget: "Rs 5 to 8 Lakh", carModel: "Polo" }), {
      serviceType: "Das WeltAuto: buy a pre-owned car",
      details: "Budget: Rs 5 to 8 Lakh · Preferred model: Polo",
    });
    assert.deepEqual(usedCarSummary({ intent: "buy" }), { serviceType: "Das WeltAuto: buy a pre-owned car", details: null });
  });

  it("ignore an unknown intent", () => {
    assert.deepEqual(usedCarSummary({ intent: "lease", carModel: "Polo" }), { serviceType: null, details: null });
  });

  it("put the details line above the visitor's message", () => {
    assert.equal(withDetails("Car to sell: Polo, 2018", "Single owner"), "Car to sell: Polo, 2018\nSingle owner");
    assert.equal(withDetails(null, "  "), null);
    assert.equal(withDetails("Budget: Under Rs 5 Lakh", undefined), "Budget: Under Rs 5 Lakh");
  });

  it("offer the last 20 model years, newest first", () => {
    const years = usedCarYears(new Date("2026-12-15T00:00:00Z"));
    assert.equal(years.length, 20);
    assert.equal(years[0], "2026");
    assert.equal(years.at(-1), "2007");
    assert.deepEqual(USED_CAR_INTENTS.map((i) => i.value), ["buy", "sell"]);
  });

  it("require buy or sell, and the car's model to sell", () => {
    const missing = leadInputSchema.safeParse({ ...base, enquiryType: "used_car" });
    assert.ok(!missing.success);
    assert.deepEqual(missing.error.issues.map((i) => i.path[0]), ["usedCarIntent"]);

    const sellNoModel = leadInputSchema.safeParse({ ...base, enquiryType: "used_car", usedCarIntent: "sell" });
    assert.ok(!sellNoModel.success);
    assert.deepEqual(sellNoModel.error.issues.map((i) => i.path[0]), ["carModel"]);

    const badYear = leadInputSchema.safeParse({ ...base, enquiryType: "used_car", usedCarIntent: "sell", carModel: "Polo", carYear: "19" });
    assert.ok(!badYear.success);
    assert.deepEqual(badYear.error.issues.map((i) => i.path[0]), ["carYear"]);

    const sell = leadInputSchema.safeParse({ ...base, enquiryType: "used_car", usedCarIntent: "sell", carModel: "Polo", carYear: "2018" });
    assert.ok(sell.success);
    const buy = leadInputSchema.safeParse({ ...base, enquiryType: "used_car", usedCarIntent: "buy", budget: "Rs 5 to 8 Lakh" });
    assert.ok(buy.success);
  });

  it("leave other enquiry types unaffected by the pre-owned fields", () => {
    assert.ok(leadInputSchema.safeParse({ ...base, enquiryType: "callback" }).success);
  });
});

describe("spam trap reference", () => {
  it("uses the dealership's lead prefix and never looks like a real Lead ID", () => {
    assert.equal(SPAM_TRAP_CODE, "VWB-RECEIVED");
  });
});
