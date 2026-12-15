/**
 * Checks the WhatsApp API connection and lists the numbers on the account, so you can copy the phone number ID and
 * WhatsApp Business Account ID into WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_BUSINESS_ACCOUNT_ID. Sends nothing.
 *
 *   npm run whatsapp:check
 *
 * Needs WHATSAPP_ACCESS_TOKEN, and WHATSAPP_API_URL when going through a provider (Omnisutra: https://icpaas.in).
 * Tokens and secrets in the responses are hidden.
 */
import { config } from "dotenv";
import { redactSecrets as redact } from "../src/lib/whatsapp/redact";

config({ path: ".env.local" });
config();

const token = process.env.WHATSAPP_ACCESS_TOKEN;
const version = process.env.WHATSAPP_GRAPH_VERSION || "v26.0";
const base = (process.env.WHATSAPP_API_URL || "https://graph.facebook.com").replace(/\/$/, "");
const waba = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;

async function get(path: string) {
  const res = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
  const text = await res.text();
  let body: unknown = text.slice(0, 500);
  try {
    body = JSON.parse(text);
  } catch {}
  return { status: res.status, body: redact(body) };
}

async function main() {
  console.log(`API:          ${base} (${version})`);
  console.log(`Token:        ${token ? "set" : "MISSING (WHATSAPP_ACCESS_TOKEN)"}`);
  console.log(`Phone ID:     ${process.env.WHATSAPP_PHONE_NUMBER_ID || "not set yet"}`);
  console.log(`Account ID:   ${waba || "not set yet"}`);
  console.log(`Webhook:      ${process.env.WHATSAPP_WEBHOOK_TOKEN ? "provider token set" : process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ? "Meta app secrets set" : "not set"}`);
  if (!token) process.exit(1);

  const isMeta = base.includes("graph.facebook.com");
  if (!isMeta) {
    const balance = await get("/api/v1/user/balance");
    console.log(`\nWallet balance (HTTP ${balance.status}):`, JSON.stringify(balance.body, null, 2));
    const channels = await get(`/${version}/channels`);
    console.log(`\nChannels (HTTP ${channels.status}):`, JSON.stringify(channels.body, null, 2));
  } else if (waba) {
    const numbers = await get(`/${version}/${waba}/phone_numbers?fields=id,display_phone_number,verified_name,quality_rating`);
    console.log(`\nPhone numbers (HTTP ${numbers.status}):`, JSON.stringify(numbers.body, null, 2));
  } else {
    console.log("\nSet WHATSAPP_BUSINESS_ACCOUNT_ID to list the account's phone numbers.");
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
