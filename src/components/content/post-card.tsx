import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ui/arrow";
import type { Post } from "@/db/schema";
import { formatDate } from "@/lib/format";

/** News card: a 16:10 image slot (or a quiet blue panel when there is no cover), date, title and excerpt. */
export function PostCard({ p }: { p: Post }) {
  return (
    <article className="group flex h-full flex-col">
      <Link href={`/news/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-mist" tabIndex={-1} aria-hidden>
        {p.coverImage ? (
          <Image
            src={p.coverImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
          />
        ) : (
          <div className="stage-dark flex h-full items-end p-6">
            <span className="font-display text-4xl font-extralight tracking-tight text-white/25">{p.category}</span>
          </div>
        )}
      </Link>
      <div className="mt-5 flex items-center gap-3 text-xs text-ink-faint">
        <span className="kicker">{p.category}</span>
        {p.publishedAt && (
          <>
            <span aria-hidden>|</span>
            <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
          </>
        )}
      </div>
      <h3 className="h-title mt-3 text-vw-blue">
        <Link href={`/news/${p.slug}`} className="transition-colors hover:text-vw-cyan-deep">
          {p.title}
        </Link>
      </h3>
      {p.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">{p.excerpt}</p>}
      <Link href={`/news/${p.slug}`} className="arrow-link mt-auto pt-5 text-sm" aria-label={`Read: ${p.title}`}>
        Read more <Arrow />
      </Link>
    </article>
  );
}
