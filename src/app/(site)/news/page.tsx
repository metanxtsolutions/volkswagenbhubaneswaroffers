import { PostCard } from "@/components/content/post-card";
import { PageHero } from "@/components/ui/section";
import { getPosts } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/news",
    title: "TATA Car News & Updates | OSL Future",
    description:
      "TATA launches, prices and ownership news for Kolkata buyers from OSL Future: new models, Tata.ev updates, safety ratings and service advice.",
  });
}

export default async function NewsPage() {
  const posts = await getPosts();
  return (
    <>
      <PageHero eyebrow="Newsroom" title="News & updates" subtitle="Launches, ownership guides and updates from TATA Motors and OSL Future." />
      <section className="container-x py-14 sm:py-20">
        {posts.length ? (
          <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.slug} p={p} />
            ))}
          </div>
        ) : (
          <p className="text-muted">No posts yet. Check back soon.</p>
        )}
      </section>
    </>
  );
}
