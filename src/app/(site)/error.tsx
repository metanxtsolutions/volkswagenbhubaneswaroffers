"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="container-x grid min-h-[70vh] place-items-center pt-28 text-center">
      <div>
        <h1 className="h-section">Something went wrong</h1>
        <p className="mt-3 text-muted">Please try again. If the problem continues, call or WhatsApp us.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={reset} className="font-display rounded-full bg-vw-blue px-6 py-3 text-[13px] font-bold text-white">Try again</button>
          <Link href="/" className="font-display rounded-full border border-line px-6 py-3 text-[13px] font-bold">Home</Link>
        </div>
      </div>
    </section>
  );
}
