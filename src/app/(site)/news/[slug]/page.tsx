import Image from "next/image";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/content/post-card";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/ui/section";
import { getPost, getPosts, getVehicleSummaries } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { markdownToHtml } from "@/lib/markdown";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

export const instant = false;

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return { title: "Article not found", robots: { index: false } };
  return buildMetadata({ path: `/news/${p.slug}`, title: p.seoTitle || `${p.title} | Volkswagen Bhubaneswar`, description: p.seoDescription || p.excerpt, image: p.coverImage, type: "article" });
}

export default async function PostPage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const [p, all, vehicles] = await Promise.all([getPost(slug), getPosts(), getVehicleSummaries()]);
  if (!p) notFound();
  const more = all.filter((x) => x.slug !== p.slug).slice(0, 3);
  const model = articleModel(p.title, vehicles);
  return (
    <>
      <section className="stage-dark relative overflow-hidden text-white">
        <div className="shell relative pt-10 pb-14 md:pt-14 md:pb-20">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News", href: "/news" }, { name: p.title }]} />
          <p className="kicker-light mt-8">{p.category} · {formatDate(p.publishedAt)}</p>
          <h1 className="h-section mt-5 max-w-4xl text-white">{p.title}</h1>
          <p className="mt-6 max-w-3xl text-lead font-light text-white/75">{p.excerpt}</p>
        </div>
      </section>
      <article className="shell band">
        <div className="max-w-3xl">
          {p.coverImage && (
            <div className="relative mb-10 aspect-[16/9] overflow-hidden">
              <Image src={p.coverImage} alt={p.title} fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
            </div>
          )}
          <div className="prose-vw" dangerouslySetInnerHTML={{ __html: markdownToHtml(p.content) }} />
          {p.sourceUrl && (
            <p className="mt-10 text-xs text-ink-faint">
              Source: <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{new URL(p.sourceUrl).hostname}</a>
            </p>
          )}
          <div className="mt-10 flex flex-wrap gap-3 border-t border-hairline pt-8">
            {model ? (
              <>
                <ButtonLink href={`/test-drive?model=${model.slug}`}>Book a {model.shortName} Test Drive</ButtonLink>
                <ButtonLink href={`/cars/${model.slug}`} variant="secondary">Explore the {model.shortName}</ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink href="/test-drive">Book a Test Drive</ButtonLink>
                <ButtonLink href="/contact#callback" variant="secondary">Talk to us</ButtonLink>
              </>
            )}
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="band border-t border-hairline bg-mist">
          <div className="shell">
            <h2 className="h-section mb-10 text-vw-blue">More updates</h2>
            <div className="grid gap-10 md:grid-cols-3">
              {more.map((x) => <PostCard key={x.slug} p={x} />)}
            </div>
          </div>
        </section>
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: p.title,
          description: p.excerpt,
          datePublished: p.publishedAt,
          author: { "@type": "Organization", name: p.author },
          publisher: { "@id": siteUrl("/#dealer") },
          mainEntityOfPage: siteUrl(`/news/${p.slug}`),
          ...(p.coverImage ? { image: p.coverImage } : {}),
        }}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "News", path: "/news" }, { name: p.title, path: `/news/${p.slug}` }])} />
    </>
  );
}

/** The model an article is about, from its title (longest name wins, so "Tiguan R-Line" beats "Tiguan"). */
function articleModel<T extends { slug: string; shortName: string }>(title: string, vehicles: T[]) {
  const named = vehicles.filter((v) => new RegExp(`\\b${v.shortName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(title));
  return named.sort((a, b) => b.shortName.length - a.shortName.length)[0];
}
