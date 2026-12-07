"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  Sparkles,
  Zap,
  ShieldCheck,
  Target,
  Layers,
  BarChart3,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  GripVertical,
  MailCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ProjectEnquiryWizard } from "@/components/enquiry/ProjectEnquiryWizard";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_PROJECTS,
} from "@/lib/default-data";
import type {
  BuilderColumn,
  BuilderSection,
  BuilderWidget,
  BuilderWidgetType,
} from "@/lib/page-builder";
import type { BuilderComponentRecord } from "@/lib/studio/theme-types";
import type { DynamicActiveRecord } from "@/lib/studio/data-binding";
import type { RegisteredRuntimeWidget } from "@/lib/plugins-sdk/types";

export interface ElementorLiveContext {
  budgetOptions?: string[];
  timelineOptions?: string[];
  notificationEmail?: string;
  componentsMap?: Record<string, BuilderComponentRecord>;
  siteFields?: Record<string, string>;
  activeRecord?: DynamicActiveRecord | null;
  services?: Array<{
    id?: string;
    slug: string;
    name: string;
    category: string;
    shortDescription: string;
    heroImage?: string;
  }>;
  projects?: Array<{
    id?: string;
    slug: string;
    name: string;
    classification?: string;
    industry: string;
    platform: string;
    shortDescription: string;
    coverImage?: string;
  }>;
  solutions?: Array<{
    id?: string;
    slug: string;
    name: string;
    audience: string;
    badge?: string;
    shortDescription: string;
    heroImage?: string;
  }>;
  articles?: Array<{
    id?: string;
    slug: string;
    title: string;
    category: string;
    author: string;
    summary: string;
    coverImage?: string;
  }>;
  testimonials?: Array<{
    id: string;
    customerName: string;
    company: string;
    role: string;
    quoteText: string;
    profileImage?: string;
    audienceSegment: string;
  }>;
  teamMembers?: Array<{
    id: string;
    name: string;
    jobTitle: string;
    category: string;
    biography: string;
    profileImage?: string;
  }>;
  customEntriesByType?: Record<
    string,
    Array<{
      id: string;
      slug: string;
      title: string;
      summary: string;
      featuredImage?: string;
      data?: Record<string, unknown>;
    }>
  >;
  pluginRuntime?: {
    registeredWidgets: RegisteredRuntimeWidget[];
    frontendCssBlocks: string[];
    frontendJsBlocks: string[];
    motionPresets?: Array<{ id: string; label: string; cssKeyframes: string; animationValue: string }>;
    activePluginSlugs: string[];
  };
}

export interface ElementorInteractiveProps {
  selectedSectionId: string | null;
  selectedColumnId: string | null;
  selectedWidgetId: string | null;
  onSelectSection: (sectionId: string) => void;
  onSelectColumn: (sectionId: string, columnId: string) => void;
  onSelectWidget: (sectionId: string, columnId: string, widgetId: string) => void;
  onMoveSection: (sectionId: string, direction: "up" | "down") => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onMoveWidget: (
    sectionId: string,
    columnId: string,
    widgetId: string,
    direction: "up" | "down"
  ) => void;
  onDuplicateWidget: (sectionId: string, columnId: string, widgetId: string) => void;
  onDeleteWidget: (sectionId: string, columnId: string, widgetId: string) => void;
  onDropWidget: (
    targetSectionId: string,
    targetColumnId: string,
    payload: { newType?: BuilderWidgetType; fromWidgetId?: string; fromSectionId?: string; fromColumnId?: string },
    targetWidgetId?: string
  ) => void;
  onRequestAddWidget: (sectionId: string, columnId: string) => void;
}

const ICONS = {
  sparkles: Sparkles,
  zap: Zap,
  shield: ShieldCheck,
  target: Target,
  layers: Layers,
  chart: BarChart3,
} as const;

