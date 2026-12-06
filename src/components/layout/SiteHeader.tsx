"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown, ArrowUpRight, Phone, Mail } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import {
  DEFAULT_HEADER_CONFIG,
  DEFAULT_PRIMARY_MENU_ITEMS,
} from "@/lib/studio/theme-defaults";
import type { HeaderConfig, NavMenuItem } from "@/lib/studio/theme-types";

interface SiteHeaderProps {
  agencyName: string;
  announcementEnabled?: boolean;
  announcementText?: string;
  announcementHref?: string;
  extraLinks?: Array<{ label: string; href: string }>;
  headerConfig?: HeaderConfig;
  menuItems?: NavMenuItem[];
  isPreview?: boolean;
  hasAdminBar?: boolean;
}

export function NexoraLogo({
  light = false,
  companyName = "Nexora",
}: {
  light?: boolean;
  companyName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center border transition-colors",
          light
            ? "bg-[#D5F36A] border-[#D5F36A] text-[#000000]"
            : "bg-[#000000] border-[#000000] text-[#D5F36A]"
        )}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M2.5 13V3L8.2 9.8L13.5 3V13"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="3" r="1.4" fill="#E7A17B" />
        </svg>
      </span>
      <span
        className={cn(
          "font-display text-xl font-bold tracking-tight",
          light ? "text-white" : "text-[#000000]"
        )}
      >
        {companyName || "Nexora"}
      </span>
    </span>
  );
}

export function BrandLogoView({
  config,
  fallbackName,
  isDarkBg = true,
  isMobileView = false,
}: {
  config: HeaderConfig;
  fallbackName: string;
  isDarkBg?: boolean;
  isMobileView?: boolean;
}) {
  const brandTitle = config.companyName || fallbackName || "Nexora";
  if (config.logoMode === "text") {
    return (
      <span
        className="font-display text-xl font-extrabold tracking-tight"
        style={{ color: config.textColor || (isDarkBg ? "#FFFFFF" : "#000000") }}
      >
        {brandTitle}
      </span>
    );
  }

  const chosenImg =
    (isMobileView && config.mobileLogoUrl) ||
    (isDarkBg ? config.lightLogoUrl || config.logoImageUrl : config.darkLogoUrl || config.logoImageUrl) ||
    config.logoImageUrl;

  if (config.logoMode === "image" && chosenImg?.trim()) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={chosenImg}
        alt={config.logoAlt || brandTitle}
        style={{
          width: config.logoWidthPx ? `${config.logoWidthPx}px` : "auto",
          height: config.logoHeightPx ? `${config.logoHeightPx}px` : "36px",
        }}
        className="object-contain max-h-12"
      />
    );
  }

  return <NexoraLogo light={isDarkBg} companyName={brandTitle} />;
}

