"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { getCookieConsent, setCookieConsent } from "@/lib/analytics";

function subscribe(callback: () => void) {
  window.addEventListener("nexora-consent-change", callback);
  return () => window.removeEventListener("nexora-consent-change", callback);
}

export function AnalyticsAndConsent({ gaId }: { gaId?: string }) {
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const consent = useSyncExternalStore(
    subscribe,
    () => getCookieConsent(),
    () => null
  );

  const choose = (pref: "all" | "essential") => {
    setCookieConsent(pref);
    window.dispatchEvent(new Event("nexora-consent-change"));
  };

  return (
    <>
      {gaId && consent === "all" ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', { anonymize_ip: true });
            `}
          </Script>
        </>
      ) : null}

      {isClient && consent === null ? (
        <div
          role="dialog"
          aria-label="Cookie preferences"
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 rounded-2xl bg-[#24132F] text-white border border-white/20 p-5 shadow-2xl"
        >
          <p className="font-display text-sm font-bold tracking-wide text-[#D5F36A] mb-1.5">
            Privacy &amp; Analytics
          </p>
          <p className="text-xs leading-relaxed text-white/80 mb-4">
            We use essential cookies to keep forms and security working smoothly,
            and optional privacy-conscious analytics to improve customer
            journeys. Review our{" "}
            <Link
              href="/cookie-policy"
              className="underline text-[#D5F36A] hover:text-white"
            >
              Cookie Policy
            </Link>
            .
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => choose("all")}
              className="px-4 py-2 rounded-full bg-[#D5F36A] text-[#24132F] text-xs font-bold hover:bg-white transition-colors cursor-pointer"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => choose("essential")}
              className="px-4 py-2 rounded-full border border-white/25 text-white text-xs font-medium hover:border-[#D5F36A] transition-colors cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
