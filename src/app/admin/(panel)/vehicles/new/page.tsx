import { AdminHeader } from "@/components/admin/ui";
import { VehicleForm } from "@/components/admin/vehicle-form";
import { requireAdmin } from "@/lib/auth/dal";

export const metadata = { title: "New vehicle" };

export default async function NewVehicle() {
  await requireAdmin();
  return (
    <>
      <AdminHeader back={{ href: "/admin/vehicles", label: "Vehicles" }} title="Add a vehicle" subtitle="Use only information published by Volkswagen India (volkswagen.co.in)." />
      <VehicleForm />
    </>
  );
}
