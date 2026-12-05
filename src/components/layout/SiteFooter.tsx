"use client";

import React from "react";
import Link from "next/link";
import { Mail, ArrowUpRight, ArrowUp } from "lucide-react";
import { NexoraLogo } from "@/components/layout/SiteHeader";
import { cn } from "@/lib/cn";
import type { ParsedSiteSettings } from "@/lib/cms";
import { DEFAULT_FOOTER_CONFIG } from "@/lib/studio/theme-defaults";
import type { FooterConfig, NavMenuItem } from "@/lib/studio/theme-types";

export function SiteFooter({
  settings,
  footerConfig,
  menusBySlug,
}: {
  settings: ParsedSiteSettings;
  footerConfig?: FooterConfig;
  menusBySlug?: Record<string, NavMenuItem[]>;
}) {
  const cfg: FooterConfig = { ...DEFAULT_FOOTER_CONFIG, ...(footerConfig || {}) };
  const bgColor = cfg.backgroundColor || "#000000";
  const textColor = cfg.textColor || "#FFFFFF";
  const accentColor = cfg.accentColor || "#D5F36A";
  const isDarkBg =
    bgColor.toLowerCase() === "#000000" || bgColor.toLowerCase() === "#252525";

  const socialItems =
    cfg.socialLinks && cfg.socialLinks.length > 0
      ? cfg.socialLinks.filter((s) => s.url?.trim())
      : Object.entries(settings.socialLinks || {})
          .filter(([, url]) => Boolean(url && url.trim().length > 0))
          .map(([network, url], idx) => ({
            id: `soc-${idx}`,
            network,
            url: url || "",
          }));

  const emailToShow = cfg.contactEmail || settings.contactEmail;
  const phoneToShow = cfg.contactPhone || settings.contactPhone;
  const addressToShow = cfg.businessAddress || settings.businessAddress;
  const descriptionToShow = cfg.description || settings.footerDescription;
  const columns = cfg.columns || [];

  const totalGridCols = Math.min(5, 1 + columns.length);
  const gridClass =
    totalGridCols <= 2
      ? "lg:grid-cols-2"
      : totalGridCols === 3
      ? "lg:grid-cols-3"
      : totalGridCols === 4
      ? "lg:grid-cols-4"
      : "lg:grid-cols-5";

  return (
    <footer
      style={{
        backgroundColor: bgColor,
        backgroundImage: cfg.gradientCss || undefined,
        color: textColor,
      }}
      className={cn(
        "border-t",
        isDarkBg ? "border-white/15" : "border-[#252525]/15"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className={cn("grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-8", gridClass)}>
          {/* Brand Column */}
          <div className="space-y-5">
            {cfg.logoMode !== "none" ? (
              <Link href="/" className="inline-block">
                {cfg.logoMode === "image" && cfg.logoImageUrl?.trim() ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={cfg.logoImageUrl}
                    alt={cfg.logoAlt || cfg.companyName || settings.agencyName}
                    style={{ width: `${cfg.logoWidthPx || 132}px` }}
                    className="object-contain max-h-12"
                  />
                ) : cfg.logoMode === "text" ? (
                  <span
                    style={{ color: textColor }}
                    className="font-display text-2xl font-extrabold tracking-tight"
                  >
                    {cfg.companyName || settings.agencyName}
                  </span>
                ) : (
                  <NexoraLogo
                    light={isDarkBg}
                    companyName={cfg.companyName || settings.agencyName}
                  />
                )}
              </Link>
            ) : null}

            <p className="text-sm leading-relaxed opacity-75 max-w-sm">
              {descriptionToShow}
            </p>

            <div className="pt-1 space-y-2 text-sm">
              {emailToShow ? (
                <a
                  href={`mailto:${emailToShow}`}
                  style={{ color: accentColor }}
                  className="inline-flex items-center gap-2 hover:underline"
                >
                  <Mail className="w-4 h-4" />
                  <span>{emailToShow}</span>
                </a>
              ) : null}
              {phoneToShow ? <p className="opacity-70">{phoneToShow}</p> : null}
              {addressToShow ? <p className="opacity-70">{addressToShow}</p> : null}
            </div>

            {cfg.showSocialLinks && socialItems.length > 0 ? (
              <div className="flex flex-wrap gap-2.5 pt-2">
                {socialItems.map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-full border border-current/20 text-xs uppercase tracking-wider opacity-80 hover:opacity-100 transition-opacity"
                  >
                    {soc.network}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {/* Dynamic Footer Columns */}
          {columns.map((col) => {
            if (col.type === "cta") {
              return (
                <div key={col.id}>
                  <div className="rounded-2xl border border-current/15 bg-white/[0.04] p-6 space-y-4">
                    {col.ctaEyebrow ? (
                      <p className="font-accent text-xl text-[#E7A17B]">
                        {col.ctaEyebrow}
                      </p>
                    ) : null}
                    <p className="font-display text-lg font-bold leading-snug">
                      {col.ctaHeading || "Start a project tailored to your goals."}
                    </p>
                    <Link
                      href={col.ctaButtonHref || "/start-a-project"}
                      style={{
                        backgroundColor: accentColor,
                        color: "#000000",
                      }}
                      className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-full text-sm font-bold hover:opacity-90 transition-opacity"
                    >
                      <span>{col.ctaButtonLabel || "Start a Project"}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            }

            if (col.type === "custom-html") {
              return (
                <div key={col.id} className="space-y-3">
                  <h3
                    style={{ color: accentColor }}
                    className="font-display text-xs font-bold uppercase tracking-[0.14em]"
                  >
                    {col.title}
                  </h3>
                  <div
                    className="text-sm opacity-80"
                    dangerouslySetInnerHTML={{
                      __html: (col.html || "").replace(
                        /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
                        ""
                      ),
                    }}
                  />
                </div>
              );
            }

            const linksList =
              col.type === "menu" && col.menuSlug && menusBySlug?.[col.menuSlug]
                ? menusBySlug[col.menuSlug]
                    .filter((m) => !m.hidden)
                    .map((m) => ({
                      id: m.id,
                      label: m.label,
                      href: m.href,
                      openInNewTab: m.openInNewTab,
                    }))
                : col.links || [];

            return (
              <div key={col.id} className="space-y-3">
                <h3
                  style={{ color: accentColor }}
                  className="font-display text-xs font-bold uppercase tracking-[0.14em]"
                >
                  {col.title}
                </h3>
                <ul className="space-y-2.5 text-sm opacity-75">
                  {linksList.map((lk) => (
                    <li key={lk.id}>
                      <Link
                        href={lk.href}
                        target={lk.openInNewTab ? "_blank" : undefined}
                        rel={lk.openInNewTab ? "noopener noreferrer" : undefined}
                        className="hover:opacity-100 hover:underline transition-opacity"
                      >
                        {lk.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-14 pt-8 border-t border-current/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs opacity-65">
          <p>
            {cfg.copyrightText ||
              `© ${new Date().getFullYear()} ${cfg.companyName || settings.agencyName}. All rights reserved.`}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {(cfg.legalLinks || []).map((lk) => (
              <Link key={lk.id} href={lk.href} className="hover:opacity-100 transition-opacity">
                {lk.label}
              </Link>
            ))}
            {cfg.showBackToTop ? (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex items-center gap-1 hover:opacity-100 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" />
                <span>Top</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </footer>
  );
}
