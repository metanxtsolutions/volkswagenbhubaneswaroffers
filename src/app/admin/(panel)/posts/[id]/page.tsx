import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { AdminForm, ConfirmButton, ImageField } from "@/components/admin/client";
import { AdminHeader, Card, Checkbox, Field, Input, Textarea } from "@/components/admin/ui";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { deletePost, savePost } from "@/lib/admin/actions/content";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Post" };

export default async function PostEdit({ params }: PageProps<"/admin/posts/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [p] = isNew ? [undefined] : await db.select().from(posts).where(eq(posts.id, Number(id) || 0)).limit(1);
  if (!isNew && !p) notFound();
  return (
    <>
      <AdminHeader back={{ href: "/admin/posts", label: "News & blog" }} title={p ? p.title : "New post"} actions={p && <form action={deletePost}><input type="hidden" name="id" value={p.id} /><ConfirmButton>Delete</ConfirmButton></form>} />
      <AdminForm action={savePost} submitLabel={p ? "Save post" : "Create post"}>
        {p && <input type="hidden" name="id" value={p.id} />}
        <Card title="Post">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title *" className="sm:col-span-2"><Input name="title" required defaultValue={p?.title} /></Field>
            <Field label="URL slug"><Input name="slug" defaultValue={p?.slug} /></Field>
            <Field label="Category"><Input name="category" defaultValue={p?.category ?? "News"} /></Field>
            <Field label="Author"><Input name="author" defaultValue={p?.author ?? "Volkswagen Bhubaneswar"} /></Field>
            <Field label="Source URL (for facts)"><Input type="url" name="sourceUrl" defaultValue={p?.sourceUrl ?? ""} /></Field>
          </div>
          <Field label="Excerpt" className="mt-4"><Textarea name="excerpt" rows={2} defaultValue={p?.excerpt} /></Field>
          <Field label="Content" className="mt-4" hint="Formatting: ## Heading, - bullet, **bold**, *italic*, [link text](/path), | tables |">
            <Textarea name="content" rows={18} defaultValue={p?.content} className="font-mono text-[13px]" />
          </Field>
          <Field label="Cover image" className="mt-4"><ImageField name="coverImage" initial={p?.coverImage} /></Field>
        </Card>
        <Card title="Publishing & SEO">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Publish date"><Input type="date" name="publishedAt" defaultValue={p?.publishedAt ?? ""} /></Field>
            <div className="pt-7"><Checkbox name="isPublished" label="Published" defaultChecked={p?.isPublished} /></div>
            <Field label="Meta title"><Input name="seoTitle" defaultValue={p?.seoTitle ?? ""} /></Field>
            <Field label="Meta description"><Input name="seoDescription" defaultValue={p?.seoDescription ?? ""} /></Field>
          </div>
        </Card>
      </AdminForm>
    </>
  );
}
