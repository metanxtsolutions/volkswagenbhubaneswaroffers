import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { signMetaBody, verifyMetaSignature, verifyWebhookToken } from "./signature";

describe("verifyMetaSignature", () => {
  const body = JSON.stringify({ object: "whatsapp_business_account", entry: [{ changes: [] }] });
  const secret = "test-app-secret";

  it("accepts a body signed with the app secret", () => {
    assert.equal(verifyMetaSignature(body, signMetaBody(body, secret), secret), true);
  });
  it("rejects a changed body, a wrong secret or a missing header", () => {
    assert.equal(verifyMetaSignature(body + " ", signMetaBody(body, secret), secret), false);
    assert.equal(verifyMetaSignature(body, signMetaBody(body, "other"), secret), false);
    assert.equal(verifyMetaSignature(body, null, secret), false);
    assert.equal(verifyMetaSignature(body, "sha1=abc", secret), false);
  });
  it("rejects everything when no app secret is configured", () => {
    assert.equal(verifyMetaSignature(body, signMetaBody(body, ""), ""), false);
  });
});

describe("verifyWebhookToken", () => {
  const token = "a".repeat(64);

  it("accepts the token as a Bearer header or an x-api-key header", () => {
    assert.equal(verifyWebhookToken({ authorization: `Bearer ${token}`, apiKey: null }, token), true);
    assert.equal(verifyWebhookToken({ authorization: null, apiKey: token }, token), true);
  });
  it("rejects a wrong, partial or missing token", () => {
    assert.equal(verifyWebhookToken({ authorization: `Bearer ${"b".repeat(64)}`, apiKey: null }, token), false);
    assert.equal(verifyWebhookToken({ authorization: `Bearer ${token.slice(1)}`, apiKey: null }, token), false);
    assert.equal(verifyWebhookToken({ authorization: null, apiKey: null }, token), false);
  });
  it("rejects everything when no token is configured", () => {
    assert.equal(verifyWebhookToken({ authorization: "Bearer ", apiKey: "" }, ""), false);
  });
});