function getYoutubeOrVimeoEmbed(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtu.be")
    ) {
      const id = parsed.hostname.includes("youtu.be")
        ? parsed.pathname.slice(1)
        : parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

function FaqWidgetView({
  items,
  isDarkSection,
}: {
  items: Array<{ question: string; answer: string }>;
  isDarkSection: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div
            key={`${idx}-${item.question}`}
            className={cn(
              "rounded-2xl border overflow-hidden transition-colors",
              isDarkSection
                ? "border-white/15 bg-white/[0.04]"
                : "border-[#252525]/15 bg-white"
            )}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span
                className={cn(
                  "font-display text-base font-bold",
                  isDarkSection ? "text-white" : "text-[#000000]"
                )}
              >
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 shrink-0 transition-transform",
                  open ? "rotate-180" : "",
                  isDarkSection ? "text-[#D5F36A]" : "text-[#000000]"
                )}
              />
            </button>
            {open ? (
              <div
                className={cn(
                  "px-5 pb-4 text-sm leading-relaxed",
                  isDarkSection ? "text-white/80" : "text-[#252525]/80"
                )}
              >
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function WidgetView({
  widget,
  isDarkSection,
  isEditor,
  liveContext,
}: {
  widget: BuilderWidget;
  isDarkSection: boolean;
  isEditor: boolean;
  liveContext?: ElementorLiveContext;
}) {
  const st = widget.style || {};
  const alignClass =
    st.textAlign === "center"
      ? "text-center"
      : st.textAlign === "right"
      ? "text-right"
      : "text-left";
  const fontFamilyClass =
    st.fontFamily === "accent"
      ? "font-accent"
      : st.fontFamily === "display"
      ? "font-display"
      : "font-sans";
  const padClass =
    st.padding === "lg"
      ? "p-6 sm:p-8"
      : st.padding === "md"
      ? "p-5"
      : st.padding === "sm"
      ? "p-3"
      : "";
  const radiusClass =
    st.borderRadius === "full"
      ? "rounded-full"
      : st.borderRadius === "2xl"
      ? "rounded-2xl"
      : st.borderRadius === "xl"
      ? "rounded-xl"
      : st.borderRadius === "md"
      ? "rounded-md"
      : "";

  const wrapperInlineStyle: React.CSSProperties = {
    ...(st.textColor ? { color: st.textColor } : {}),
    ...(st.backgroundColor ? { backgroundColor: st.backgroundColor } : {}),
    ...(st.borderColor ? { border: `1px solid ${st.borderColor}` } : {}),
    ...(typeof st.marginTop === "number" ? { marginTop: `${st.marginTop}px` } : {}),
    ...(typeof st.marginBottom === "number"
      ? { marginBottom: `${st.marginBottom}px` }
      : {}),
  };

  const c = widget.content || {};

  switch (widget.type) {
    case "heading": {
      const tag = String(c.tag || "h2");
      const eyebrow = String(c.eyebrow || "").trim();
      const text = String(c.text || "");
      const sizeMap: Record<string, string> = {
        sm: "text-base sm:text-lg",
        base: "text-xl sm:text-2xl",
        lg: "text-2xl sm:text-3xl",
        xl: "text-3xl sm:text-4xl",
        "2xl": "text-3xl sm:text-4xl lg:text-5xl",
        "3xl": "text-4xl sm:text-5xl",
        "4xl": "text-4xl sm:text-5xl lg:text-[3.5rem]",
      };
      const weightClass =
        st.fontWeight === "normal"
          ? "font-normal"
          : st.fontWeight === "medium"
          ? "font-medium"
          : st.fontWeight === "semibold"
          ? "font-semibold"
          : "font-bold";
      const headingClasses = cn(
        fontFamilyClass,
        sizeMap[st.fontSize || "3xl"] || "text-3xl sm:text-4xl",
        weightClass,
        "tracking-tight leading-[1.08]",
        !st.textColor && (isDarkSection ? "text-white" : "text-[#000000]")
      );

      const HeadingEl =
        tag === "h1" ? (
          <h1 className={headingClasses}>{text}</h1>
        ) : tag === "h3" ? (
          <h3 className={headingClasses}>{text}</h3>
        ) : tag === "h4" ? (
          <h4 className={headingClasses}>{text}</h4>
        ) : (
          <h2 className={headingClasses}>{text}</h2>
        );

      return (
        <div
          className={cn(alignClass, padClass, radiusClass)}
          style={wrapperInlineStyle}
        >
          {eyebrow ? (
            <span
              className={cn(
                "inline-block text-xs font-bold uppercase tracking-[0.16em] mb-3",
                isDarkSection ? "text-[#D5F36A]" : "text-[#000000]/70"
              )}
            >
              {eyebrow}
            </span>
          ) : null}
          {HeadingEl}
        </div>
      );
    }

    case "text": {
      const sizeClass =
        st.fontSize === "xl"
          ? "text-xl"
          : st.fontSize === "lg"
          ? "text-lg"
          : st.fontSize === "sm"
          ? "text-sm"
          : "text-base";
      return (
        <div
          className={cn(
            fontFamilyClass,
            sizeClass,
            alignClass,
            padClass,
            radiusClass,
            "leading-relaxed whitespace-pre-line",
            !st.textColor && (isDarkSection ? "text-white/80" : "text-[#252525]/80")
          )}
          style={wrapperInlineStyle}
        >
          {String(c.text || "")}
        </div>
      );
    }

    case "button": {
      const variant = String(c.variant || "lime");
      const btnStyles: Record<string, string> = {
        lime: "bg-[#D5F36A] text-[#000000] border border-[#D5F36A] hover:bg-white hover:text-[#000000]",
        black:
          "bg-[#000000] text-[#D5F36A] border border-[#000000] hover:bg-[#1A1A1A]",
        aubergine:
          "bg-[#000000] text-[#D5F36A] border border-[#000000] hover:bg-[#1A1A1A]",
        "outline-dark":
          "bg-transparent text-[#252525] border border-[#252525]/35 hover:bg-[#000000] hover:text-[#D5F36A]",
        "outline-light":
          "bg-transparent text-white border border-white/35 hover:border-[#D5F36A] hover:text-[#D5F36A]",
      };
      const justifyClass =
        st.textAlign === "center"
          ? "justify-center"
          : st.textAlign === "right"
          ? "justify-end"
          : "justify-start";

      const href = String(c.href || "/start-a-project");
      const inner = (
        <span
          className={cn(
            "inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold transition-colors",
            btnStyles[variant] || btnStyles.lime
          )}
        >
          <span>{String(c.label || "Learn More")}</span>
          <ArrowUpRight className="w-4 h-4" />
        </span>
      );

      return (
        <div className={cn("flex", justifyClass)} style={wrapperInlineStyle}>
          {isEditor ? (
            inner
          ) : (
            <Link href={href} className="inline-block">
              {inner}
            </Link>
          )}
        </div>
      );
    }

    case "image": {
      const url = String(c.url || "");
      const alt = String(c.alt || "Section graphic");
      const caption = String(c.caption || "").trim();
      const aspectClass =
        c.aspect === "4:3"
          ? "aspect-[4/3]"
          : c.aspect === "1:1"
          ? "aspect-square"
          : c.aspect === "auto"
          ? ""
          : "aspect-video";

      return (
        <figure className={cn(alignClass)} style={wrapperInlineStyle}>
          {url ? (
            <div
              className={cn(
                "overflow-hidden border",
                isDarkSection ? "border-white/15" : "border-[#252525]/15",
                radiusClass || "rounded-2xl",
                aspectClass
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={alt}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="p-8 rounded-2xl border border-dashed border-[#252525]/30 text-xs text-center opacity-70">
              Select an image URL or upload one in the Image inspector
            </div>
          )}
          {caption ? (
            <figcaption
              className={cn(
                "mt-2 text-xs",
                isDarkSection ? "text-white/65" : "text-[#252525]/65"
              )}
            >
              {caption}
            </figcaption>
          ) : null}
        </figure>
      );
    }

    case "video": {
      const rawUrl = String(c.url || "");
      const embedUrl = getYoutubeOrVimeoEmbed(rawUrl);
      const title = String(c.title || "Embedded video");
      return (
        <div
          className={cn(
            "overflow-hidden rounded-2xl border aspect-video bg-black",
            isDarkSection ? "border-white/15" : "border-[#252525]/15"
          )}
          style={wrapperInlineStyle}
        >
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={title}
              allowFullScreen
              className="w-full h-full"
            />
          ) : rawUrl ? (
            <video src={rawUrl} controls className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/60 text-xs p-6">
              Paste a YouTube, Vimeo, or MP4 video URL in the inspector
            </div>
          )}
        </div>
      );
    }

    case "icon-box": {
      const iconKey = String(c.icon || "sparkles") as keyof typeof ICONS;
      const Icon = ICONS[iconKey] || Sparkles;
      return (
        <div
          className={cn(
            "rounded-2xl border p-6 space-y-3",
            isDarkSection
              ? "border-white/15 bg-white/[0.04]"
              : "border-[#252525]/15 bg-[#F7F5EF]",
            alignClass,
            radiusClass
          )}
          style={wrapperInlineStyle}
        >
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center",
              st.textAlign === "center" ? "mx-auto" : "",
              isDarkSection
                ? "bg-[#D5F36A] text-[#000000]"
                : "bg-[#000000] text-[#D5F36A]"
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
          <h3
            className={cn(
              "font-display text-lg font-bold",
              isDarkSection ? "text-white" : "text-[#000000]"
            )}
          >
            {String(c.title || "Feature Title")}
          </h3>
          <p
            className={cn(
              "text-sm leading-relaxed",
              isDarkSection ? "text-white/75" : "text-[#252525]/75"
            )}
          >
            {String(c.description || "")}
          </p>
        </div>
      );
    }

    case "spacer": {
      const height = Number(c.height || 32);
      return (
        <div
          style={{ height: `${Math.max(8, Math.min(240, height))}px` }}
          className={cn(
            isEditor &&
              "border border-dashed border-[#252525]/25 rounded flex items-center justify-center text-[10px] opacity-60"
          )}
        >
          {isEditor ? `Spacer (${height}px)` : null}
        </div>
      );
    }

    case "divider": {
      const widthPct = Math.max(10, Math.min(100, Number(c.widthPercent || 100)));
      return (
        <div className={cn("py-2", alignClass)} style={wrapperInlineStyle}>
          <hr
            style={{ width: `${widthPct}%` }}
            className={cn(
              "border-0 h-px inline-block",
              isDarkSection ? "bg-white/20" : "bg-[#252525]/20"
            )}
          />
        </div>
      );
    }

    case "cta-banner": {
      const btnHref = String(c.buttonHref || "/start-a-project");
      const btnLabel = String(c.buttonLabel || "Get Started");
      const buttonInner = (
        <span className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#D5F36A] text-[#000000] text-sm font-bold shrink-0">
          <span>{btnLabel}</span>
          <ArrowUpRight className="w-4 h-4" />
        </span>
      );

      return (
        <div
          className="rounded-3xl bg-[#000000] text-white border border-white/15 p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
          style={wrapperInlineStyle}
        >
          <div className="space-y-2 max-w-2xl">
            {c.eyebrow ? (
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
                {String(c.eyebrow)}
              </p>
            ) : null}
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {String(c.heading || "Ready to build?")}
            </h3>
            {c.description ? (
              <p className="text-sm text-white/75 leading-relaxed">
                {String(c.description)}
              </p>
            ) : null}
          </div>
          {isEditor ? (
            buttonInner
          ) : (
            <Link href={btnHref} className="shrink-0">
              {buttonInner}
            </Link>
          )}
        </div>
      );
    }

    case "card-grid": {
      const cards = Array.isArray(c.cards)
        ? (c.cards as Array<{ badge?: string; title?: string; description?: string }>)
        : [];
      const cols = Number(c.columns || 3);
      return (
        <div
          className={cn(
            "grid grid-cols-1 gap-5",
            cols === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
          )}
          style={wrapperInlineStyle}
        >
          {cards.map((card, idx) => (
            <div
              key={`${idx}-${card.title}`}
              className={cn(
                "rounded-2xl border p-6 space-y-2.5",
                isDarkSection
                  ? "border-white/15 bg-white/[0.04]"
                  : "border-[#252525]/15 bg-[#F7F5EF]"
              )}
            >
              {card.badge ? (
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#000000] text-[#D5F36A] text-[11px] font-bold">
                  {card.badge}
                </span>
              ) : null}
              <h4
                className={cn(
                  "font-display text-lg font-bold",
                  isDarkSection ? "text-white" : "text-[#000000]"
                )}
              >
                {card.title}
              </h4>
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  isDarkSection ? "text-white/75" : "text-[#252525]/75"
                )}
              >
                {card.description}
              </p>
            </div>
          ))}
        </div>
      );
    }

    case "metric-row": {
      const items = Array.isArray(c.items)
        ? (c.items as Array<{ value?: string; label?: string }>)
        : [];
      return (
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-5"
          style={wrapperInlineStyle}
        >
          {items.map((item, idx) => (
            <div
              key={`${idx}-${item.label}`}
              className={cn(
                "rounded-2xl border p-6 text-center",
                isDarkSection
                  ? "border-white/15 bg-white/[0.04]"
                  : "border-[#252525]/15 bg-white"
              )}
            >
              <p
                className={cn(
                  "font-display text-3xl sm:text-4xl font-extrabold",
                  isDarkSection ? "text-[#D5F36A]" : "text-[#000000]"
                )}
              >
                {item.value}
              </p>
              <p
                className={cn(
                  "mt-1 text-xs uppercase tracking-wider font-semibold",
                  isDarkSection ? "text-white/75" : "text-[#252525]/70"
                )}
              >
                {item.label}
              </p>
            </div>
          ))}
        </div>
      );
    }

    case "testimonial": {
      return (
        <blockquote
          className={cn(
            "rounded-2xl border p-6 sm:p-8 space-y-4",
            isDarkSection
              ? "border-white/15 bg-white/[0.04]"
              : "border-[#252525]/15 bg-[#F7F5EF]"
          )}
          style={wrapperInlineStyle}
        >
          <p
            className={cn(
              "font-display text-lg sm:text-xl font-medium leading-relaxed",
              isDarkSection ? "text-white" : "text-[#000000]"
            )}
          >
            &ldquo;{String(c.quote || "")}&rdquo;
          </p>
          <footer className="text-xs">
            <strong
              className={cn(
                "block text-sm",
                isDarkSection ? "text-[#D5F36A]" : "text-[#000000]"
              )}
            >
              {String(c.author || "")}
            </strong>
            <span className={isDarkSection ? "text-white/65" : "text-[#252525]/70"}>
              {String(c.role || "")}
            </span>
          </footer>
        </blockquote>
      );
    }

    case "faq-list": {
      const items = Array.isArray(c.items)
        ? (c.items as Array<{ question: string; answer: string }>)
        : [];
      return <FaqWidgetView items={items} isDarkSection={isDarkSection} />;
    }

    case "enquiry-form": {
      if (isEditor) {
        return (
          <div className="rounded-3xl border border-[#252525]/20 bg-white text-[#252525] p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#000000] text-[#D5F36A] flex items-center justify-center">
                <MailCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="font-display text-lg font-bold text-[#000000]">
                  {String(c.heading || "Interactive 6-Step Project Enquiry Form")}
                </h4>
                <p className="text-xs text-[#252525]/70">
                  {String(
                    c.subheading ||
                      "Full interactive discovery wizard renders live for visitors."
                  )}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 pt-2">
              {["Contact", "Business", "Challenge", "Services", "Project", "Review"].map(
                (stepLabel, idx) => (
                  <div
                    key={stepLabel}
                    className={cn(
                      "py-2 px-1 rounded-lg text-center text-[10px] font-bold border",
                      idx === 0
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-[#F7F5EF] text-[#252525]/70 border-[#252525]/15"
                    )}
                  >
                    {idx + 1}. {stepLabel}
                  </div>
                )
              )}
            </div>
          </div>
        );
      }

      return (
        <div className="rounded-3xl border border-[#252525]/15 bg-white text-[#252525] p-6 sm:p-10">
          <Suspense fallback={<div className="py-10 text-center text-sm">Loading project brief...</div>}>
            <ProjectEnquiryWizard
              budgetOptions={
                liveContext?.budgetOptions || DEFAULT_SITE_SETTINGS.budgetOptions
              }
              timelineOptions={
                liveContext?.timelineOptions ||
                DEFAULT_SITE_SETTINGS.timelineOptions
              }
              notificationEmail={
                liveContext?.notificationEmail || "stackcodesign@gmail.com"
              }
            />
          </Suspense>
        </div>
      );
    }

    case "services-grid": {
      const limit = Math.max(1, Math.min(12, Number(c.limit || 6)));
      const list = (liveContext?.services || DEFAULT_SERVICES).slice(0, limit);
      const ctaLabel = String(c.ctaLabel || "Explore Service");
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {list.map((svc) => (
            <div
              key={svc.slug}
              className={cn(
                "rounded-2xl border p-6 flex flex-col justify-between gap-4",
                isDarkSection
                  ? "border-white/15 bg-white/[0.04]"
                  : "border-[#252525]/15 bg-white"
              )}
            >
              <div>
                <h4
                  className={cn(
                    "font-display text-lg font-bold",
                    isDarkSection ? "text-white" : "text-[#000000]"
                  )}
                >
                  {svc.name}
                </h4>
                <p
                  className={cn(
                    "mt-2 text-sm leading-relaxed",
                    isDarkSection ? "text-white/75" : "text-[#252525]/75"
                  )}
                >
                  {svc.shortDescription}
                </p>
              </div>
              {isEditor ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D5F36A]">
                  {ctaLabel} →
                </span>
              ) : (
                <Link
                  href={`/services/${svc.slug}`}
                  className={cn(
                    "inline-flex items-center gap-1 text-xs font-bold hover:underline",
                    isDarkSection ? "text-[#D5F36A]" : "text-[#000000]"
                  )}
                >
                  <span>{ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>
      );
    }

    case "projects-grid": {
      const limit = Math.max(1, Math.min(9, Number(c.limit || 3)));
      const list = (liveContext?.projects || DEFAULT_PROJECTS).slice(0, limit);
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {list.map((proj) => (
            <div
              key={proj.slug}
              className={cn(
                "rounded-2xl border overflow-hidden flex flex-col justify-between",
                isDarkSection
                  ? "border-white/15 bg-white/[0.04]"
                  : "border-[#252525]/15 bg-white"
              )}
            >
              {proj.coverImage ? (
                <div className="aspect-[16/10] bg-[#F7F5EF] border-b border-[#252525]/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={proj.coverImage}
                    alt={proj.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                    {proj.industry} · {proj.platform}
                  </p>
                  <h4
                    className={cn(
                      "mt-1 font-display text-lg font-bold",
                      isDarkSection ? "text-white" : "text-[#000000]"
                    )}
                  >
                    {proj.name}
                  </h4>
                  <p
                    className={cn(
                      "mt-1.5 text-xs leading-relaxed",
                      isDarkSection ? "text-white/75" : "text-[#252525]/75"
                    )}
                  >
                    {proj.shortDescription}
                  </p>
                </div>
                {isEditor ? (
                  <span className="pt-2 text-xs font-bold">View Case Study →</span>
                ) : (
                  <Link
                    href={`/work/${proj.slug}`}
                    className={cn(
                      "pt-2 inline-flex items-center gap-1 text-xs font-bold hover:underline",
                      isDarkSection ? "text-[#D5F36A]" : "text-[#000000]"
                    )}
                  >
                    <span>View Case Study</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "html": {
      const html = String(c.html || "");
      if (isEditor) {
        return (
          <div className="p-4 rounded-xl border border-dashed border-[#252525]/30 bg-white/70 text-[#252525] text-xs font-mono">
            &lt;HTML Block /&gt; ({html.length} chars — renders live on published page)
          </div>
        );
      }
      return (
        <div
          style={wrapperInlineStyle}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
  }
}

export function ElementorPageRenderer({
  sections,
  interactive,
  liveContext,
}: {
  sections: BuilderSection[];
  interactive?: ElementorInteractiveProps;
  liveContext?: ElementorLiveContext;
}) {
  const isEditor = Boolean(interactive);

  const handleWidgetDragStart = (
    e: React.DragEvent,
    sectionId: string,
    columnId: string,
    widgetId: string
  ) => {
    if (!isEditor) return;
    e.stopPropagation();
    e.dataTransfer.setData(
      "application/nexora-elementor",
      JSON.stringify({
        fromSectionId: sectionId,
        fromColumnId: columnId,
        fromWidgetId: widgetId,
      })
    );
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDropIntoColumn = (
    e: React.DragEvent,
    sectionId: string,
    columnId: string,
    targetWidgetId?: string
  ) => {
    if (!interactive) return;
    e.preventDefault();
    e.stopPropagation();
    const raw = e.dataTransfer.getData("application/nexora-elementor");
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as {
        newType?: BuilderWidgetType;
        fromWidgetId?: string;
        fromSectionId?: string;
        fromColumnId?: string;
      };
      interactive.onDropWidget(sectionId, columnId, payload, targetWidgetId);
    } catch {
      // Ignore malformed drop payload
    }
  };

  return (
    <div>
      {sections.map((section, sectionIdx) => {
        const s = section.settings;
        const bg = s.background || "white";
        const isDark = bg === "black";
        const bgClass =
          bg === "black"
            ? "bg-[#000000] text-white"
            : bg === "ivory"
            ? "bg-[#F7F5EF] text-[#252525]"
            : bg === "lime"
            ? "bg-[#D5F36A] text-[#000000]"
            : bg === "white"
            ? "bg-white text-[#252525]"
            : "";

        const padYClass =
          s.paddingY === "spacious"
            ? "py-20 md:py-28"
            : s.paddingY === "compact"
            ? "py-10 md:py-12"
            : "py-14 md:py-20";

        const maxWClass =
          s.maxWidth === "full"
            ? "max-w-none"
            : s.maxWidth === "narrow"
            ? "max-w-4xl"
            : "max-w-7xl";

        const gridColsClass =
          section.layout === "3-col"
            ? "grid-cols-1 md:grid-cols-3"
            : section.layout === "2-col"
            ? "grid-cols-1 md:grid-cols-2"
            : section.layout === "1-2-col"
            ? "grid-cols-1 md:grid-cols-3"
            : section.layout === "2-1-col"
            ? "grid-cols-1 md:grid-cols-3"
            : "grid-cols-1";

        const isSectionSelected =
          interactive?.selectedSectionId === section.id &&
          !interactive.selectedWidgetId;

        return (
          <section
            key={section.id}
            id={s.cssId || undefined}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              interactive.onSelectSection(section.id);
            }}
            style={{
              ...(bg === "custom" && s.customBgColor
                ? { backgroundColor: s.customBgColor }
                : {}),
              ...(s.customTextColor ? { color: s.customTextColor } : {}),
            }}
            className={cn(
              "relative group transition-all",
              bgClass,
              padYClass,
              s.borderBottom &&
                (isDark ? "border-b border-white/10" : "border-b border-[#252525]/10"),
              isEditor && "cursor-pointer",
              isSectionSelected && "ring-2 ring-inset ring-[#D5F36A]"
            )}
          >
            {interactive ? (
              <div
                className={cn(
                  "absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#000000] text-white border border-white/20 shadow-lg text-[11px] font-bold transition-opacity",
                  isSectionSelected
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                )}
              >
                <span className="px-1.5 text-[#D5F36A]">{section.label}</span>
                <button
                  type="button"
                  title="Move section up"
                  disabled={sectionIdx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    interactive.onMoveSection(section.id, "up");
                  }}
                  className="p-1 hover:text-[#D5F36A] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Move section down"
                  disabled={sectionIdx === sections.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    interactive.onMoveSection(section.id, "down");
                  }}
                  className="p-1 hover:text-[#D5F36A] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Duplicate section"
                  onClick={(e) => {
                    e.stopPropagation();
                    interactive.onDuplicateSection(section.id);
                  }}
                  className="p-1 hover:text-[#D5F36A] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Delete section"
                  onClick={(e) => {
                    e.stopPropagation();
                    interactive.onDeleteSection(section.id);
                  }}
                  className="p-1 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ) : null}

            <div className={cn(maxWClass, "mx-auto px-4 sm:px-6 lg:px-8")}>
              <div className={cn("grid gap-8 items-start", gridColsClass)}>
                {section.columns.map((column: BuilderColumn, colIdx: number) => {
                  const colSpanClass =
                    section.layout === "1-2-col" && colIdx === 1
                      ? "md:col-span-2"
                      : section.layout === "2-1-col" && colIdx === 0
                      ? "md:col-span-2"
                      : "";
                  const isColSelected =
                    interactive?.selectedColumnId === column.id &&
                    !interactive.selectedWidgetId;

                  return (
                    <div
                      key={column.id}
                      onDragOver={(e) => {
                        if (!interactive) return;
                        e.preventDefault();
                      }}
                      onDrop={(e) => handleDropIntoColumn(e, section.id, column.id)}
                      onClick={(e) => {
                        if (!interactive) return;
                        e.stopPropagation();
                        interactive.onSelectColumn(section.id, column.id);
                      }}
                      className={cn(
                        "space-y-4 min-h-[48px]",
                        colSpanClass,
                        interactive &&
                          "rounded-xl p-2 transition-all border border-dashed",
                        interactive &&
                          (isColSelected
                            ? "border-[#D5F36A]"
                            : isDark
                            ? "border-white/20 hover:border-white/40"
                            : "border-[#252525]/20 hover:border-[#000000]/50")
                      )}
                    >
                      {column.widgets.map((widget, wIdx) => {
                        const isWidgetSelected =
                          interactive?.selectedWidgetId === widget.id;

                        return (
                          <div
                            key={widget.id}
                            draggable={isEditor}
                            onDragStart={(e) =>
                              handleWidgetDragStart(
                                e,
                                section.id,
                                column.id,
                                widget.id
                              )
                            }
                            onDragOver={(e) => {
                              if (!interactive) return;
                              e.preventDefault();
                            }}
                            onDrop={(e) =>
                              handleDropIntoColumn(
                                e,
                                section.id,
                                column.id,
                                widget.id
                              )
                            }
                            onClick={(e) => {
                              if (!interactive) return;
                              e.stopPropagation();
                              interactive.onSelectWidget(
                                section.id,
                                column.id,
                                widget.id
                              );
                            }}
                            className={cn(
                              "relative group/widget",
                              interactive && "transition-all rounded-lg",
                              isWidgetSelected &&
                                "ring-2 ring-[#E7A17B] ring-offset-2 ring-offset-transparent"
                            )}
                          >
                            {interactive ? (
                              <div
                                className={cn(
                                  "absolute -top-3 right-1 z-30 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E7A17B] text-[#000000] text-[10px] font-bold shadow transition-opacity",
                                  isWidgetSelected
                                    ? "opacity-100"
                                    : "opacity-0 group-hover/widget:opacity-100"
                                )}
                              >
                                <GripVertical className="w-3 h-3 cursor-grab" />
                                <button
                                  type="button"
                                  disabled={wIdx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    interactive.onMoveWidget(
                                      section.id,
                                      column.id,
                                      widget.id,
                                      "up"
                                    );
                                  }}
                                  className="p-0.5 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={wIdx === column.widgets.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    interactive.onMoveWidget(
                                      section.id,
                                      column.id,
                                      widget.id,
                                      "down"
                                    );
                                  }}
                                  className="p-0.5 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    interactive.onDuplicateWidget(
                                      section.id,
                                      column.id,
                                      widget.id
                                    );
                                  }}
                                  className="p-0.5 cursor-pointer"
                                >
                                  <Copy className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    interactive.onDeleteWidget(
                                      section.id,
                                      column.id,
                                      widget.id
                                    );
                                  }}
                                  className="p-0.5 hover:text-red-800 cursor-pointer"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ) : null}

                            <WidgetView
                              widget={widget}
                              isDarkSection={isDark}
                              isEditor={isEditor}
                              liveContext={liveContext}
                            />
                          </div>
                        );
                      })}

                      {interactive ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            interactive.onRequestAddWidget(section.id, column.id);
                          }}
                          className={cn(
                            "w-full py-2.5 rounded-lg border border-dashed text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                            isDark
                              ? "border-white/20 text-white/60 hover:border-[#D5F36A] hover:text-[#D5F36A]"
                              : "border-[#252525]/25 text-[#252525]/60 hover:border-[#000000] hover:text-[#000000]"
                          )}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Widget</span>
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
