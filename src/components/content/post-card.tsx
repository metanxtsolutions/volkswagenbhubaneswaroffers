import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/db/schema";
import { formatDate } from "@/lib/format";

export function PostCard({ p }: { p: Post }) {
  return (
    <article className="group flex h-full flex-col">
      <Link href={`/news/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] studio-dark">
        {p.coverImage ? (
          <Image src={p.coverImage} alt={p.title} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-end p-6">
            <span className="font-display text-5xl font-extrabold text-white/10">{p.category}</span>
          </div>
        )}
      </Link>
      <div className="mt-5 flex items-center gap-3 text-xs text-muted">
        <span className="eyebrow text-tata">{p.category}</span>
        <span aria-hidden>·</span>
        <time dateTime={p.publishedAt ?? undefined}>{formatDate(p.publishedAt)}</time>
      </div>
      <h3 className="mt-2 text-xl leading-snug font-extrabold"><Link href={`/news/${p.slug}`} className="hover:text-tata">{p.title}</Link></h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{p.excerpt}</p>
    </article>
  );
}
