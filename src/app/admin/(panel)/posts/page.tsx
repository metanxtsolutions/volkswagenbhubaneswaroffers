import { desc } from "drizzle-orm";
import Link from "next/link";
import { AdminHeader, AdminLink, Badge, Empty, Table } from "@/components/admin/ui";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { formatDate } from "@/lib/format";

export const metadata = { title: "News & blog" };

export default async function PostsAdmin() {
  await requireAdmin();
  const rows = await db.select().from(posts).orderBy(desc(posts.publishedAt), desc(posts.id));
  return (
    <>
      <AdminHeader title="News & blog" actions={<AdminLink href="/admin/posts/new">New post</AdminLink>} />
      {rows.length === 0 ? <Empty>No posts yet.</Empty> : (
        <Table head={["Title", "Category", "Date", "Status"]}>
          {rows.map((p) => (
            <tr key={p.id} className="hover:bg-mist/40">
              <td className="px-4 py-3"><Link href={`/admin/posts/${p.id}`} className="font-semibold text-vw-blue hover:underline">{p.title}</Link></td>
              <td className="px-4 py-3">{p.category}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.publishedAt)}</td>
              <td className="px-4 py-3">{p.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
