/**
 * Checks every public URL against a running build:
 *   - every URL in /sitemap.xml returns 200 (its host is swapped for the base URL, so a local build works);
 *   - /robots.txt, /llms.txt, /manifest.webmanifest and /og-default.png return 200;
 *   - every legacy redirect in next.config.ts returns 308 to the right destination.
 *
 * Usage: npx tsx scripts/check-urls.ts http://localhost:3403 [--known-missing=/used-cars,/other]
 * Paths named in --known-missing (pages another workstream has not built yet) are reported but do not fail the run.
 */
import { LEGACY_REDIRECTS } from "../next.config";

const MODEL_SLUGS = ["volkswagen-taigun", "volkswagen-virtus", "volkswagen-tayron-r-line", "volkswagen-tiguan-r-line", "volkswagen-golf-gti"];

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith("--")) ?? "http://localhost:3403").replace(/\/$/, "");
const knownMissing = new Set(
  (args.find((a) => a.startsWith("--known-missing="))?.split("=")[1] ?? "").split(",").filter(Boolean),
);

type Result = { path: string; ok: boolean; expected: boolean; detail: string };
const results: Result[] = [];

async function get(path: string) {
  return fetch(`${base}${path}`, { redirect: "manual", headers: { "user-agent": "check-urls" } });
}

function record(path: string, ok: boolean, detail: string) {
  results.push({ path, ok, expected: !ok && knownMissing.has(path), detail });
}

/** Concrete source paths for a redirect rule: named params are filled with the values the old site used. */
function examples(source: string, destination: string): { from: string; to: string }[] {
  const regex = /:(\w+)\(([^)]+)\)/.exec(source);
  if (regex) {
    return regex[2].split("|").map((v) => ({ from: source.replace(regex[0], v), to: destination.replace(`:${regex[1]}`, v) }));
  }
  if (source.includes(":slug")) {
    return MODEL_SLUGS.map((s) => ({ from: source.replace(":slug", s), to: destination.replace(":slug", s) }));
  }
  return [{ from: source, to: destination }];
}

async function main() {
  const sitemap = await get("/sitemap.xml");
  if (sitemap.status !== 200) throw new Error(`/sitemap.xml returned ${sitemap.status}`);
  const xml = await sitemap.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

  for (const path of [...paths, "/robots.txt", "/llms.txt", "/manifest.webmanifest", "/og-default.png"]) {
    const res = await get(path);
    record(path, res.status === 200, String(res.status));
  }

  for (const rule of LEGACY_REDIRECTS) {
    for (const { from, to } of examples(rule.source, rule.destination)) {
      const res = await get(from);
      const location = res.headers.get("location") ?? "";
      const target = location ? new URL(location, base) : null;
      const got = target ? `${target.pathname}${target.hash}` : "";
      record(from, res.status === 308 && got === to, `${res.status} -> ${got || "(none)"}, want 308 -> ${to}`);
      if (res.status === 308 && target) {
        const landing = await get(target.pathname);
        record(`${from} (landing ${target.pathname})`, landing.status === 200, String(landing.status));
      }
    }
  }

  const failed = results.filter((r) => !r.ok && !r.expected);
  const pending = results.filter((r) => r.expected);
  console.log(`Base: ${base}`);
  console.log(`Sitemap URLs: ${paths.length}; checks: ${results.length}; passed: ${results.filter((r) => r.ok).length}`);
  for (const r of pending) console.log(`  KNOWN MISSING ${r.path}: ${r.detail}`);
  for (const r of failed) console.log(`  FAIL ${r.path}: ${r.detail}`);
  if (failed.length) process.exit(1);
  console.log("All URLs OK");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
