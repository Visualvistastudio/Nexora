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

  const renderCard = (item: CollectionItem) => {
    const hoverCls =
      cardHoverEffect === "border-lime"
        ? "hover:border-[#D5F36A]"
        : cardHoverEffect === "lift"
          ? "hover:-translate-y-1 hover:shadow-lg"
          : "";

    const surfaceBg = cardBg
      ? undefined
      : isDarkContext
        ? "bg-white/[0.04] border-white/15"
        : "bg-white border-[#252525]/15";

    const cardInner = (
      <div
        data-dynamic-card="true"
        data-collection-node={node.id}
        data-collection-type={contentType}
        data-record-id={item.id}
        data-record-title={item.title}
        data-record-href={item.href}
        style={{
          borderRadius: cardRadius,
          ...(cardBg ? { backgroundColor: cardBg } : {}),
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

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            {showBadge && item.badge ? (
              <span
                className={cn(
                  "inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2.5",
                  isDarkContext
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
                isDarkContext ? "text-white" : "text-[#000000]"
              )}
            >
              {item.title}
            </h4>
            {item.subtitle && item.subtitle !== item.badge ? (
              <p
                className={cn(
                  "mt-1 text-[11px] font-semibold uppercase tracking-wider opacity-65",
                  isDarkContext ? "text-white" : "text-[#252525]"
                )}
              >
                {item.subtitle}
              </p>
            ) : null}
            {showExcerpt && item.excerpt ? (
              <p
                className={cn(
                  "mt-2 text-xs leading-relaxed line-clamp-3",
                  isDarkContext ? "text-white/75" : "text-[#252525]/75"
                )}
              >
                {item.excerpt}
              </p>
            ) : null}
          </div>

          {showCta ? (
            isEditor ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-xs font-bold",
                  isDarkContext ? "text-[#D5F36A]" : "text-[#000000]"
                )}
              >
                <span>{ctaText}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            ) : (
              <Link
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1 text-xs font-bold hover:underline",
                  isDarkContext ? "text-[#D5F36A]" : "text-[#000000]"
                )}
              >
                <span>{ctaText}</span>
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
