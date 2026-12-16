/**
 * Lists the WhatsApp message templates and their Meta review status, and submits any that are missing.
 *
 *   npm run whatsapp:templates              show each template's status on the WhatsApp Business Account
 *   npm run whatsapp:templates -- --submit  also submit templates that are not on the account yet
 *   npm run whatsapp:templates -- --print   print each template's text, to type into a provider's template builder
 *
 * With WHATSAPP_TEMPLATE_PARAMS=positional the bodies use {{1}}, {{2}}… in the order the site sends them.
 * Needs WHATSAPP_ACCESS_TOKEN, WHATSAPP_BUSINESS_ACCOUNT_ID and NEXT_PUBLIC_SITE_URL, plus WHATSAPP_API_URL when
 * going through a Meta Business Partner (its API host). The site URL is baked into the team alerts'
 * "Open lead" button, so submit once the live domain (https://volkswagenbhubaneswaroffers.in) is set.
 */
import { config } from "dotenv";
import { DEFAULT_SITE } from "../src/lib/settings-types";
import { TEMPLATE_LANGUAGE, positionalBody, templateCreatePayload, templateDefinitions, templateParamFormat, templateVariables, type TemplateDefinition } from "../src/lib/whatsapp/templates";

config({ path: ".env.local" });
config();

const token = process.env.WHATSAPP_ACCESS_TOKEN;
const waba = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
const version = process.env.WHATSAPP_GRAPH_VERSION || "v26.0";
const base = (process.env.WHATSAPP_API_URL || "https://graph.facebook.com").replace(/\/$/, "");
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");

async function graph(path: string, init?: RequestInit) {
  const res = await fetch(`${base}/${version}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init?.headers },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; error_user_msg?: string } } & Record<string, unknown>;
  if (!res.ok) throw new Error(data.error?.error_user_msg || data.error?.message || `HTTP ${res.status}`);
  return data;
}

/** One template as it is typed into a builder: body, samples in order, footer and buttons. */
function print(t: TemplateDefinition) {
  const positional = templateParamFormat() === "positional";
  const names = templateVariables(t.body);
  console.log(`=== ${t.name} (Utility, English)\n\n${positional ? positionalBody(t.body) : t.body}\n`);
  names.forEach((n, i) => console.log(`  ${positional ? `{{${i + 1}}}` : `{{${n}}}`} ${n}: ${t.examples[n]}`));
  if (t.footer) console.log(`\nFooter: ${t.footer}`);
  for (const b of t.buttons) console.log(`Button: ${b.type} "${b.text}" ${b.type === "URL" ? `${b.url} (sample ${b.example})` : b.phone_number}`);
  console.log();
}

async function main() {
  if (!/^https:\/\//.test(siteUrl)) throw new Error("Set NEXT_PUBLIC_SITE_URL to the live https:// address first.");
  if (siteUrl.includes("vercel.app")) console.warn(`! NEXT_PUBLIC_SITE_URL is ${siteUrl}; team alert buttons will link there, not to the live domain.`);

  const defs = templateDefinitions({
    salesPhone: DEFAULT_SITE.salesPhone,
    servicePhone: DEFAULT_SITE.servicePhone,
    siteUrl,
  });
  if (process.argv.includes("--print")) return defs.forEach(print);
  if (!token || !waba) throw new Error("Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_BUSINESS_ACCOUNT_ID first.");
  const existing = (await graph(`${waba}/message_templates?fields=name,status,category,language,rejected_reason&limit=200`)) as {
    data?: { name: string; status: string; category: string; language: string; rejected_reason?: string }[];
  };
  const submit = process.argv.includes("--submit");

  for (const t of defs) {
    const found = existing.data?.find((e) => e.name === t.name && e.language === TEMPLATE_LANGUAGE);
    if (found) {
      const note = found.rejected_reason && found.rejected_reason !== "NONE" ? ` (${found.rejected_reason})` : "";
      console.log(`${found.status.padEnd(9)} ${t.name} [${found.category}]${note}`);
      continue;
    }
    if (!submit) {
      console.log(`MISSING   ${t.name} (run with --submit to send it for review)`);
      continue;
    }
    const created = (await graph(`${waba}/message_templates`, { method: "POST", body: JSON.stringify(templateCreatePayload(t)) })) as { status?: string; category?: string };
    console.log(`${String(created.status ?? "SUBMITTED").padEnd(9)} ${t.name} [${created.category ?? "UTILITY"}] submitted`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
