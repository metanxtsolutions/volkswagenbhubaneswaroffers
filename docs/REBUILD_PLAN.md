# Volkswagen Bhubaneswar: platform rebuild plan

Status: proposal for approval, 15 Dec 2026. Nothing in this plan has been executed yet.

## 1. Goal

Rebuild volkswagenbhubaneswaroffers.in on the architecture of the OSL Future dealer platform
(`metanxtsolutions/tata-osl-future`, live as oslfuture.com), keeping the Volkswagen India
visual language already designed for this site (`DESIGN.md`).

| Take from | What |
| --- | --- |
| **OSL Future** (`tata-osl-future`) | Architecture, logic, data model, admin CMS, lead pipeline, tracking and attribution, SEO / GEO / AEO practice, content-integrity rules, testing approach, deploy model |
| **Volkswagen India** (researched, see `DESIGN.md`) | Look and feel: flat OEM surfaces, light display type, VW blue, generous rhythm, vehicle-first layouts, VW information order (Models, Offers, Finance, Service, Accessories, Das WeltAuto) |
| **This repo today** | VW model data (researched Sept 2026), 22 Odisha city pages, 7 ad landing pages, real dealership details, image pipeline, copy |

## 2. Gap: this site today vs the OSL platform

| Capability | VW site today | OSL platform | Plan |
| --- | --- | --- | --- |
| Content source | Hard-coded TS files | Postgres + Drizzle, seeded, admin-editable | Adopt |
| Admin CMS | None | Vehicles, offers, banners, locations, posts, testimonials, homepage order, SEO, settings, users and roles | Adopt |
| Leads | `/api/lead` logs and an optional webhook | DB rows with Lead IDs (`OSL-S-2611-0001`), statuses, owners, follow-ups, remarks, CSV/XLSX export | Adopt as `VWB-S-…` / `VWB-AS-…` |
| Spam protection | Honeypot, in-memory throttle | Honeypot, timing trap, per-IP rate limit, optional Turnstile | Adopt |
| Attribution | None | UTM first/last touch, gclid, gbraid, wbraid, fbclid on every lead | Adopt |
| Tracking | Env-var GA4 / Ads / Pixel | Admin-set GTM, GA4, Pixel, server-side Meta CAPI with dedup, Google Ads offline conversion CSV, lead-outcome events | Adopt |
| Notifications | Webhook | Resend email, signed webhook, WhatsApp Business API queue with retries | Email + webhook now, WhatsApp in phase 4 |
| Vehicle page | 6 sections | 14 sections with sticky section nav, gallery, variants, colours, safety, tech, specs, EMI, FAQs, enquiry | Adopt, VW design |
| Catalogue | Grid | Filters (category, fuel, transmission, price, body), category SEO pages, compare up to 3 | Adopt |
| Price honesty | Indicative prices shown | Price only with `priceSourceUrl` + verified date; otherwise "Request current price" | Adopt |
| Offer honesty | Indicative offers shown | Shown only when published, verified and in date | Adopt |
| Reviews | 4 sample testimonials (not real) | Seed contains none; only published, real reviews show | Adopt: remove the samples |
| SEO | Metadata, schema, sitemap, robots | Plus admin SEO overrides, `llms.txt`, manifest, OG route, AutoRepair per workshop, answer-first copy, GEO plan | Adopt |
| Local SEO | 22 city pages | Location pages per centre (showroom, workshop) | Both: centre pages plus the 22 city pages |
| Ads | `/lp/*` noindex landing pages | Campaign reporting, UTM builder, outcome uploads | Merge both |

## 3. Target sitemap

```
/                                 Home (sections ordered and toggled in admin)
/cars                             Catalogue with filters
/cars/category/[category]         suv, sedan, performance
/cars/[slug]                      volkswagen-taigun, volkswagen-virtus, volkswagen-tayron-r-line,
                                  volkswagen-tiguan-r-line, volkswagen-golf-gti
/compare                          Up to 3 models side by side
/offers, /offers/[slug]           Verified, in-date offers only
/test-drive                       Test drive booking
/finance                          EMI calculator, car loan, Volkswagen Secure
/exchange                         Exchange valuation
/insurance                        Insurance and renewal
/accessories                      Genuine accessories and parts
/used-cars                        Das WeltAuto certified pre-owned
/service                          Service hub + booking
/service/periodic-maintenance     Answer-first sub-pages (only where the workshop confirms the service)
/service/service-value-package
/service/body-and-paint           (only if confirmed)
/service/roadside-assistance
/locations, /locations/[slug]     Pahal sales showroom, Bhanpur service centre
/volkswagen-showroom/[city]       22 Odisha city pages (kept, same URLs)
/about, /contact, /faq
/news, /news/[slug]
/privacy-policy, /terms
/lp/[campaign]                    Ad landing pages, noindex, AdsBot allowed
/sitemap.xml, /robots.txt, /llms.txt, /manifest.webmanifest, /og-default.png

/admin/...                        Full OSL admin (leads, vehicles, offers, banners, locations,
                                  posts, testimonials, homepage, SEO, settings, users, growth, campaigns)
```

