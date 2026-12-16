import { createHmac, timingSafeEqual } from "node:crypto";

/** Checks Meta's X-Hub-Signature-256 header (HMAC-SHA256 of the raw request body with the app secret). */
export function verifyMetaSignature(rawBody: string, header: string | null, appSecret: string) {
  if (!header?.startsWith("sha256=") || !appSecret) return false;
  const given = Buffer.from(header.slice(7), "hex");
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Checks a provider's shared webhook token, sent as "Authorization: Bearer <token>" or an "x-api-key" header
 * (the two authorization options partner APIs offer). Constant-time, and never passes without a configured token.
 */
export function verifyWebhookToken(headers: { authorization: string | null; apiKey: string | null }, token: string) {
  if (!token) return false;
  const given = headers.authorization?.replace(/^Bearer\s+/i, "") ?? headers.apiKey ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signMetaBody(rawBody: string, appSecret: string) {
  return `sha256=${createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex")}`;
}
