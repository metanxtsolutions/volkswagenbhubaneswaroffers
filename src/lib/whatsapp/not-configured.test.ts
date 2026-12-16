import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

/*
 * WhatsApp, IVR and Meta lead ads stay in the code but are not set up for Volkswagen Bhubaneswar yet. With their
 * environment variables missing, every entry point must report "not set up" and never throw, so a lead always saves.
 */

const VARS = [
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_BUSINESS_ACCOUNT_ID",
  "WHATSAPP_API_URL",
  "IVR_API_URL",
  "IVR_SALES_API_KEY",
  "IVR_SERVICE_API_KEY",
  "META_LEADS_ACCESS_TOKEN",
  "META_LEADS_PAGE_ID",
];

before(() => {
  for (const v of VARS) delete process.env[v];
  // The modules below import the database client, which needs a URL to load; no query is ever run here.
  process.env.DATABASE_URL ??= "postgres://test@localhost:1/none";
});

describe("integrations that are not configured", () => {
  it("WhatsApp: no config, admin requests answer with a reason instead of throwing", async () => {
    const { apiRequest, whatsappConfig } = await import("./meta");
    assert.equal(whatsappConfig(), null);
    const r = await apiRequest("/v26.0/me");
    assert.equal(r.ok, false);
    assert.match(JSON.stringify(r.data), /WHATSAPP_ACCESS_TOKEN is not set/);
  });

  it("WhatsApp: a new lead queues no messages, even with alerts switched on in the admin", async () => {
    const { queueLeadNotifications } = await import("./outbox");
    const { DEFAULT_WHATSAPP } = await import("@/lib/settings-types");
    // Any use of the transaction would throw: nothing may be read or written while WhatsApp is not set up.
    const tx = new Proxy({}, { get: () => { throw new Error("transaction used"); } }) as never;
    const lead = { id: "l1", phone: "9437012345", enquiryType: "test_drive", vehicleSlug: null } as never;
    assert.equal(await queueLeadNotifications(tx, lead, { ...DEFAULT_WHATSAPP, enabled: true, salesRecipients: ["9437012345"] }), 0);
    assert.equal(await queueLeadNotifications(tx, lead, DEFAULT_WHATSAPP), 0);
  });

  it("IVR: neither line is connected and requests say it is not set up", async () => {
    const { ivrApiHost, ivrConfigured, ivrRequest, fetchCallReport } = await import("@/lib/ivr/omni");
    assert.equal(ivrApiHost(), null);
    assert.equal(ivrConfigured("sales"), false);
    assert.equal(ivrConfigured("service"), false);
    const r = await ivrRequest("sales", "/api/v1/user/balance");
    assert.equal(r.ok, false);
    assert.match(JSON.stringify(r.data), /Not set up yet/);
    const report = await fetchCallReport("service", new Date(), new Date());
    assert.equal(report.ok, false);
  });

  it("IVR: a key without the provider host still counts as not connected", async () => {
    const { ivrConfigured, ivrRequest } = await import("@/lib/ivr/omni");
    process.env.IVR_SALES_API_KEY = "key";
    try {
      assert.equal(ivrConfigured("sales"), false);
      const r = await ivrRequest("sales", "/api/v1/user/balance");
      assert.match(JSON.stringify(r.data), /IVR_API_URL is not set/);
    } finally {
      delete process.env.IVR_SALES_API_KEY;
    }
  });

  it("Meta lead ads: no config and nothing to sync", async () => {
    const { metaLeadsConfig, syncMetaLeads } = await import("@/lib/leads/meta-leads");
    assert.equal(metaLeadsConfig(), null);
    const r = await syncMetaLeads();
    assert.deepEqual(r, { ok: true, configured: false, forms: 0, checked: 0, created: [], errors: [] });
  });
});
