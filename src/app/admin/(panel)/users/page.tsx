import { asc } from "drizzle-orm";
import { AdminForm } from "@/components/admin/client";
import { AdminHeader, Badge, Card, Checkbox, Field, Input, Select } from "@/components/admin/ui";
import { db } from "@/db";
import { users } from "@/db/schema";
import { saveUser } from "@/lib/admin/actions/settings";
import { requireAdmin } from "@/lib/auth/dal";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Users" };

export default async function UsersAdmin() {
  const me = await requireAdmin("admin");
  const rows = await db.select().from(users).orderBy(asc(users.createdAt));
  return (
    <>
      <AdminHeader title="Users & roles" subtitle="Administrators manage everything. Marketing users manage content and leads, but not settings or users." />
      <div className="space-y-6">
        {rows.map((u) => (
          <Card key={u.id} title={u.name} description={<span className="flex flex-wrap items-center gap-2">{u.email} <Badge tone={u.role === "admin" ? "blue" : "neutral"}>{u.role}</Badge>{!u.active && <Badge tone="red">Disabled</Badge>}{u.id === me.id && <Badge tone="teal">You</Badge>}<span className="text-xs">Last sign-in: {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "never"}</span></span>}>
            <AdminForm action={saveUser} submitLabel="Update user">
              <input type="hidden" name="id" value={u.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name"><Input name="name" defaultValue={u.name} /></Field>
                <Field label="Email"><Input type="email" name="email" defaultValue={u.email} /></Field>
                <Field label="Role"><Select name="role" defaultValue={u.role}><option value="marketing">Marketing</option><option value="admin">Administrator</option></Select></Field>
                <Field label="Mobile" hint="The IVR rings this number for click-to-call from a lead"><Input name="phone" defaultValue={u.phone ?? ""} inputMode="tel" placeholder="98300 12345" /></Field>
                <Field label="New password" hint="Leave blank to keep the current password"><Input type="password" name="password" autoComplete="new-password" minLength={10} /></Field>
              </div>
              <Checkbox name="active" label="Active" defaultChecked={u.active} />
            </AdminForm>
          </Card>
        ))}
        <Card title="Add a user">
          <AdminForm action={saveUser} submitLabel="Create user">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name *"><Input name="name" required /></Field>
              <Field label="Email *"><Input type="email" name="email" required /></Field>
              <Field label="Role"><Select name="role" defaultValue="marketing"><option value="marketing">Marketing</option><option value="admin">Administrator</option></Select></Field>
              <Field label="Mobile" hint="For click-to-call from leads"><Input name="phone" inputMode="tel" placeholder="98300 12345" /></Field>
              <Field label="Initial password *" hint="At least 10 characters"><Input type="password" name="password" required minLength={10} autoComplete="new-password" /></Field>
            </div>
            <Checkbox name="active" label="Active" defaultChecked />
          </AdminForm>
        </Card>
      </div>
    </>
  );
}
