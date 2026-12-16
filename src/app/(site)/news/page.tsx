import { PostCard } from "@/components/content/post-card";
import { PageHero } from "@/components/ui/section";
import { getPosts } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/news",
    title: "Volkswagen News & Updates, Bhubaneswar | Volkswagen Bhubaneswar",
    description:
      "Volkswagen launches, ownership guides and updates for Bhubaneswar and Odisha buyers: new models, warranty, Das WeltAuto and service advice.",
  });
}

export default async function NewsPage() {
  const posts = await getPosts();
  return (
    <>
      <PageHero crumbs={[{ name: "Home", href: "/" }, { name: "News" }]} eyebrow="Newsroom" title="News and updates" subtitle="Launches, ownership guides and updates from Volkswagen India and Volkswagen Bhubaneswar." />
      <section className="shell band">
        {posts.length ? (
          <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.slug} p={p} />
            ))}
          </div>
        ) : (
          <p className="text-ink-soft">No posts yet. Check back soon.</p>
        )}
      </section>
    </>
  );
}
