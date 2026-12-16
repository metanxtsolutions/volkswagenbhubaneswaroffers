import { Suspense } from "react";
import { Sidebar } from "@/components/admin/sidebar";
import { requireAdmin } from "@/lib/auth/dal";

/** The admin area is always rendered per request for the signed-in user. */
export const instant = false;

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <Suspense fallback={<div className="fixed inset-y-0 left-0 hidden w-64 bg-vw-blue lg:block" aria-hidden />}>
        <AuthedSidebar />
      </Suspense>
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>{children}</Suspense>
        </main>
      </div>
    </>
  );
}

async function AuthedSidebar() {
  const user = await requireAdmin();
  return <Sidebar user={{ name: user.name, role: user.role }} />;
}