**Permanent redirects from today's URLs:** `/models` to `/cars`, `/models/[slug]` to `/cars/[slug]`,
`/book-test-drive` to `/test-drive`, `/dealership` to `/about`, `/reviews` to `/about#reviews`,
`/on-road-price-bhubaneswar` kept (it ranks for a distinct query) or folded into `/finance` after a
Search Console check. Existing redirects (`/car-loan-emi-calculator`, `/about`) are re-pointed.

## 4. Data model

Reuse the OSL schema (`users, vehicles, offers, banners, locations, leads, lead_counters, posts,
testimonials, seo_pages, settings`, plus the notification tables) unchanged where possible, so fixes
can flow between the two codebases. VW-specific changes:

- `vehicles`: add `designLines` (Virtus Chrome / Sport), `seatingOptions` (Tayron 5 / 7), `isCbu`.
- Lead types: add `used-car` (Das WeltAuto enquiry and sell-your-car) on the after-sales side.
- Settings: brand `Volkswagen Bhubaneswar`, lead code prefix `VWB`, OEM name Volkswagen India.
- Leave out for now: `ivr_*` tables and the Meta lead-ads tables (phase 4).

## 5. Design direction

`DESIGN.md` stays the source of truth: VW blue `#001e50`, cyan accent `#00b0f0`, ink `#0a1c33`,
hairline `#dfe4ec`, mist `#f3f5f8`; Outfit 200 to 400 for display, Inter for UI; flat hairline
surfaces, no drop shadows; fluid clamp() scale; motion that respects reduced-motion.
The OSL component set (hero carousel, vehicle card, gallery, section nav, action bar, floating CTAs,
catalogue filters, compare table, lead form, admin UI) is re-skinned to these tokens. The admin
keeps OSL's functional styling with VW colours.

## 6. SEO, GEO, AEO (from OSL)

- `buildMetadata` with admin overrides per path, absolute titles, canonical, OG, Twitter.
- JSON-LD: `AutoDealer` (`@id /#dealer`, every centre as `department`), `AutoRepair` per workshop with
  hours and `hasOfferCatalog`, `Car` with `offers` only where the price is verified, `FAQPage`,
  `BreadcrumbList`, `Article`, `WebSite`.
- `/llms.txt` generated from the same data as the pages.
- Answer-first H1 + 40 to 60 word intro, question-led H2s, visible "last updated", named reviewer
  where the dealership supplies one, honest scope statements.
- One entity, one set of facts: same name, address, phone, hours on site, Google Business Profile
  and the VW dealer locator.
- Sitemap with real `lastModified`, robots with AdsBot allowed on `/lp/`, noindex on `/lp/` and
  `/thank-you`.
- Keep the 22 Odisha city pages and their content; add internal links from city pages to the
  nearest centre page.

## 7. Work breakdown

Branch: `rebuild/osl-platform` from the current head. Every agent works in its own git worktree and
owns a fixed set of paths, so parallel work does not collide. All builder agents run on the most
capable model available (Opus). I integrate, review and merge.

| Phase | Workstream | Owner | Depends on | Owns |
| --- | --- | --- | --- | --- |
| 0 | Foundation: import OSL codebase, strip TATA data, rebrand constants, local Postgres, build green | Me | none | everything, then hands off |
| 1 | A. Content and seed: VW vehicles, locations, posts, FAQs, SEO rows, settings, images + credits | Agent A | 0 | `src/db/seed/**`, `public/images/**`, `docs/vehicle-image-credits.md` |
| 1 | B. Design system and shared components | Agent B | 0 | `src/app/globals.css`, `src/components/ui/**`, `src/components/site/**`, `src/components/vehicle/**`, `src/components/home/**` |
| 1 | C. SEO / GEO layer, redirects, llms.txt, city pages | Agent C | 0 | `src/lib/seo.ts`, `src/lib/local.ts`, `src/app/sitemap.ts`, `robots.ts`, `llms.txt`, `manifest.ts`, `next.config.ts` redirects, `src/app/(site)/volkswagen-showroom/**` |
| 1 | D. Leads, admin and marketing rebrand + tests | Agent D | 0 | `src/lib/leads/**`, `src/lib/admin/**`, `src/app/admin/**`, `src/components/admin/**`, `src/lib/marketing/**`, `src/components/forms/**` |
| 2 | E. Sales pages: home, cars, car detail, category, compare, offers, test drive, finance | Agent E | A, B | those routes |
| 2 | F. Ownership and info pages: service + sub-pages, exchange, insurance, accessories, used cars, locations, about, contact, faq, news, legal | Agent F | A, B | those routes |
| 2 | G. Ad landing pages `/lp/[campaign]` on the new lead pipeline | Agent G | B, D | `src/app/lp/**` |
| 3 | Integration, QA, adversarial review, preview deploy | Me + Agent H (reviewer) | all | none (fixes go back to owners) |
| 4 | WhatsApp Business API, Meta lead ads, IVR, Google Ads API | Later | dealer credentials | |

