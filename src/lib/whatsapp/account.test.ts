import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { DEFAULT_SITE } from "@/lib/settings-types";
import { checkConnection, submitTemplate, templateStatus } from "./account";

// Stand-in for a Meta partner's account endpoints (wallet balance and channels). One template is already approved; created ones become PENDING.
const created: Record<string, unknown>[] = [];
const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const reply = (status: number, data: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    if (req.headers.authorization !== "Bearer test-key") return reply(401, { error: { code: 190, message: "Invalid API key" } });
    if (req.url === "/api/v1/user/balance") return reply(200, { balance: 1250.5, currency: "INR" });
    if (req.url === "/v26.0/channels") return reply(200, { data: [{ phoneNumberId: "1516199134899365", wabaId: "1174492811702690", accessToken: "EAAG".padEnd(60, "x") }] });
    if (req.url?.startsWith("/v26.0/1174492811702690/message_templates")) {
      if (req.method === "POST") {
        const body = JSON.parse(raw) as Record<string, unknown>;
        created.push(body);
        return reply(200, { id: "tpl1", status: "PENDING", category: "UTILITY" });
      }
      return reply(200, {
        data: [
          { name: "vwb_test_drive_confirmation_v1", status: "APPROVED", category: "UTILITY", language: "en" },
          ...created.map((c) => ({ name: c.name, status: "PENDING", category: "UTILITY", language: "en" })),
        ],
      });
    }
    reply(404, { error: { message: "not found" } });
  });
});

describe("WhatsApp account checks (Meta partner API)", () => {
  before(async () => {
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    Object.assign(process.env, {
      WHATSAPP_API_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      WHATSAPP_ACCESS_TOKEN: "test-key",
      WHATSAPP_PHONE_NUMBER_ID: "1516199134899365",
      WHATSAPP_BUSINESS_ACCOUNT_ID: "1174492811702690",
      NEXT_PUBLIC_SITE_URL: "https://volkswagenbhubaneswaroffers.in",
    });
  });
  after(() => server.close());

  it("confirms the key, wallet and number, and hides secrets in the details", async () => {
    const r = await checkConnection();
    assert.deepEqual(
      r.checks.map((c) => [c.label, c.ok]),
      [["API key", true], ["Phone number ID", true], ["WhatsApp account ID", true], ["Wallet balance", true], ["Number on the account", true]],
    );
    assert.match(r.checks[3].detail, /1250\.5/);
    assert.ok(!JSON.stringify(r.details).includes("EAAG"), "access token must be hidden");
  });

  it("reports a rejected key clearly", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "wrong-key";
    const r = await checkConnection();
    assert.equal(r.checks.find((c) => c.label === "Wallet balance")?.ok, false);
    assert.match(r.checks.find((c) => c.label === "Wallet balance")!.detail, /HTTP 401 \(190\): Invalid API key/);
    process.env.WHATSAPP_ACCESS_TOKEN = "test-key";
  });

  it("lists template status and submits a missing one as a named utility template", async () => {
    const before = await templateStatus(DEFAULT_SITE);
    assert.equal(before.ok, true);
    assert.deepEqual(
      before.rows.map((r) => [r.name, r.status]),
      [
        ["vwb_test_drive_confirmation_v1", "APPROVED"],
        ["vwb_service_request_received_v1", "MISSING"],
        ["vwb_team_test_drive_v1", "MISSING"],
        ["vwb_team_service_v1", "MISSING"],
        ["vwb_enquiry_received_v1", "MISSING"],
        ["vwb_team_enquiry_v1", "MISSING"],
        ["vwb_team_missed_call_v1", "MISSING"],
      ],
    );

    const submitted = await submitTemplate(DEFAULT_SITE, "vwb_team_service_v1");
    assert.deepEqual(submitted, { ok: true, message: "Submitted: PENDING" });
    const sent = created.at(-1) as { category: string; parameter_format: string; components: { type: string; buttons?: { url?: string }[] }[] };
    assert.equal(sent.category, "UTILITY");
    assert.equal(sent.parameter_format, "NAMED");
    assert.equal(sent.components.find((c) => c.type === "BUTTONS")?.buttons?.[0].url, "https://volkswagenbhubaneswaroffers.in/admin/leads/{{1}}");

    const afterwards = await templateStatus(DEFAULT_SITE);
    assert.equal(afterwards.rows.find((r) => r.name === "vwb_team_service_v1")?.status, "PENDING");
  });
});
