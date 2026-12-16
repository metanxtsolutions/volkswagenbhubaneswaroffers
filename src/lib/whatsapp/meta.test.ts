import assert from "node:assert/strict";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { errorMessage, sendTemplate, whatsappApiHost } from "./meta";

// A local stand-in for the provider's API (a Meta partner or Meta itself): records each request and answers by recipient.
const seen: { url?: string; auth?: string; body: Record<string, unknown> }[] = [];
const server = createServer((req: IncomingMessage, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const body = JSON.parse(raw) as Record<string, unknown>;
    seen.push({ url: req.url, auth: req.headers.authorization, body });
    const reply = (status: number, data: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    if (body.to === "919000000002") return reply(400, { error: { code: 131026, message: "Message undeliverable" } });
    if (body.to === "919000000001") return reply(503, { error: { code: 131016, message: "Service unavailable" } });
    if (body.to === "919000000003") {
      return reply(403, { isValid: false, response: [{ status: "Forbidden", message: "API access is disabled for this account.", statusCode: 403 }] });
    }
    reply(200, { messaging_product: "whatsapp", messages: [{ id: "wamid.TEST1" }] });
  });
});

const message = { template: "vwb_test_drive_confirmation_v1", params: { customer_name: "Rahul Das", lead_id: "VWB-S-2611-0042" }, ref: "row-1" };

describe("sendTemplate through a provider URL", () => {
  before(async () => {
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    process.env.WHATSAPP_API_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
    process.env.WHATSAPP_ACCESS_TOKEN = "test-key";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "PHONE123";
  });
  after(() => server.close());

  it("posts a Cloud API template message with the provider key", async () => {
    const result = await sendTemplate({ to: "919437012345", ...message, buttonParam: "lead-uuid" });
    assert.deepEqual(result, { ok: true, messageId: "wamid.TEST1" });
    const req = seen.at(-1)!;
    assert.equal(req.url, "/v26.0/PHONE123/messages");
    assert.equal(req.auth, "Bearer test-key");
    assert.equal(req.body.type, "template");
    assert.equal(req.body.biz_opaque_callback_data, "row-1");
    assert.deepEqual(req.body.template, {
      name: "vwb_test_drive_confirmation_v1",
      language: { code: "en" },
      components: [
        { type: "body", parameters: [{ type: "text", parameter_name: "customer_name", text: "Rahul Das" }, { type: "text", parameter_name: "lead_id", text: "VWB-S-2611-0042" }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "lead-uuid" }] },
      ],
    });
  });

  it("sends values in the template's order when its variables are numbered", async () => {
    process.env.WHATSAPP_TEMPLATE_PARAMS = "positional";
    try {
      // Stored params come back from jsonb in its own key order, not the template's.
      const params = { lead_id: "VWB-S-2611-0042", vehicle: "Volkswagen Taigun", showroom: "Volkswagen Showroom, Pahal", customer_name: "Rahul Das" };
      await sendTemplate({ to: "919437012345", template: "vwb_test_drive_confirmation_v1", params, ref: "row-2" });
      const body = (seen.at(-1)!.body.template as { components: { parameters: unknown[] }[] }).components[0];
      assert.deepEqual(body.parameters, [
        { type: "text", text: "Rahul Das" },
        { type: "text", text: "Volkswagen Taigun" },
        { type: "text", text: "Volkswagen Showroom, Pahal" },
        { type: "text", text: "VWB-S-2611-0042" },
      ]);
    } finally {
      delete process.env.WHATSAPP_TEMPLATE_PARAMS;
    }
  });

  it("sends a service confirmation's variables in the template's body order", async () => {
    process.env.WHATSAPP_TEMPLATE_PARAMS = "positional";
    try {
      const params = { lead_id: "VWB-AS-2611-0010", service_type: "Periodic maintenance", workshop: "Volkswagen Service Centre, Bhanpur", vehicle: "Volkswagen Virtus", customer_name: "Priya Mohanty" };
      await sendTemplate({ to: "919437012345", template: "vwb_service_request_received_v1", params, ref: "row-3" });
      const template = seen.at(-1)!.body.template as { name: string; components: { parameters: unknown[] }[] };
      assert.equal(template.name, "vwb_service_request_received_v1");
      assert.deepEqual(
        template.components[0].parameters,
        ["Priya Mohanty", "Volkswagen Virtus", "Volkswagen Service Centre, Bhanpur", "Periodic maintenance", "VWB-AS-2611-0010"].map((text) => ({ type: "text", text })),
      );
    } finally {
      delete process.env.WHATSAPP_TEMPLATE_PARAMS;
    }
  });

  it("treats an undeliverable number as permanent and an outage as worth retrying", async () => {
    assert.deepEqual(await sendTemplate({ to: "919000000002", ...message }), { ok: false, code: "131026", error: "Message undeliverable", retryable: false });
    assert.deepEqual(await sendTemplate({ to: "919000000001", ...message }), { ok: false, code: "131016", error: "Service unavailable", retryable: true });
  });

  it("keeps the provider's own reason when it refuses a send", async () => {
    assert.deepEqual(await sendTemplate({ to: "919000000003", ...message }), {
      ok: false,
      code: "403",
      error: "API access is disabled for this account.",
      retryable: true,
    });
  });

  it("marks an unreachable API as uncertain, so the status webhook can settle it", async () => {
    process.env.WHATSAPP_API_URL = "http://127.0.0.1:9";
    const result = await sendTemplate({ to: "919437012345", ...message });
    assert.equal(result.ok, false);
    assert.ok(!result.ok && result.retryable && result.uncertain);
    assert.equal(whatsappApiHost(), "127.0.0.1:9");
  });
});

describe("errorMessage", () => {
  it("reads Meta's error, a provider's response list, plain text, and skips HTML", () => {
    assert.equal(errorMessage({ error: { message: "Invalid parameter", error_data: { details: "to is invalid" } } }), "Invalid parameter: to is invalid");
    assert.equal(errorMessage({ response: [{ status: "Forbidden", message: "API access is disabled for this account." }] }), "API access is disabled for this account.");
    assert.equal(errorMessage({ message: "Rate limited" }), "Rate limited");
    assert.equal(errorMessage("Bad gateway"), "Bad gateway");
    assert.equal(errorMessage("<html><body>502</body></html>"), undefined);
    assert.equal(errorMessage({}), undefined);
  });
});