export function SiteHeader({
  agencyName,
  announcementEnabled,
  announcementText,
  announcementHref,
  extraLinks = [],
  headerConfig,
  menuItems,
  isPreview = false,
  hasAdminBar = false,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const cfg: HeaderConfig = { ...DEFAULT_HEADER_CONFIG, ...(headerConfig || {}) };
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const lastScrollY = useRef(0);
  const prefersReduced = useReducedMotion();

  const baseMenu = (menuItems && menuItems.length > 0
    ? menuItems
    : DEFAULT_PRIMARY_MENU_ITEMS
  ).filter((item) => !item.hidden);

  const existingHrefs = new Set(baseMenu.map((m) => m.href));
  const mergedItems: NavMenuItem[] = [
    ...baseMenu,
    ...extraLinks
      .filter((l) => !existingHrefs.has(l.href))
      .map((l) => ({
        id: `extra-${l.href}`,
        label: l.label,
        href: l.href,
      })),
  ];

  const mobileOpen = openMenuPath === pathname;

  useEffect(() => {
    if (isPreview) return;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 18);
      if (cfg.hideOnScrollDown && y > 96) {
        setHiddenOnScroll(y > lastScrollY.current);
      } else {
        setHiddenOnScroll(false);
      }
      lastScrollY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [cfg.hideOnScrollDown, isPreview]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuPath(null);
        setOpenDropdownId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!isPreview && pathname?.startsWith("/admin")) {
    return null;
  }

  const bgColor = cfg.transparent && !scrolled
    ? "transparent"
    : cfg.backgroundColor || "#000000";
  const textColor = cfg.textColor || "#FFFFFF";
  const accentColor = cfg.accentColor || "#D5F36A";
  const isDarkBg =
    bgColor === "transparent" ||
    bgColor.toLowerCase() === "#000000" ||
    bgColor.toLowerCase() === "#252525";

  const barHeight =
    cfg.shrinkOnScroll && scrolled
      ? Math.max(54, (cfg.heightPx || 72) - 12)
      : cfg.heightPx || 72;

  const isCenteredNav = cfg.layout === "logo-left-nav-center-cta";
  const isStackedCenter = cfg.layout === "logo-center-nav-below";

  const NavLinksBlock = (
    <nav
      aria-label="Primary Navigation"
      className={cn(
        "hidden lg:flex items-center gap-1",
        isCenteredNav && "justify-center flex-1",
        isStackedCenter && "justify-center pt-2"
      )}
    >
      {mergedItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : Boolean(pathname?.startsWith(item.href));
        const hasDropdown =
          Boolean(item.children && item.children.filter((c) => !c.hidden).length > 0) ||
          Boolean(item.isMegaMenu && item.megaColumns && item.megaColumns.length > 0);
        const isOpen = openDropdownId === item.id;

        if (hasDropdown) {
          const hoverHandlers =
            item.megaOpenTrigger === "click"
              ? {}
              : {
                  onMouseEnter: () => setOpenDropdownId(item.id),
                  onMouseLeave: () => setOpenDropdownId(null),
                };

          return (
            <div key={item.id} className="relative" {...hoverHandlers}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-haspopup="true"
                onClick={() => setOpenDropdownId(isOpen ? null : item.id)}
                style={{ color: isActive ? accentColor : textColor }}
                className={cn(
                  "inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer opacity-90 hover:opacity-100",
                  item.cssClass
                )}
              >
                <span>{item.label}</span>
                {item.badge ? (
                  <span
                    style={{ backgroundColor: accentColor, color: "#000000" }}
                    className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase"
                  >
                    {item.badge}
                  </span>
                ) : null}
                <ChevronDown
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-200",
                    isOpen ? "rotate-180" : ""
                  )}
                />
              </button>

              <AnimatePresence>
                {isOpen ? (
                  <motion.div
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    transition={{ duration: 0.16 }}
                    className={cn(
                      "absolute left-0 top-full pt-2 z-50",
                      item.isMegaMenu ? "w-[560px] max-w-[90vw]" : "w-80"
                    )}
                  >
                    <div
                      style={{ backgroundColor: bgColor === "transparent" ? "#000000" : bgColor }}
                      className="rounded-2xl border border-white/20 p-3 shadow-2xl"
                    >
                      {item.isMegaMenu && item.megaColumns?.length ? (
                        <div
                          className={cn(
                            "grid gap-4",
                            item.megaColumns.length >= 3
                              ? "grid-cols-3"
                              : item.megaColumns.length === 2
                              ? "grid-cols-2"
                              : "grid-cols-1"
                          )}
                        >
                          {item.megaColumns.map((col) => (
                            <div key={col.id} className="space-y-2 p-2">
                              <p
                                style={{ color: accentColor }}
                                className="text-[11px] font-bold uppercase tracking-wider"
                              >
                                {col.heading}
                              </p>
                              <div className="space-y-1.5">
                                {col.links.map((lk) => (
                                  <Link
                                    key={lk.id}
                                    href={lk.href}
                                    onClick={() => setOpenDropdownId(null)}
                                    className="block rounded-lg p-2 hover:bg-white/[0.06] transition-colors"
                                  >
                                    <span
                                      style={{ color: textColor }}
                                      className="font-display text-xs font-bold block"
                                    >
                                      {lk.label}
                                      {lk.badge ? (
                                        <span
                                          style={{ backgroundColor: accentColor, color: "#000000" }}
                                          className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold"
                                        >
                                          {lk.badge}
                                        </span>
                                      ) : null}
                                    </span>
                                    {lk.description ? (
                                      <span className="block text-[11px] opacity-65 mt-0.5">
                                        {lk.description}
                                      </span>
                                    ) : null}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {(item.children || [])
                            .filter((c) => !c.hidden)
                            .map((sub) => (
                              <Link
                                key={sub.id}
                                href={sub.href}
                                target={sub.openInNewTab ? "_blank" : undefined}
                                rel={sub.openInNewTab ? "noopener noreferrer" : undefined}
                                onClick={() => {
                                  setOpenDropdownId(null);
                                  trackEvent({
                                    eventName: "nav_solution_click",
                                    label: sub.label,
                                  });
                                }}
                                className="block rounded-xl p-3 hover:bg-white/[0.06] border border-transparent hover:border-[#D5F36A]/40 transition-colors"
                              >
                                <p
                                  style={{ color: accentColor }}
                                  className="font-display text-sm font-bold"
                                >
                                  {sub.label}
                                </p>
                                {sub.description ? (
                                  <p
                                    style={{ color: textColor }}
                                    className="text-xs opacity-70 mt-0.5"
                                  >
                                    {sub.description}
                                  </p>
                                ) : null}
                              </Link>
                            ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        }

        return (
          <Link
            key={item.id}
            href={item.href}
            target={item.openInNewTab ? "_blank" : undefined}
            rel={item.openInNewTab ? "noopener noreferrer" : undefined}
            style={{
              color: isActive ? accentColor : textColor,
            }}
            className={cn(
              "px-3.5 py-2 rounded-full text-sm font-medium transition-colors opacity-90 hover:opacity-100",
              isActive && "bg-white/[0.07]",
              item.cssClass
            )}
          >
            <span>{item.label}</span>
            {item.badge ? (
              <span
                style={{ backgroundColor: accentColor, color: "#000000" }}
                className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase"
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <header
      className={cn(
        "w-full z-40 transition-transform duration-300",
        cfg.sticky && !isPreview
          ? hasAdminBar &&
            !pathname?.startsWith("/admin") &&
            !pathname?.startsWith("/preview")
            ? "sticky top-10"
            : "sticky top-0"
          : "relative",
        hiddenOnScroll && !isPreview && "-translate-y-full"
      )}
    >
      {cfg.showAnnouncement && announcementEnabled && announcementText ? (
        <div
          style={{ backgroundColor: accentColor, color: "#000000" }}
          className="border-b border-[#000000]/15 px-4 py-2 text-center text-xs font-semibold"
        >
          {announcementHref ? (
            <Link href={announcementHref} className="hover:underline">
              {announcementText}
            </Link>
          ) : (
            <span>{announcementText}</span>
          )}
        </div>
      ) : null}

      <div
        style={{ backgroundColor: bgColor, color: textColor }}
        className={cn(
          "transition-all duration-300 border-b",
          isDarkBg ? "border-white/15" : "border-[#252525]/15",
          scrolled && bgColor !== "transparent" && "backdrop-blur-md"
        )}
      >
        <div
          style={{ minHeight: `${barHeight}px` }}
          className={cn(
            "px-4 sm:px-6 lg:px-8 mx-auto py-2",
            cfg.maxWidth === "full" ? "w-full" : "max-w-7xl",
            isStackedCenter
              ? "flex flex-col items-center justify-center gap-2"
              : "flex items-center justify-between gap-4"
          )}
        >
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/"
              aria-label={`${cfg.companyName || agencyName} Home`}
              className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5F36A] rounded-lg"
            >
              <span className="hidden sm:inline-flex">
                <BrandLogoView
                  config={cfg}
                  fallbackName={agencyName}
                  isDarkBg={isDarkBg}
                  isMobileView={false}
                />
              </span>
              <span className="inline-flex sm:hidden">
                <BrandLogoView
                  config={cfg}
                  fallbackName={agencyName}
                  isDarkBg={isDarkBg}
                  isMobileView={true}
                />
              </span>
            </Link>

            {cfg.showPhone && cfg.phoneText ? (
              <a
                href={`tel:${cfg.phoneText}`}
                className="hidden xl:inline-flex items-center gap-1 text-xs opacity-75 hover:opacity-100"
              >
                <Phone className="w-3 h-3" />
                <span>{cfg.phoneText}</span>
              </a>
            ) : null}
            {cfg.showEmail && cfg.emailText ? (
              <a
                href={`mailto:${cfg.emailText}`}
                className="hidden xl:inline-flex items-center gap-1 text-xs opacity-75 hover:opacity-100"
              >
                <Mail className="w-3 h-3" />
                <span>{cfg.emailText}</span>
              </a>
            ) : null}
          </div>

          {cfg.layout !== "minimal" ? NavLinksBlock : null}

          {/* CTA + Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            {cfg.ctaEnabled ? (
              <Link
                href={cfg.ctaHref || "/start-a-project"}
                onClick={() =>
                  trackEvent({
                    eventName: "start_project_click",
                    label: "header_cta",
                  })
                }
                style={{
                  backgroundColor: cfg.ctaBgColor || accentColor,
                  color: cfg.ctaTextColor || "#000000",
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-bold hover:opacity-90 transition-opacity"
              >
                <span>{cfg.ctaLabel || "Start a Project"}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            ) : null}

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() =>
                setOpenMenuPath((prev) =>
                  prev === pathname ? null : pathname || "/"
                )
              }
              style={{ color: textColor }}
              className={cn(
                "inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer",
                cfg.layout !== "minimal" && "lg:hidden",
                isDarkBg
                  ? "border-white/25 hover:border-[#D5F36A]"
                  : "border-[#252525]/25 hover:border-[#000000]"
              )}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Minimal Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            style={{
              backgroundColor: bgColor === "transparent" ? "#000000" : bgColor,
              color: textColor,
            }}
            className={cn(
              "border-b border-white/15 overflow-hidden",
              cfg.layout !== "minimal" && "lg:hidden"
            )}
          >
            <nav
              aria-label="Mobile Navigation"
              className="px-4 py-6 space-y-2 max-w-7xl mx-auto"
            >
              {mergedItems.map((item) => (
                <div key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() => setOpenMenuPath(null)}
                    className="block px-4 py-3 rounded-xl hover:bg-white/[0.06] font-medium"
                  >
                    {item.label}
                  </Link>
                  {item.children && item.children.filter((c) => !c.hidden).length > 0 ? (
                    <div className="pl-3 space-y-1 border-l border-white/15 ml-4 my-1">
                      {item.children
                        .filter((c) => !c.hidden)
                        .map((sub) => (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            onClick={() => setOpenMenuPath(null)}
                            style={{ color: accentColor }}
                            className="block px-4 py-2 rounded-xl hover:bg-white/[0.06] text-sm font-semibold"
                          >
                            {sub.label}
                          </Link>
                        ))}
                    </div>
                  ) : null}
                  {item.isMegaMenu && item.megaColumns?.length ? (
                    <div className="pl-3 space-y-1 border-l border-white/15 ml-4 my-1">
                      {item.megaColumns.flatMap((col) =>
                        col.links.map((lk) => (
                          <Link
                            key={lk.id}
                            href={lk.href}
                            onClick={() => setOpenMenuPath(null)}
                            style={{ color: accentColor }}
                            className="block px-4 py-2 rounded-xl hover:bg-white/[0.06] text-sm font-semibold"
                          >
                            {lk.label}
                          </Link>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>
              ))}

              {cfg.ctaEnabled ? (
                <div className="pt-3">
                  <Link
                    href={cfg.ctaHref || "/start-a-project"}
                    onClick={() => {
                      setOpenMenuPath(null);
                      trackEvent({
                        eventName: "start_project_click",
                        label: "mobile_drawer_cta",
                      });
                    }}
                    style={{
                      backgroundColor: cfg.ctaBgColor || accentColor,
                      color: cfg.ctaTextColor || "#000000",
                    }}
                    className="flex items-center justify-center gap-2 w-full py-3.5 rounded-full font-bold text-sm"
                  >
                    <span>{cfg.ctaLabel || "Start a Project"}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : null}
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
