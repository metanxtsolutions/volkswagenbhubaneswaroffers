import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compactAttribution, MAX_SUBMITTED_CHARS, MAX_TOUCHES, parseSubmittedAttribution, readStored, updateAttribution } from "./attribution";

const SITE = "https://volkswagenbhubaneswaroffers.in";
const DAY = 864e5;
const t0 = Date.parse("2026-11-01T10:00:00Z");

describe("updateAttribution", () => {
  it("records an ad click as the first and last touch, with every tag", () => {
    const s = updateAttribution(
      null,
      `${SITE}/cars/volkswagen-taigun?utm_source=ig&utm_medium=paid_social&utm_campaign=meta_testdrive_taigun_prospecting_bhubaneswar_2026-11&utm_id=1202&utm_term=broad-25-45&utm_content=reel-01&ad_group=1203&ad_id=1204&placement=Instagram_Reels&fbclid=abc`,
      "",
      t0,
    );
    assert.equal(s.visits, 1);
    assert.equal(s.touches.length, 1);
    assert.equal(s.first.utm_campaign, "meta_testdrive_taigun_prospecting_bhubaneswar_2026-11");
    assert.equal(s.last.placement, "Instagram_Reels");
    assert.equal(s.last.ad_id, "1204");
    assert.equal(s.last.landing_page?.startsWith("/cars/volkswagen-taigun?"), true);
  });

  it("keeps the touch that brought the visitor when they come back directly", () => {
    const ad = updateAttribution(null, `${SITE}/?gclid=g1&utm_source=google&utm_medium=cpc&utm_campaign=c1`, "https://www.google.com/", t0);
    const back = updateAttribution(ad, `${SITE}/offers`, "", t0 + 2 * DAY);
    assert.equal(back.last.gclid, "g1");
    assert.equal(back.touches.length, 1);
    assert.equal(back.visits, 2);
  });

  it("does not count internal navigation or a reload as a new touch or visit", () => {
    const ad = updateAttribution(null, `${SITE}/?utm_source=fb&utm_medium=paid_social&utm_campaign=c1`, "https://l.facebook.com/", t0);
    const internal = updateAttribution(ad, `${SITE}/test-drive`, `${SITE}/`, t0 + 60_000);
    const reload = updateAttribution(internal, `${SITE}/?utm_source=fb&utm_medium=paid_social&utm_campaign=c1`, "https://l.facebook.com/", t0 + 120_000);
    assert.equal(reload.touches.length, 1);
    assert.equal(reload.visits, 1);
  });

  it("builds a journey across touches, newest last, capped at the touch limit", () => {
    let s = updateAttribution(null, `${SITE}/?utm_source=ig&utm_medium=paid_social&utm_campaign=meta1`, "", t0);
    s = updateAttribution(s, `${SITE}/cars`, "https://www.google.com/", t0 + DAY);
    s = updateAttribution(s, `${SITE}/?gclid=g2&utm_campaign=google1&utm_source=google&utm_medium=cpc`, "https://www.google.com/", t0 + 2 * DAY);
    assert.deepEqual(
      s.touches.map((t) => t.utm_campaign ?? t.referrer),
      ["meta1", "https://www.google.com/", "google1"],
    );
    assert.equal(s.first.utm_campaign, "meta1");
    assert.equal(s.last.utm_campaign, "google1");
    for (let i = 0; i < 15; i++) s = updateAttribution(s, `${SITE}/?utm_source=x&utm_campaign=n${i}`, "", t0 + (3 + i) * DAY);
    assert.equal(s.touches.length, MAX_TOUCHES);
    assert.equal(s.first.utm_campaign, "meta1");
  });

  it("starts again after 90 days without a visit", () => {
    const old = updateAttribution(null, `${SITE}/?utm_source=ig&utm_medium=paid_social&utm_campaign=meta1`, "", t0);
    const kept = updateAttribution(old, `${SITE}/`, "", t0 + 80 * DAY);
    assert.equal(kept.first.utm_campaign, "meta1");
    const fresh = updateAttribution(kept, `${SITE}/`, "", t0 + 80 * DAY + 91 * DAY);
    assert.equal(fresh.first.utm_campaign, undefined);
    assert.equal(fresh.visits, 1);
  });

  it("treats the www host as the same site", () => {
    const s = updateAttribution(null, "https://volkswagenbhubaneswaroffers.in/cars", "https://www.volkswagenbhubaneswaroffers.in/", t0);
    assert.equal(s.first.referrer, undefined);
  });
});

describe("readStored", () => {
  it("upgrades the first stored version", () => {
    const v1 = { first: { referrer: "https://www.google.com/", landing_page: "/" }, last: { utm_source: "gbp", utm_medium: "organic" }, ts: t0 };
    const s = readStored(v1, t0 + DAY);
    assert.equal(s?.touches.length, 2);
    assert.equal(s?.last.utm_source, "gbp");
    assert.equal(readStored(v1, t0 + 100 * DAY), null);
  });

  it("drops unknown keys and non-string values", () => {
    const s = readStored({ first: { utm_source: "x", evil: "y", utm_medium: 5 }, last: null, touches: [{ utm_source: "x" }, "bad"], seen: t0, visits: 3 }, t0);
    assert.deepEqual(s?.first, { utm_source: "x" });
    assert.equal(s?.touches.length, 1);
    assert.equal(s?.visits, 3);
  });
});

describe("parseSubmittedAttribution", () => {
  it("returns empty attribution for missing or malformed input", () => {
    assert.deepEqual(parseSubmittedAttribution(""), { first: null, last: {}, touches: [], visits: 0 });
    assert.deepEqual(parseSubmittedAttribution("{not json"), { first: null, last: {}, touches: [], visits: 0 });
    assert.deepEqual(parseSubmittedAttribution('{"first":{"utm_source":"x"}}'), { first: null, last: {}, touches: [], visits: 0 });
  });

  it("reads what the browser stored", () => {
    const s = updateAttribution(null, `${SITE}/?utm_source=google&utm_medium=cpc&utm_campaign=c&gclid=g`, "", t0);
    const parsed = parseSubmittedAttribution(JSON.stringify(s));
    assert.equal(parsed.last.gclid, "g");
    assert.equal(parsed.touches.length, 1);
    assert.equal(parsed.visits, 1);
  });
});

describe("compactAttribution", () => {
  it("drops middle touches until the payload fits", () => {
    let s = updateAttribution(null, `${SITE}/?utm_source=first&utm_campaign=${"a".repeat(190)}`, "", t0);
    for (let i = 0; i < 9; i++) {
      const long = Object.fromEntries(["utm_term", "utm_content", "placement", "ad_group", "ad_id", "fbclid", "utm_id"].map((k) => [k, `${i}${"x".repeat(199)}`]));
      s = updateAttribution(s, `${SITE}/?utm_source=s${i}&${new URLSearchParams(long)}`, "", t0 + (i + 1) * DAY);
    }
    const json = JSON.stringify(s);
    assert.ok(json.length > MAX_SUBMITTED_CHARS);
    const out = compactAttribution(json);
    assert.ok(out.length <= MAX_SUBMITTED_CHARS);
    const parsed = parseSubmittedAttribution(out);
    assert.equal(parsed.first?.utm_source, "first");
    assert.equal(parsed.last.utm_source, "s8");
    assert.equal(parsed.touches.at(-1)?.utm_source, "s8");
  });
});
