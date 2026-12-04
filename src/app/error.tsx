"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="min-h-[60vh] bg-[#F7F5EF] flex items-center justify-center px-4 py-20">
      <div className="max-w-lg rounded-3xl border border-[#252525]/15 bg-white p-8 text-center space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-[#24132F] text-[#D5F36A] text-xs font-bold uppercase">
          Temporary Issue
        </span>
        <h2 className="font-display text-2xl font-bold text-[#24132F]">
          Something unexpected occurred while loading this page.
        </h2>
        <p className="text-sm text-[#252525]/75">
          Please try reloading, or return to the homepage.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-[#24132F] text-[#D5F36A] text-xs font-bold cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full border border-[#252525]/25 text-xs font-semibold text-[#24132F]"
          >
            Home
          </Link>
        </div>
      </div>
    </section>
  );
}
