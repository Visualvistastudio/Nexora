"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown, ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";

interface SiteHeaderProps {
  agencyName: string;
  announcementEnabled?: boolean;
  announcementText?: string;
  announcementHref?: string;
  extraLinks?: Array<{ label: string; href: string }>;
}

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  {
    label: "Solutions",
    href: "/solutions",
    children: [
      {
        label: "E-commerce Growth",
        description: "Shopify storefronts, CRO & Klaviyo retention",
        href: "/solutions/ecommerce-growth",
      },
      {
        label: "Business Growth",
        description: "Websites, landing pages & lead generation",
        href: "/solutions/business-growth",
      },
    ],
  },
  { label: "Our Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
];

export function NexoraLogo({ light = false }: { light?: boolean }) {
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
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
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
        Nexora
      </span>
    </span>
  );
}

export function SiteHeader({
  agencyName,
  announcementEnabled,
  announcementText,
  announcementHref,
  extraLinks = [],
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const prefersReduced = useReducedMotion();

  const navItems: Array<{
    label: string;
    href: string;
    children?: Array<{ label: string; description: string; href: string }>;
  }> = [...NAV_LINKS, ...extraLinks];

  const mobileOpen = openMenuPath === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuPath(null);
        setSolutionsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 w-full">
      {announcementEnabled && announcementText ? (
        <div className="bg-[#D5F36A] text-[#000000] border-b border-[#000000]/15 px-4 py-2 text-center text-xs font-semibold">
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
        className={cn(
          "transition-all duration-300 border-b",
          scrolled
            ? "bg-[#000000]/95 backdrop-blur-md border-white/15"
            : "bg-[#000000] border-white/10"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label={`${agencyName} Home`}
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5F36A] rounded-lg"
          >
            <NexoraLogo light />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);

              if (item.children) {
                return (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setSolutionsOpen(true)}
                    onMouseLeave={() => setSolutionsOpen(false)}
                  >
                    <button
                      type="button"
                      aria-expanded={solutionsOpen}
                      aria-haspopup="true"
                      onClick={() => setSolutionsOpen((prev) => !prev)}
                      className={cn(
                        "inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer",
                        isActive
                          ? "text-[#D5F36A]"
                          : "text-white/85 hover:text-white"
                      )}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={cn(
                          "w-3.5 h-3.5 transition-transform duration-200",
                          solutionsOpen ? "rotate-180" : ""
                        )}
                      />
                    </button>

                    <AnimatePresence>
                      {solutionsOpen ? (
                        <motion.div
                          initial={
                            prefersReduced
                              ? { opacity: 1 }
                              : { opacity: 0, y: 8 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            prefersReduced
                              ? { opacity: 0 }
                              : { opacity: 0, y: 6 }
                          }
                          transition={{ duration: 0.18 }}
                          className="absolute left-0 top-full pt-2 w-80 z-50"
                        >
                          <div className="rounded-2xl bg-[#000000] border border-white/20 p-2 shadow-2xl">
                            {item.children.map((sub) => (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={() => {
                                  setSolutionsOpen(false);
                                  trackEvent({
                                    eventName: "nav_solution_click",
                                    label: sub.label,
                                  });
                                }}
                                className="block rounded-xl p-3 hover:bg-white/[0.06] border border-transparent hover:border-[#D5F36A]/40 transition-colors"
                              >
                                <p className="font-display text-sm font-bold text-[#D5F36A]">
                                  {sub.label}
                                </p>
                                <p className="text-xs text-white/70 mt-0.5">
                                  {sub.description}
                                </p>
                              </Link>
                            ))}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-3.5 py-2 rounded-full text-sm font-medium transition-colors",
                    isActive
                      ? "text-[#D5F36A] bg-white/[0.06]"
                      : "text-white/85 hover:text-white hover:bg-white/[0.04]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop CTA + Mobile Toggle */}
          <div className="flex items-center gap-3">
            <Link
              href="/start-a-project"
              onClick={() =>
                trackEvent({
                  eventName: "start_project_click",
                  label: "header_cta",
                })
              }
              className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#D5F36A] text-[#000000] text-sm font-bold hover:bg-white transition-colors"
            >
              <span>Start a Project</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() =>
                setOpenMenuPath((prev) =>
                  prev === pathname ? null : pathname || "/"
                )
              }
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/25 text-white hover:border-[#D5F36A] hover:text-[#D5F36A] transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden bg-[#000000] border-b border-white/15 overflow-hidden"
          >
            <nav
              aria-label="Mobile Navigation"
              className="px-4 py-6 space-y-2 max-w-7xl mx-auto"
            >
              <Link
                href="/"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                Home
              </Link>
              <Link
                href="/services"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                Services
              </Link>
              <div className="pl-3 space-y-1 border-l border-white/15 ml-4 my-2">
                <Link
                  href="/solutions/ecommerce-growth"
                  className="block px-4 py-2.5 rounded-xl text-[#D5F36A] hover:bg-white/[0.06] text-sm font-semibold"
                >
                  E-commerce Growth
                </Link>
                <Link
                  href="/solutions/business-growth"
                  className="block px-4 py-2.5 rounded-xl text-[#D5F36A] hover:bg-white/[0.06] text-sm font-semibold"
                >
                  Business Growth
                </Link>
              </div>
              <Link
                href="/work"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                Our Work
              </Link>
              <Link
                href="/about"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                About
              </Link>
              <Link
                href="/testimonials"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                Testimonials
              </Link>
              <Link
                href="/insights"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                Insights
              </Link>
              <Link
                href="/contact"
                className="block px-4 py-3 rounded-xl text-white hover:bg-white/[0.06] font-medium"
              >
                Contact
              </Link>
              {extraLinks.map((extra) => (
                <Link
                  key={extra.href}
                  href={extra.href}
                  className="block px-4 py-3 rounded-xl text-[#D5F36A] hover:bg-white/[0.06] font-medium"
                >
                  {extra.label}
                </Link>
              ))}
              <div className="pt-3">
                <Link
                  href="/start-a-project"
                  onClick={() =>
                    trackEvent({
                      eventName: "start_project_click",
                      label: "mobile_drawer_cta",
                    })
                  }
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-full bg-[#D5F36A] text-[#000000] font-bold text-sm"
                >
                  <span>Start a Project</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
