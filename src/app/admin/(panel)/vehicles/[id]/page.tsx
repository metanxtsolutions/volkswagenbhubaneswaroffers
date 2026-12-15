import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/client";
import { AdminHeader } from "@/components/admin/ui";
import { VehicleForm } from "@/components/admin/vehicle-form";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { deleteVehicle } from "@/lib/admin/actions/vehicles";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "Edit vehicle" };

export default async function EditVehicle({ params, searchParams }: PageProps<"/admin/vehicles/[id]">) {
  const user = await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [v] = await db.select().from(vehicles).where(eq(vehicles.id, Number(id) || 0)).limit(1);
  if (!v) notFound();
  return (
    <>
      <AdminHeader
        back={{ href: "/admin/vehicles", label: "Vehicles" }}
        title={v.name}
        subtitle={sp.created ? "Vehicle created." : `Last updated ${v.updatedAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`}
        actions={
          <>
            <a href={`/cars/${v.slug}`} target="_blank" className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold">View page</a>
            {user.role === "admin" && (
              <form action={deleteVehicle}>
                <input type="hidden" name="id" value={v.id} />
                <ConfirmButton message={`Delete ${v.name}? Consider unpublishing instead.`}>Delete</ConfirmButton>
              </form>
            )}
          </>
        }
      />
      <VehicleForm v={v} />
    </>
  );
}