Total: 7 builder agents + 1 reviewer, run as two waves of parallel work.

## 8. Quality gates (definition of done)

1. `npm run typecheck`, `npm run lint`, `npm test` (OSL's test suite ported), `npm run build` all pass.
2. Every public route returns 200; every old URL redirects with 308 to the right new one.
3. Playwright screenshots at 390px and 1440px for every page type, reviewed by me before merge.
4. JSON-LD on each page type validates against schema.org types; visible text matches markup.
5. A test lead from each form type lands in the DB with a Lead ID and attribution, and fires email
   or webhook.
6. No fabricated content: no sample reviews, no unverified prices or offers shown as fact.
7. No em dash character anywhere in user-facing content or docs.
8. Lighthouse-style checks: LCP image prioritised, fonts self-hosted, no layout shift from images.
9. Deployed to a Vercel preview, checked live, then promoted only on your approval.

## 9. What I need from you

**Decisions now**
1. Scope: full platform (database, admin CMS, lead pipeline) as planned, or public site only.
2. Integrations in this build: email + webhook now, WhatsApp / Meta lead ads / IVR later (recommended).

**Infrastructure (I can do most of this with the Vercel connector once you approve)**
- Neon Postgres attached to the Vercel project (`DATABASE_URL`).
- Vercel Blob store, public (`BLOB_READ_WRITE_TOKEN`) for admin image uploads.
- Env vars: `NEXT_PUBLIC_SITE_URL`, `AUTH_SECRET`, `IP_HASH_SALT`, `SEED_ADMIN_EMAIL`,
  `SEED_ADMIN_PASSWORD`, optional `RESEND_API_KEY`, `LEAD_NOTIFY_EMAILS`, `LEAD_WEBHOOK_URL`.
- This build environment needs network access to `upload.wikimedia.org` and `commons.wikimedia.org`
  for the five CC-licensed model photos already selected; I will propose that change for approval.

**Content (can follow after launch, the site handles their absence honestly)**
- Legal entity name, GSTIN if shown, exact map pins for Pahal and Bhanpur.
- Running offers with validity dates (they stay hidden until marked verified in the admin).
- Real customer reviews with permission.
- Dealer media kit from Volkswagen India for banners and studio shots.
- Which services the Bhanpur workshop confirms (body and paint, Mobile Service Unit) so service
  sub-pages only claim what is true.

## 10. Risks

- **Build needs a database.** Pages read through cached data functions at build time, so Vercel
  builds need `DATABASE_URL`. Phase 0 sets this up before anything else.
- **Hobby plan.** Vercel Hobby is for non-commercial use; move to Pro before launch.
- **Shared code drift.** Keeping the schema close to OSL lets fixes flow between the two sites.
- **Images.** Volkswagen's own asset server blocks direct download; real photos come from Wikimedia
  Commons (licensed) now and the dealer media kit later.

---

## Appendix: agent prompts

Every prompt below is given to an agent verbatim, with the workstream's owned paths filled in.

### Shared preamble (prepended to every agent prompt)

```
You are a senior engineer on the Volkswagen Bhubaneswar dealership website, an authorised
Volkswagen India dealer in Odisha (sales showroom at Pahal, NH 16; service centre at Bhanpur,
NH 16). The site is being rebuilt on the architecture of the OSL Future platform.

Repositories:
- Target: /home/user/volkswagenbhubaneswaroffers, branch rebuild/osl-platform, your own worktree.
- Reference (read only): /home/user/tata-osl-future. Its docs/ARCHITECTURE.md, README.md and
  docs/service-after-sales-seo-plan.md describe the logic you are porting.
- Design source of truth: DESIGN.md in the target repo. Do not use TATA colours, fonts or copy.
- Plan: docs/REBUILD_PLAN.md in the target repo.

Rules:
- This is Next.js 16. Read the relevant guide in node_modules/next/dist/docs/ before writing code
  that uses routing, caching, metadata or server actions.
- Only edit the paths your workstream owns. If you need a change elsewhere, write it down in your
  final report instead of making it.
- Never use the em dash character in any content, copy, comment or doc. Use commas, colons,
  brackets or a plain hyphen.
- Never invent facts: no made-up prices, offers, reviews, awards, staff names or statistics.
  Where a fact is unknown, follow the OSL pattern (hide it, or show "Request current price").
- Indian English, Rs for rupees, Lakh for prices.
- Before you finish: npm run typecheck, npm run lint and npm run build must pass in your worktree,
  and you must say which commands you ran and their result.
- Commit your work in small commits with clear messages. Do not push.
- Final report: what you built, files changed, checks run with results, anything you could not do
  and why, and any change you need from another workstream.
```

### Phase 0: Foundation (run by me, not delegated)

```
Create branch rebuild/osl-platform. Import the OSL codebase into the target repo: package.json
dependencies and scripts, drizzle config and migrations, src/db, src/lib, src/components,
src/app (site, admin, api), src/proxy.ts, scripts/, eslint config, tests. Remove TATA-specific
seed data, images, IVR and Meta lead-ads modules (keep their interfaces stubbed so admin pages
compile). Replace brand constants with Volkswagen Bhubaneswar, lead prefix VWB. Carry over from the
current VW site: DESIGN.md tokens in globals.css, src/data/* (as seed input), /lp campaigns,
city data. Install Postgres locally, run migrations, seed a minimal VW dataset, and get typecheck,
lint, tests and build green. Then hand off to wave 1.
```

### Agent A: Content and seed

```
Owns: src/db/seed/**, public/images/**, docs/vehicle-image-credits.md.

Write the Volkswagen seed in the OSL seed format (see tata-osl-future/src/db/seed):
- Five vehicles from src/data/models.ts in the target repo (researched from volkswagen.co.in,
  Sept 2026): Taigun, Virtus, Tayron R-Line, Tiguan R-Line, Golf GTI. Fill every section the OSL
  vehicle page needs: variants, design lines, colours, key specs, features, safety, technology,
  performance, FAQs. Set startingPrice with priceSourceUrl = the volkswagen.co.in model page and
  priceVerifiedAt = 2026-09-16, and flag them for re-verification in the admin checklist.
- Two locations: Volkswagen Bhubaneswar Pahal (sales showroom: Plot No. 4, Near HP Petrol Pump,
  NH 16, Pahal, Bhubaneswar 752101, +91 89814 46268, Mon to Sat 10:00 to 19:00, Sun 10:00 to
  18:30) and Volkswagen Service Bhanpur (NH 16, Bhanpur, Gopalpur, Bhubaneswar 753011,
  +91 91471 06210, Mon to Sat 9:30 to 18:30, Sun closed). Map pins unknown: leave null and flag.
- Posts from src/data/news.ts. FAQs from src/data/faqs.ts. SEO rows for every static route.
  Settings with the real phones and WhatsApp number.
- No testimonials and no offers in the seed (offers are added and verified by the dealer).
- Vehicle images: place the five Wikimedia Commons photos listed in docs/vehicle-image-credits.md
  as card images, keep the attribution file, and render the vector studio art for every other slot.
Acceptance: npm run db:setup on an empty database produces a complete site with no empty sections.
```

### Agent B: Design system and shared components

```
Owns: src/app/globals.css, src/components/ui/**, src/components/site/**,
src/components/vehicle/**, src/components/home/**.

Re-skin the OSL component set to the Volkswagen design in DESIGN.md. Port tokens, Outfit + Inter
via next/font, the fluid type scale and the Reveal behaviour from the current VW site. Components:
header with dealer utility bar and full-screen mobile menu, footer with both centres and the 22
city links, hero banner carousel (native aspect, no cropped lettering), vehicle card (4:3 studio
stage, spec strip), gallery, sticky section nav, model action bar, floating CTAs (Call, WhatsApp,
Test drive), catalogue filters, compare table. Flat hairline surfaces, no drop shadows, pill
buttons, arrow links. Keep every OSL prop interface so pages compile unchanged.
Acceptance: a component preview page at /dev/components (excluded from sitemap, noindex) showing
every component at 390px and 1440px, plus Playwright screenshots in your report.
```

### Agent C: SEO, GEO, AEO and local pages

```
Owns: src/lib/seo.ts, src/lib/local.ts, src/app/sitemap.ts, src/app/robots.ts,
src/app/llms.txt/**, src/app/manifest.ts, src/app/og-default.png/**, next.config.ts (redirects only),
src/app/(site)/volkswagen-showroom/**.

Port OSL's SEO layer and adapt it: AutoDealer with both centres as departments, AutoRepair for
Bhanpur with hasOfferCatalog of confirmed services only, Car schema with offers only for verified
prices, FAQPage, BreadcrumbList, Article, WebSite. areaServed: Bhubaneswar, Cuttack, Khordha,
Puri and Odisha. llms.txt from the same data. robots: AdsBot-Google allowed on /lp/, /lp/ and
/thank-you noindex. Add every redirect in section 3 of the plan as permanent. Rebuild the 22 city
pages on the new data layer, keeping their URLs and content, with links to the nearest centre.
Acceptance: a script that requests every sitemap URL and every old URL and asserts 200 or the
right 308; JSON-LD from each page type printed in your report.
```

### Agent D: Leads, admin and marketing

```
Owns: src/lib/leads/**, src/lib/admin/**, src/app/admin/**, src/components/admin/**,
src/lib/marketing/**, src/components/forms/**, src/lib/tracking.ts, src/lib/attribution.ts.

Rebrand the OSL lead pipeline and admin for Volkswagen: lead codes VWB-S-YYMM-NNNN and
VWB-AS-YYMM-NNNN, a used-car lead type (Das WeltAuto buy and sell) on the after-sales side,
statuses unchanged, Volkswagen model names in lead options. Keep attribution, Meta CAPI with dedup,
Google Ads offline CSV, Resend email and signed webhook. Stub WhatsApp, IVR and Meta lead ads behind
"not configured" states that never throw. Port all OSL unit tests for these modules and make them
pass. Admin setup checklist must list: map pins, legal name, offers to verify, prices to re-verify,
reviews, tracking IDs.
Acceptance: npm test passes; a test lead through each form type is saved with a code and
attribution; admin export opens in Excel.
```

### Agent E: Sales pages

```
Owns: src/app/(site)/page.tsx, cars/**, compare/**, offers/**, test-drive/**, finance/**.

Build the homepage (admin-ordered sections: hero banners, model range, quick actions, spotlight,
offers when any are live, finance, ownership, centres, Das WeltAuto, Odisha reach, reviews when any
exist, news, enquiry, FAQ), the catalogue with filters, three category pages, the 14-section
vehicle template, compare, offers and offer detail, test drive booking and finance with the EMI
calculator and Volkswagen Secure. Use only Agent B components and Agent A data. Answer-first H1
and intro on every page. Price shown only when verified, otherwise "Request current price".
Acceptance: screenshots at 390px and 1440px of every page in your report; Lighthouse performance
check on home and one car page.
```

### Agent F: Ownership and information pages

```
Owns: src/app/(site)/service/**, exchange/**, insurance/**, accessories/**, used-cars/**,
locations/**, about/**, contact/**, faq/**, news/**, privacy-policy/**, terms/**.

Follow docs/service-after-sales-seo-plan.md from the OSL repo as the template, with Volkswagen
facts: 4 year or 1,00,000 km warranty, 3 free services, 4 years roadside assistance, Service Value
Package, 4ever Care, Volkswagen Assistance, Mobile Service Unit. Service sub-pages only for
services the dealership confirms (until then, create periodic maintenance, Service Value Package
and roadside assistance, and leave body and paint out). Das WeltAuto page with buy and sell
enquiries. Locations with hours, directions and per-centre schema. About includes the reviews
block, hidden when there are no published reviews.
Acceptance: screenshots at 390px and 1440px of every page; FAQ markup matches visible text.
```

### Agent G: Ad landing pages

```
Owns: src/app/lp/**.

Port the seven current campaigns (volkswagen-offers, taigun, virtus, tayron, tiguan, golf-gti,
test-drive) onto the new lead pipeline and design. Distraction-free layout, form above the fold on
mobile, sticky Call / WhatsApp / Get offer bar, noindex, UTM and click IDs captured into the lead.
Acceptance: a submitted lead from each page carries campaign = the page slug and its UTM values.
```

### Agent H: Adversarial reviewer (phase 3)

```
Review the full diff of rebuild/osl-platform against main. Look for: broken routes or redirects,
schema that does not match visible text, any fabricated or unverified fact shown as true, leaked
TATA branding or copy, lead data loss paths, auth gaps in /admin and /api/admin, missing
noindex, accessibility failures (focus, labels, contrast), layout shift from images, and any em
dash. Report each finding with file, line and a concrete failure scenario, most severe first.
Do not edit code.
```
