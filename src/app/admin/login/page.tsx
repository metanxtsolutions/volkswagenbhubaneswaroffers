import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="grid min-h-svh place-items-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-[var(--shadow-card)]">
        <p className="font-display text-xl font-normal text-vw-blue">Volkswagen Bhubaneswar <span className="text-xs font-medium tracking-[0.14em] text-muted uppercase">Admin</span></p>
        <h1 className="mt-6 font-display text-2xl font-light text-vw-blue">Admin sign in</h1>
        <p className="mt-1 mb-6 text-sm text-muted">For the Volkswagen Bhubaneswar team only.</p>
        <Suspense fallback={<LoginForm />}>
          <WithNext searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function WithNext({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const sp = await searchParams;
  return <LoginForm next={typeof sp.next === "string" ? sp.next : undefined} />;
}
