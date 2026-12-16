"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { updateAttribution } from "@/lib/attribution";
import { touchLabel } from "@/lib/leads/channel";
import {
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_OBJECTIVES,
  campaignName,
  exampleClick,
  googleFinalUrlSuffix,
  LINK_PRESETS,
  META_URL_PARAMETERS,
  modelPart,
  slugPart,
  taggedUrl,
  type BuilderPlatform,
} from "@/lib/marketing/utm";
import { cn } from "@/lib/utils";

type Mode = BuilderPlatform | "other";
type Page = { path: string; label: string; group: string };

const input = "block w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-vw-cyan";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function CopyField({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the text can still be selected */
    }
  };
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-ink/80">{label}</span>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold hover:border-ink/30">
          {copied ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <code className="block rounded-lg bg-mist px-3 py-2.5 font-mono text-xs leading-5 break-all select-all">{value}</code>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted">
      {items.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ol>
  );
}

export function UtmBuilder({ siteUrl, vehicles, pages, defaultMonth }: { siteUrl: string; vehicles: { slug: string; name: string }[]; pages: Page[]; defaultMonth: string }) {
  const [mode, setMode] = useState<Mode>("meta_ads");
  const [objective, setObjective] = useState<string>("testdrive");
  const [model, setModel] = useState("");
  const [audiences, setAudiences] = useState<Record<BuilderPlatform, string>>({ google_ads: "model", meta_ads: "prospecting" });
  const [area, setArea] = useState("bhubaneswar");
  const [month, setMonth] = useState(defaultMonth);
  const [extra, setExtra] = useState("");
  const [path, setPath] = useState("/test-drive");
  const [preset, setPreset] = useState<string>("whatsapp");
  const [source, setSource] = useState<string>("whatsapp");
  const [medium, setMedium] = useState<string>("broadcast");
  const [campaign, setCampaign] = useState("");
  const [content, setContent] = useState("");

  const landing = `${siteUrl}${path}`;
  const platform = mode === "other" ? null : mode;
  const name = platform ? campaignName({ platform, objective, model: model && modelPart(model), audience: audiences[platform], area, month, extra }) : "";
  const other = {
    utm_source: slugPart(source),
    utm_medium: slugPart(medium),
    utm_campaign: slugPart(campaign),
    utm_content: slugPart(content),
  };
  const otherUrl = taggedUrl(landing, other);

  const previewUrl = platform ? exampleClick(platform, landing, name) : otherUrl;
  // Classified exactly as a real arrival would be; the timestamp doesn't affect the label.
  const preview = { url: previewUrl, label: touchLabel(updateAttribution(null, previewUrl, platform === "google_ads" ? "https://www.google.com/" : "", 0).last) };

  const choosePreset = (id: string) => {
    setPreset(id);
    const p = LINK_PRESETS.find((x) => x.id === id);
    if (p && p.id !== "custom") {
      setSource(p.source);
      setMedium(p.medium);
    }
  };

  const groups = [...new Set(pages.map((p) => p.group))];
  const pageSelect = (
    <Field label="Landing page" hint="Where the ad or link should open. Send test drive and model ads to the matching page, not the homepage.">
      <select value={path} onChange={(e) => setPath(e.target.value)} className={input}>
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {pages.filter((p) => p.group === g).map((p) => (
              <option key={p.path} value={p.path}>{p.label}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </Field>
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 text-sm font-semibold sm:inline-flex">
        {(
          [
            ["meta_ads", "Meta ads (Facebook, Instagram)"],
            ["google_ads", "Google Ads"],
            ["other", "Other links (WhatsApp, SMS, QR…)"],
          ] as [Mode, string][]
        ).map(([m, label]) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-lg px-4 py-2", m === mode ? "bg-ink text-white" : "text-muted hover:text-ink")}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-4 rounded-2xl border border-line bg-white p-6 lg:col-span-2">
          {platform ? (
            <>
              <h2 className="font-display text-lg font-bold">Campaign</h2>
              <Field label="Objective">
                <select value={objective} onChange={(e) => setObjective(e.target.value)} className={input}>
                  {CAMPAIGN_OBJECTIVES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field label="Model">
                <select value={model} onChange={(e) => setModel(e.target.value)} className={input}>
                  <option value="">Several or all models</option>
                  {vehicles.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}
                </select>
              </Field>
              <Field label={platform === "google_ads" ? "Campaign type" : "Audience"}>
                <select value={audiences[platform]} onChange={(e) => setAudiences((a) => ({ ...a, [platform]: e.target.value }))} className={input}>
                  {CAMPAIGN_AUDIENCES[platform].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Area" hint="bhubaneswar, cuttack, odisha, a centre…">
                  <input value={area} onChange={(e) => setArea(e.target.value)} className={input} />
                </Field>
                <Field label="Month started">
                  <input type="month" value={month} onChange={(e) => setMonth(e.target.value || defaultMonth)} className={input} />
                </Field>
              </div>
              <Field label="Extra (optional)" hint="Only to tell two otherwise identical campaigns apart, e.g. diwali or test-b.">
                <input value={extra} onChange={(e) => setExtra(e.target.value)} className={input} />
              </Field>
              {pageSelect}
            </>
          ) : (
            <>
              <h2 className="font-display text-lg font-bold">Link</h2>
              <Field label="Where the link will be shared">
                <select value={preset} onChange={(e) => choosePreset(e.target.value)} className={input}>
                  {LINK_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Source (utm_source)">
                  <input value={source} onChange={(e) => setSource(e.target.value)} className={input} />
                </Field>
                <Field label="Medium (utm_medium)">
                  <input value={medium} onChange={(e) => setMedium(e.target.value)} className={input} />
                </Field>
              </div>
              <Field label="Campaign (utm_campaign)" hint="Short and lowercase, e.g. diwali-offer-2026 or tayron-launch.">
                <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="diwali-offer-2026" className={input} />
              </Field>
              <Field label="Content (optional)" hint="To compare versions: poster-a3, story-2, button-link.">
                <input value={content} onChange={(e) => setContent(e.target.value)} className={input} />
              </Field>
              {pageSelect}
            </>
          )}
        </section>

        <section className="space-y-5 rounded-2xl border border-line bg-white p-6 lg:col-span-3">
          {mode === "meta_ads" && (
            <>
              <CopyField label="Campaign name" value={name} hint="Name the campaign exactly this in Ads Manager. The URL parameters below read it from there." />
              <CopyField label="Website URL" value={landing} />
              <CopyField label="URL parameters" value={META_URL_PARAMETERS} hint="The same on every ad. Meta fills in the campaign, ad set and ad names and IDs." />
              <Steps
                items={[
                  <>Create the campaign with the name above. Name ad sets and ads in lowercase with hyphens too, e.g. <code>retargeting-site-visitors</code>, <code>taigun-reel-01</code>.</>,
                  <>In each ad, under Destination, paste the Website URL, then paste the URL parameters into &ldquo;URL parameters&rdquo; (below the Website URL, under &ldquo;Build a URL parameter&rdquo;).</>,
                  <>To fix existing ads, select them all in Ads Manager, click Edit and paste the URL parameters once.</>,
                  <>Leave the Meta Pixel and Conversions API as they are: the Lead event is already sent with each enquiry.</>,
                ]}
              />
            </>
          )}
          {mode === "google_ads" && (
            <>
              <CopyField label="Campaign name" value={name} hint="Name the campaign exactly this in Google Ads." />
              <CopyField label="Final URL" value={landing} hint="On every ad (or asset group for Performance Max). Leave tags off it." />
              <CopyField
                label="Final URL suffix (this campaign)"
                value={googleFinalUrlSuffix(name)}
                hint="Campaign → Settings → Additional settings → Campaign URL options → Final URL suffix. It carries this campaign's name, so each campaign gets its own."
              />
              <CopyField
                label="Final URL suffix (whole account, once)"
                value={googleFinalUrlSuffix()}
                hint="Admin → Account settings → Tracking → Final URL suffix. A safety net for campaigns without their own suffix: their leads show by campaign ID."
              />
              <Steps
                items={[
                  <>Keep auto-tagging on (Admin → Account settings → Auto-tagging). Google Ads conversions and GA4 rely on it.</>,
                  <>Paste the campaign suffix in each campaign&apos;s settings and the account suffix once. Use &ldquo;Test&rdquo; next to the suffix field to check the landing page opens.</>,
                  <>Name ad groups clearly; the report shows ad group IDs, which match the ID column in Google Ads.</>,
                ]}
              />
            </>
          )}
          {mode === "other" && (
            <>
              <CopyField label="Tagged link" value={otherUrl} hint="Share this exact link. For a QR code, make the code from this link." />
              <Steps
                items={[
                  <>Use one link per message, post or poster, so each can be compared in Leads.</>,
                  <>Don&apos;t use these tags on links inside the website itself, or for ads: they would overwrite how the visitor really arrived.</>,
                ]}
              />
            </>
          )}

          <div className="rounded-xl border border-line bg-mist/50 p-4">
            <p className="text-[13px] font-semibold text-ink/80">Shows in Admin as</p>
            <p className="mt-1 font-semibold">{preview.label}</p>
            {platform && (
              <>
                <p className="mt-3 text-[13px] font-semibold text-ink/80">Example click</p>
                <p className="mt-1 font-mono text-[11px] leading-5 break-all text-muted">{preview.url}</p>
              </>
            )}
            <a href={preview.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs font-semibold text-vw-blue hover:underline">
              Open the {platform ? "example click" : "link"} on the site →
            </a>
            <p className="mt-1 text-xs text-muted">A test enquiry from this link appears in Leads with these details. Mark test enquiries Closed.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
