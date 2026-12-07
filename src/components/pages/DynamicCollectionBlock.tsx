"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  DEFAULT_ARTICLES,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SOLUTIONS,
} from "@/lib/default-data";
import type { ElementorLiveContext } from "@/components/pages/ElementorPageRenderer";
import type { StudioBreakpoint, StudioNode } from "@/lib/studio/types";

interface CollectionItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  excerpt: string;
  image?: string;
  href: string;
  classification: string;
}

export function DynamicCollectionBlock({
  node,
  c,
  isDarkContext,
  isEditor,
  viewport,
  liveContext,
  css,
}: {
  node: StudioNode;
  c: Record<string, unknown>;
  isDarkContext: boolean;
  isEditor: boolean;
  viewport?: StudioBreakpoint;
  liveContext?: ElementorLiveContext;
  css: React.CSSProperties;
}) {
  const contentType = String(c.contentType || "projects");
  const layout = String(c.layout || "grid") as "grid" | "masonry" | "carousel" | "list";
  const showSearch = Boolean(c.showSearch);
  const showFilters = Boolean(c.showFilters);
  const sortBy = String(c.sortBy || "default");
  const pageSize = Math.max(1, Math.min(24, Number(c.limit || c.pageSize || 6)));
  const showLoadMore = Boolean(c.showLoadMore);
  const showImage = c.showImage !== false;
  const showBadge = c.showBadge !== false;
  const showExcerpt = c.showExcerpt !== false;
  const showCta = c.showCta !== false;
  const ctaText = String(c.ctaText || "Explore Details");
  const cardBg = String(c.cardBg || "");
  const cardRadius = String(c.cardRadius || "16px");
  const cardHoverEffect = String(c.cardHoverEffect || "lift");

  const colsDesktop = Math.max(1, Math.min(4, Number(c.columnsDesktop || 3)));
  const colsTablet = Math.max(1, Math.min(3, Number(c.columnsTablet || 2)));
  const colsMobile = Math.max(1, Math.min(2, Number(c.columnsMobile || 1)));

  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const carouselRef = useRef<HTMLDivElement>(null);

  const rawItems: CollectionItem[] = useMemo(() => {
    if (contentType === "services") {
      return (liveContext?.services || DEFAULT_SERVICES).map((s) => ({
        id: s.id || s.slug,
        slug: s.slug,
        title: s.name,
        subtitle: s.category.replace(/_/g, " "),
        badge: s.category.replace(/_/g, " "),
        excerpt: s.shortDescription,
        image: s.heroImage,
        href: `/services/${s.slug}`,
        classification: s.category.replace(/_/g, " "),
      }));
    }
    if (contentType === "articles") {
      return (liveContext?.articles || DEFAULT_ARTICLES).map((a) => ({
        id: a.id || a.slug,
        slug: a.slug,
        title: a.title,
        subtitle: a.author,
        badge: a.category,
        excerpt: a.summary,
        image: a.coverImage,
        href: `/insights/${a.slug}`,
        classification: a.category,
      }));
    }
    if (contentType === "solutions") {
      return (liveContext?.solutions || DEFAULT_SOLUTIONS).map((s) => ({
        id: s.id || s.slug,
        slug: s.slug,
        title: s.name,
        subtitle: s.audience,
        badge: s.badge || s.audience,
        excerpt: s.shortDescription,
        image: s.heroImage,
        href: `/solutions/${s.slug}`,
        classification: s.audience,
      }));
    }
    if (contentType === "testimonials") {
      return (liveContext?.testimonials || []).map((t) => ({
        id: t.id,
        slug: t.id,
        title: t.customerName,
        subtitle: `${t.role} · ${t.company}`.replace(/^ · /, ""),
        badge: t.audienceSegment,
        excerpt: t.quoteText,
        image: t.profileImage,
        href: "/testimonials",
        classification: t.audienceSegment || "Client",
      }));
    }
    if (contentType === "team") {
      return (liveContext?.teamMembers || []).map((m) => ({
        id: m.id,
        slug: m.id,
        title: m.name,
        subtitle: m.jobTitle,
        badge: m.category,
        excerpt: m.biography,
        image: m.profileImage,
        href: "/about",
        classification: m.category || "Team",
      }));
    }
    if (contentType !== "projects" && liveContext?.customEntriesByType?.[contentType]) {
      return liveContext.customEntriesByType[contentType].map((e) => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        subtitle: contentType,
        badge: contentType.replace(/-/g, " "),
        excerpt: e.summary,
        image: e.featuredImage,
        href: `/collections/${contentType}/${e.slug}`,
        classification: contentType,
      }));
    }
    return (liveContext?.projects || DEFAULT_PROJECTS).map((p) => ({
      id: p.id || p.slug,
      slug: p.slug,
      title: p.name,
      subtitle: `${p.industry} · ${p.platform}`,
      badge: p.classification || p.industry,
      excerpt: p.shortDescription,
      image: p.coverImage,
      href: `/work/${p.slug}`,
      classification: p.industry || p.classification || "Project",
    }));
  }, [contentType, liveContext]);

  const filterOptions = useMemo(() => {
    const uniq = Array.from(
      new Set(rawItems.map((i) => i.classification).filter(Boolean))
    );
    return ["ALL", ...uniq];
  }, [rawItems]);

  const filteredItems = useMemo(() => {
    let list = rawItems.filter((item) => {
      if (activeFilter !== "ALL" && item.classification !== activeFilter) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return `${item.title} ${item.subtitle} ${item.excerpt} ${item.badge}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
    if (sortBy === "title-asc") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "title-desc") {
      list = [...list].sort((a, b) => b.title.localeCompare(a.title));
    }
    return list;
  }, [rawItems, activeFilter, query, sortBy]);

  const displayedItems = filteredItems.slice(0, visibleCount);

  const gridColsClass = (() => {
    if (layout === "list") return "grid-cols-1";
    if (isEditor && viewport === "mobile") {
      return colsMobile === 2 ? "grid-cols-2" : "grid-cols-1";
    }
    if (isEditor && viewport === "tablet") {
      return colsTablet === 3
        ? "grid-cols-3"
        : colsTablet === 1
          ? "grid-cols-1"
          : "grid-cols-2";
    }
    const dCls =
      colsDesktop === 4
        ? "lg:grid-cols-4"
        : colsDesktop === 2
          ? "lg:grid-cols-2"
          : colsDesktop === 1
            ? "lg:grid-cols-1"
            : "lg:grid-cols-3";
    const tCls =
      colsTablet === 3
        ? "md:grid-cols-3"
        : colsTablet === 1
          ? "md:grid-cols-1"
          : "md:grid-cols-2";
    const mCls = colsMobile === 2 ? "grid-cols-2" : "grid-cols-1";
    return `${mCls} ${tCls} ${dCls}`;
  })();

  const masonryColsClass =
    colsDesktop >= 3
      ? "columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6"
      : colsDesktop === 2
        ? "columns-1 md:columns-2 gap-6 space-y-6"
        : "columns-1 space-y-6";

  const contentAlign = String(c.contentAlign || "left") as "left" | "center" | "right";
  const cardVariant = String(c.cardVariant || "auto");
  const cardShape = String(c.cardShape || "rounded");
  const cardCustomClip = String(c.cardCustomClipPath || "");
  const cardBgColor = String(c.cardBgColor || cardBg || "");
  const cardTextColor = String(c.cardTextColor || "");
  const cardBorderColor = String(c.cardBorderColor || "");
  const buttonStyle = String(c.buttonStyle || "link");
  const buttonBgColor = String(c.buttonBgColor || "");
  const buttonTextColor = String(c.buttonTextColor || "");
  const buttonBorderColor = String(c.buttonBorderColor || "");
  const buttonRadius = Number.isFinite(Number(c.buttonRadius))
    ? `${Number(c.buttonRadius)}px`
    : "9999px";
  const showIcon = Boolean(c.showIcon);
  const globalIconUrl = String(c.iconCustomUrl || "");
  const itemOverrides = (
    c.itemOverrides && typeof c.itemOverrides === "object" ? c.itemOverrides : {}
  ) as Record<
    string,
    {
      badge?: string;
      title?: string;
      subtitle?: string;
      excerpt?: string;
      ctaLabel?: string;
      ctaHref?: string;
      imageUrl?: string;
      iconCustomUrl?: string;
      buttonBgColor?: string;
      buttonTextColor?: string;
    }
  >;

  const shapeCssForCard = (): React.CSSProperties => {
    switch (cardShape) {
      case "sharp":
        return { borderRadius: "0px" };
      case "squircle":
        return { borderRadius: "28px" };
      case "pill":
        return { borderRadius: "9999px" };
      case "arch":
        return { borderRadius: "160px 160px 18px 18px" };
      case "cut-corner":
        return {
          borderRadius: "0px",
          clipPath:
            "polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px)",
        };
      case "hexagon":
        return {
          clipPath: "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)",
        };
      case "blob":
        return { borderRadius: "42% 58% 45% 55% / 48% 44% 56% 52%" };
      case "custom":
        return cardCustomClip.trim()
          ? { clipPath: cardCustomClip.trim() }
          : { borderRadius: cardRadius };
      case "rounded":
      default:
        return { borderRadius: cardRadius };
    }
  };

  const renderCard = (rawEntry: CollectionItem) => {
    const ov = itemOverrides[rawEntry.id] || itemOverrides[rawEntry.slug] || {};
    const item = {
      ...rawEntry,
      badge: ov.badge !== undefined && ov.badge !== "" ? ov.badge : rawEntry.badge,
      title: ov.title !== undefined && ov.title !== "" ? ov.title : rawEntry.title,
      subtitle:
        ov.subtitle !== undefined && ov.subtitle !== "" ? ov.subtitle : rawEntry.subtitle,
      excerpt:
        ov.excerpt !== undefined && ov.excerpt !== "" ? ov.excerpt : rawEntry.excerpt,
      image: ov.imageUrl !== undefined && ov.imageUrl !== "" ? ov.imageUrl : rawEntry.image,
      href: ov.ctaHref !== undefined && ov.ctaHref !== "" ? ov.ctaHref : rawEntry.href,
    };
    const itemCtaLabel = ov.ctaLabel || ctaText;
    const itemIconUrl = ov.iconCustomUrl || globalIconUrl;
    const itemBtnBg = ov.buttonBgColor || buttonBgColor;
    const itemBtnText = ov.buttonTextColor || buttonTextColor;

    const hoverCls =
      cardHoverEffect === "border-lime"
        ? "hover:border-[#D5F36A]"
        : cardHoverEffect === "lift"
          ? "hover:-translate-y-1 hover:shadow-lg"
          : "";

    const variantCls =
      cardVariant === "dark"
        ? "bg-[#000000] text-white border-white/15"
        : cardVariant === "lime"
          ? "bg-[#D5F36A] text-[#000000] border-[#000000]/20"
          : cardVariant === "glass"
            ? "bg-white/15 backdrop-blur-md border-white/25 text-white"
            : cardVariant === "elevated"
              ? "bg-white text-[#252525] border-[#252525]/10 shadow-xl"
              : cardVariant === "minimal"
                ? "bg-transparent border-transparent shadow-none"
                : "";

    const cardIsDark =
      cardVariant === "dark" ||
      cardVariant === "glass" ||
      (cardVariant === "auto" && isDarkContext);

    const surfaceBg =
      variantCls ||
      (cardBgColor
        ? undefined
        : isDarkContext
          ? "bg-white/[0.04] border-white/15"
          : "bg-white border-[#252525]/15");

    const alignTextCls =
      contentAlign === "center"
        ? "text-center items-center"
        : contentAlign === "right"
          ? "text-right items-end"
          : "text-left items-start";

    const alignSelfCls =
      contentAlign === "center"
        ? "mx-auto"
        : contentAlign === "right"
          ? "ml-auto"
          : "";

    const buttonRenderAsPill =
      buttonStyle !== "link" || Boolean(itemBtnBg || buttonBorderColor);
    const ctaInlineStyle: React.CSSProperties | undefined = buttonRenderAsPill
      ? {
          backgroundColor:
            itemBtnBg ||
            (buttonStyle === "solid"
              ? "#D5F36A"
              : buttonStyle === "pill"
                ? "#000000"
                : "transparent"),
          color:
            itemBtnText ||
            (buttonStyle === "solid"
              ? "#000000"
              : buttonStyle === "pill"
                ? "#D5F36A"
                : cardIsDark
                  ? "#FFFFFF"
                  : "#000000"),
          borderColor:
            buttonBorderColor ||
            (buttonStyle === "outline"
              ? cardIsDark
                ? "rgba(255,255,255,0.4)"
                : "rgba(0,0,0,0.3)"
              : "transparent"),
          borderWidth: buttonStyle === "outline" || buttonBorderColor ? "1px" : undefined,
          borderStyle: buttonStyle === "outline" || buttonBorderColor ? "solid" : undefined,
          borderRadius: buttonRadius,
        }
      : itemBtnText
        ? { color: itemBtnText }
        : undefined;

    const cardInner = (
      <div
        data-dynamic-card="true"
        data-collection-node={node.id}
        data-collection-type={contentType}
        data-record-id={item.id}
        data-record-title={item.title}
        data-record-href={item.href}
        style={{
          ...shapeCssForCard(),
          ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
          ...(cardTextColor ? { color: cardTextColor } : {}),
          ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
        }}
        className={cn(
          "border overflow-hidden transition-all duration-200 flex",
          layout === "list" ? "flex-col sm:flex-row" : "flex-col justify-between h-full",
          layout === "masonry" && "break-inside-avoid mb-6",
          layout === "carousel" && "w-[290px] sm:w-[340px] shrink-0 snap-start",
          surfaceBg,
          hoverCls
        )}
      >
        {showImage && item.image ? (
          <div
            className={cn(
              "bg-black/10 overflow-hidden shrink-0",
              layout === "list"
                ? "sm:w-56 aspect-[16/10] sm:aspect-auto"
                : "aspect-[16/10]"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>
        ) : null}

        <div className={cn("p-5 flex-1 flex flex-col justify-between gap-4", alignTextCls)}>
          <div className={cn("w-full flex flex-col", alignTextCls)}>
            {showIcon && itemIconUrl ? (
              <div
                className={cn(
                  "w-11 h-11 rounded-xl overflow-hidden flex items-center justify-center mb-3 bg-[#D5F36A]/20 p-1.5",
                  alignSelfCls
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={itemIconUrl}
                  alt=""
                  className="w-full h-full object-contain"
                />
              </div>
            ) : null}
            {showBadge && item.badge ? (
              <span
                className={cn(
                  "inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2.5",
                  cardVariant === "lime"
                    ? "bg-[#000000] text-[#D5F36A]"
                    : cardIsDark
                      ? "bg-[#D5F36A]/15 text-[#D5F36A]"
                      : "bg-[#000000] text-[#D5F36A]"
                )}
              >
                {item.badge}
              </span>
            ) : null}
            <h4
              className={cn(
                "font-display text-lg font-bold leading-snug",
                !cardTextColor &&
                  (cardIsDark && cardVariant !== "lime" ? "text-white" : "text-[#000000]")
              )}
            >
              {item.title}
            </h4>
            {item.subtitle && item.subtitle !== item.badge ? (
              <p
                className={cn(
                  "mt-1 text-[11px] font-semibold uppercase tracking-wider opacity-65",
                  !cardTextColor &&
                    (cardIsDark && cardVariant !== "lime" ? "text-white" : "text-[#252525]")
                )}
              >
                {item.subtitle}
              </p>
            ) : null}
            {showExcerpt && item.excerpt ? (
              <p
                className={cn(
                  "mt-2 text-xs leading-relaxed line-clamp-3",
                  !cardTextColor &&
                    (cardIsDark && cardVariant !== "lime"
                      ? "text-white/75"
                      : "text-[#252525]/75")
                )}
              >
                {item.excerpt}
              </p>
            ) : null}
          </div>

          {showCta ? (
            isEditor ? (
              <span
                style={ctaInlineStyle}
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-bold transition-all",
                  buttonRenderAsPill ? "px-4 py-2" : "",
                  !itemBtnText &&
                    !buttonRenderAsPill &&
                    (cardIsDark && cardVariant !== "lime" ? "text-[#D5F36A]" : "text-[#000000]")
                )}
              >
                <span>{itemCtaLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            ) : (
              <Link
                href={item.href}
                style={ctaInlineStyle}
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-bold transition-all",
                  buttonRenderAsPill ? "px-4 py-2 hover:opacity-90" : "hover:underline",
                  !itemBtnText &&
                    !buttonRenderAsPill &&
                    (cardIsDark && cardVariant !== "lime" ? "text-[#D5F36A]" : "text-[#000000]")
                )}
              >
                <span>{itemCtaLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )
          ) : null}
        </div>
      </div>
    );

    return <React.Fragment key={`${item.id}-${item.slug}`}>{cardInner}</React.Fragment>;
  };

  return (
    <div style={css} className="space-y-5">
      {(showSearch || (showFilters && filterOptions.length > 2)) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showFilters && filterOptions.length > 2 ? (
            <div className="flex flex-wrap gap-1.5">
              {filterOptions.map((opt) => {
                const active = activeFilter === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setActiveFilter(opt);
                      setVisibleCount(pageSize);
                    }}
                    className={cn(
                      "px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer",
                      active
                        ? "bg-[#D5F36A] text-[#000000]"
                        : isDarkContext
                          ? "bg-white/10 text-white/80 hover:bg-white/15"
                          : "bg-black/5 text-[#252525] hover:bg-black/10"
                    )}
                  >
                    {opt === "ALL" ? "All" : opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          {showSearch ? (
            <div className="relative min-w-[210px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(pageSize);
                }}
                placeholder="Filter items..."
                className={cn(
                  "w-full pl-8 pr-3 py-1.5 rounded-full text-xs border focus:outline-none",
                  isDarkContext
                    ? "bg-white/10 border-white/15 text-white placeholder:text-white/50"
                    : "bg-white border-black/15 text-black"
                )}
              />
            </div>
          ) : null}
        </div>
      )}

      {displayedItems.length === 0 ? (
        <div
          className={cn(
            "p-8 rounded-2xl border text-center text-sm",
            isDarkContext
              ? "border-white/15 text-white/70"
              : "border-black/10 text-[#252525]/70 bg-white/60"
          )}
        >
          No matching entries found in “{contentType}”.
        </div>
      ) : layout === "masonry" ? (
        <div className={masonryColsClass}>{displayedItems.map(renderCard)}</div>
      ) : layout === "carousel" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => carouselRef.current?.scrollBy({ left: -340, behavior: "smooth" })}
              className={cn(
                "p-2 rounded-full border cursor-pointer",
                isDarkContext
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-black/15 text-black hover:bg-black/5"
              )}
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => carouselRef.current?.scrollBy({ left: 340, behavior: "smooth" })}
              className={cn(
                "p-2 rounded-full border cursor-pointer",
                isDarkContext
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-black/15 text-black hover:bg-black/5"
              )}
              aria-label="Scroll right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div
            ref={carouselRef}
            className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory"
          >
            {displayedItems.map(renderCard)}
          </div>
        </div>
      ) : (
        <div className={cn("grid gap-6", gridColsClass)}>
          {displayedItems.map(renderCard)}
        </div>
      )}

      {showLoadMore && displayedItems.length < filteredItems.length ? (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + pageSize)}
            className={cn(
              "px-5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer",
              isDarkContext
                ? "bg-[#D5F36A] text-[#000000] hover:bg-white"
                : "bg-[#000000] text-[#D5F36A] hover:bg-[#252525]"
            )}
          >
            Load More ({filteredItems.length - displayedItems.length} remaining)
          </button>
        </div>
      ) : null}
    </div>
  );
}
