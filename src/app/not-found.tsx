import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for has moved or no longer exists. Explore Volkswagen cars, book a test drive or contact Volkswagen Bhubaneswar.",
};

export default function NotFound() {
  return (
    <main className="studio-dark grid min-h-svh place-items-center px-6 py-16 text-center text-white">
      <div>
        <div className="mb-10 flex justify-center">
          <Logo />
        </div>
        <p className="eyebrow text-vw-cyan">404</p>
        <h1 className="h-display mt-4">This road doesn&apos;t go anywhere</h1>
        <p className="mx-auto mt-4 max-w-md text-white/70">The page you&apos;re looking for has moved or no longer exists.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClass("light", "lg")}>Go home</Link>
          <Link href="/cars" className={buttonClass("outline-light", "lg")}>Explore cars</Link>
        </div>
        <p className="mt-8 text-sm text-white/60">
          Or{" "}
          <Link href="/test-drive" className="font-semibold text-white underline underline-offset-4">book a test drive</Link>
          {" · "}
          <Link href="/contact" className="font-semibold text-white underline underline-offset-4">contact us</Link>
        </p>
      </div>
    </main>
  );
}
