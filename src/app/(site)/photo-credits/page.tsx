import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/photo-credits",
    title: "Photo Credits | Volkswagen Bhubaneswar",
    description: "Credits and licences for the freely licensed Wikimedia Commons car photos used on the Volkswagen Bhubaneswar website.",
  });
}

const CC_BY_3 = { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0" };
const CC_BY_SA_4 = { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0" };
const CC0 = { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" };

/** Mirrors docs/vehicle-image-credits.md. Update both when a photo changes. */
const CREDITS = [
  {
    model: "Taigun",
    subject: "2021 Volkswagen Taigun 1.5 TSI GT (India)",
    author: "DriveSpark (frame from a DriveSpark YouTube video)",
    licence: CC_BY_3,
    source: "https://commons.wikimedia.org/wiki/File:2021_Volkswagen_Taigun_1.5_TSI_GT_(India)_front_view_01.png",
  },
  {
    model: "Virtus",
    subject: "2022 Volkswagen Virtus 1.5 GT (India)",
    author: "DriveSpark (frame from a DriveSpark YouTube video)",
    licence: CC_BY_3,
    source: "https://commons.wikimedia.org/wiki/File:2022_Volkswagen_Virtus_1.5_GT_(India)_front_view_01.png",
  },
  {
    model: "Tayron R-Line",
    subject: "Volkswagen Tayron (second generation)",
    author: "Alexander Migl (Alexander-93)",
    authorUrl: "https://commons.wikimedia.org/wiki/User:Alexander-93",
    licence: CC_BY_SA_4,
    source: "https://commons.wikimedia.org/wiki/File:Volkswagen_Tayron_II_DSC_7806.jpg",
  },
  {
    model: "Tiguan R-Line",
    subject: "Volkswagen Tiguan eTSI R-Line (third generation)",
    author: "Oq10pass",
    authorUrl: "https://commons.wikimedia.org/wiki/User:Oq10pass",
    licence: CC0,
    source: "https://commons.wikimedia.org/wiki/File:Volkswagen_Tiguan_eTSI_R-Line_%2725_(1).jpg",
  },
  {
    model: "Golf GTI",
    subject: "Volkswagen Golf GTI Mk8, Dolphin Grey",
    author: "Damian B Oh",
    authorUrl: "https://commons.wikimedia.org/wiki/User:Damian_B_Oh",
    licence: CC_BY_SA_4,
    source: "https://commons.wikimedia.org/wiki/File:Volkswagen_Golf_GTI_Mk8_Dolphin_Gray_Metallic_(3).jpg",
  },
];

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const link = "text-vw-cyan-deep underline-offset-4 hover:underline";

export default function PhotoCreditsPage() {
  return (
    <>
      <PageHero
        tone="light"
        crumbs={[{ name: "Home", href: "/" }, { name: "Photo credits" }]}
        eyebrow="Photo credits"
        title="Photo credits"
        subtitle="The model card photos on this website are freely licensed photos from Wikimedia Commons, used under the licences below. We changed them: the background is removed, the number plates are blanked, a soft shadow is added, and they are resized and converted to WebP."
      />
      <section className="shell band">
        <ul className="grid gap-px border border-hairline bg-hairline md:grid-cols-2">
          {CREDITS.map((c) => (
            <li key={c.model} className="bg-white p-6 sm:p-8">
              <h2 className="h-title text-vw-blue">{c.model}</h2>
              <p className="mt-2 text-sm text-ink-soft">{c.subject}</p>
              <dl className="mt-5 grid gap-2 text-sm">
                <div>
                  <dt className="inline text-ink-faint">Photo: </dt>
                  <dd className="inline">
                    {c.authorUrl ? (
                      <a href={c.authorUrl} className={link} {...ext}>{c.author}</a>
                    ) : (
                      c.author
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-ink-faint">Licence: </dt>
                  <dd className="inline">
                    <a href={c.licence.url} className={link} {...ext}>{c.licence.name}</a>
                  </dd>
                </div>
                <div>
                  <dt className="inline text-ink-faint">Source: </dt>
                  <dd className="inline">
                    <a href={c.source} className={link} {...ext}>Wikimedia Commons file page</a>
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-3xl text-sm leading-6 text-ink-faint">
          The CC BY-SA 4.0 photos and their adaptations remain under CC BY-SA 4.0. Some photos show a non-India specification car, so colour, trim and details can differ from the car sold in India.
          Studio renders elsewhere on the site are illustrations, not photographs.
        </p>
      </section>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Photo credits", path: "/photo-credits" }])} />
    </>
  );
}
