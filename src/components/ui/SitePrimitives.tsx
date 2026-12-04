"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";

interface PrimaryButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "lime" | "aubergine" | "outline-dark" | "outline-light";
  size?: "md" | "lg";
  className?: string;
  trackingLabel?: string;
  trackingEvent?: string;
  audience?: string;
}

export function AgencyButton({
  href,
  children,
  variant = "lime",
  size = "md",
  className,
  trackingLabel,
  trackingEvent = "cta_click",
  audience = "",
}: PrimaryButtonProps) {
  const styles = {
    lime: "bg-[#D5F36A] text-[#24132F] border border-[#D5F36A] hover:bg-white hover:border-white",
    aubergine:
      "bg-[#24132F] text-[#D5F36A] border border-[#24132F] hover:bg-[#321b41]",
    "outline-dark":
      "bg-transparent text-[#252525] border border-[#252525]/30 hover:border-[#24132F] hover:bg-[#24132F] hover:text-[#D5F36A]",
    "outline-light":
      "bg-transparent text-white border border-white/30 hover:border-[#D5F36A] hover:text-[#D5F36A]",
  }[variant];

  const sizing =
    size === "lg"
      ? "px-7 py-4 text-sm md:text-base"
      : "px-5 py-3 text-sm";

  return (
    <Link
      href={href}
      onClick={() =>
        trackEvent({
          eventName: trackingEvent,
          label: trackingLabel || (typeof children === "string" ? children : href),
          audience,
        })
      }
      className={cn(
        "group inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200",
        styles,
        sizing,
        className
      )}
    >
      <span>{children}</span>
      <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  annotation,
  surface = "white",
  align = "left",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  annotation?: string;
  surface?: "white" | "ivory" | "aubergine";
  align?: "left" | "center";
}) {
  const isDark = surface === "aubergine";
  return (
    <div
      className={cn(
        "max-w-3xl mb-12 md:mb-14",
        align === "center" ? "mx-auto text-center" : ""
      )}
    >
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 mb-4",
          align === "center" ? "justify-center" : ""
        )}
      >
        <span
          className={cn(
            "inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.14em] border",
            isDark
              ? "border-[#D5F36A]/45 text-[#D5F36A] bg-[#D5F36A]/10"
              : "border-[#24132F]/20 text-[#24132F] bg-[#24132F]/5"
          )}
        >
          {eyebrow}
        </span>
        {annotation ? (
          <span
            className={cn(
              "font-accent text-xl leading-none",
              isDark ? "text-[#E7A17B]" : "text-[#24132F]/75"
            )}
          >
            {annotation}
          </span>
        ) : null}
      </div>
      <h2
        className={cn(
          "font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.08]",
          isDark ? "text-white" : "text-[#24132F]"
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4 text-base md:text-lg leading-relaxed",
            isDark ? "text-white/75" : "text-[#252525]/75"
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function ClassificationBadge({
  classification,
  dark = false,
}: {
  classification: "CLIENT" | "INTERNAL" | "CONCEPT" | string;
  dark?: boolean;
}) {
  const map: Record<string, { label: string; style: string }> = {
    CONCEPT: {
      label: "Concept Project",
      style: dark
        ? "bg-[#E7A17B]/20 text-[#E7A17B] border-[#E7A17B]/40"
        : "bg-[#E7A17B]/20 text-[#24132F] border-[#E7A17B]",
    },
    INTERNAL: {
      label: "Internal Agency Project",
      style: dark
        ? "bg-white/10 text-white border-white/25"
        : "bg-[#24132F]/10 text-[#24132F] border-[#24132F]/25",
    },
    CLIENT: {
      label: "Client Project",
      style: dark
        ? "bg-[#D5F36A]/20 text-[#D5F36A] border-[#D5F36A]/45"
        : "bg-[#D5F36A] text-[#24132F] border-[#24132F]/20",
    },
  };
  const badge = map[classification] || map.CONCEPT;
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] border",
        badge.style
      )}
    >
      {badge.label}
    </span>
  );
}
