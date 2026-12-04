"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ParsedProject } from "@/lib/cms";
import { ClassificationBadge } from "@/components/ui/SitePrimitives";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";

export function WorkCatalogClient({ projects }: { projects: ParsedProject[] }) {
  const [activeFilter, setActiveFilter] = useState("All");
  const prefersReduced = useReducedMotion();

  // PRD 13.1: Only show categories that have published projects!
  const availableFilters = useMemo(() => {
    const candidateCategories = [
      "E-commerce",
      "Shopify Development",
      "Email Marketing",
      "Website Design",
      "WordPress",
      "Landing Pages",
      "Digital Growth",
    ];

    const present = candidateCategories.filter((cat) =>
      projects.some((p) => {
        const typeMatch = p.projectType.toLowerCase() === cat.toLowerCase();
        const platformMatch = p.platform
          .toLowerCase()
          .includes(cat.toLowerCase().replace(" development", ""));
        const audienceMatch =
          (cat === "E-commerce" && p.audienceSegment === "ECOMMERCE") ||
          (cat === "Digital Growth" && p.audienceSegment === "BUSINESS");
        const serviceMatch = p.relatedServiceSlugs.some((slug) =>
          slug.includes(cat.toLowerCase().split(" ")[0])
        );
        return typeMatch || platformMatch || audienceMatch || serviceMatch;
      })
    );

    return ["All", ...present];
  }, [projects]);

  const filtered = useMemo(() => {
    if (activeFilter === "All") return projects;
    return projects.filter((p) => {
      const cat = activeFilter.toLowerCase();
      return (
        p.projectType.toLowerCase() === cat ||
        p.platform.toLowerCase().includes(cat.replace(" development", "")) ||
        (cat === "e-commerce" && p.audienceSegment === "ECOMMERCE") ||
        (cat === "digital growth" && p.audienceSegment === "BUSINESS") ||
        p.relatedServiceSlugs.some((slug) => slug.includes(cat.split(" ")[0]))
      );
    });
  }, [projects, activeFilter]);

  return (
    <div>
      {/* Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter projects by category"
        className="flex flex-wrap gap-2.5 mb-10"
      >
        {availableFilters.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveFilter(filter);
                trackEvent({
                  eventName: "work_filter",
                  label: filter,
                });
              }}
              className={cn(
                "px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer",
                isActive
                  ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                  : "bg-white text-[#252525] border-[#252525]/20 hover:border-[#000000]"
              )}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        <AnimatePresence mode="popLayout">
          {filtered.map((project) => (
            <motion.article
              key={project.id}
              layout={!prefersReduced}
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden flex flex-col justify-between hover:border-[#000000] transition-colors"
            >
              <div>
                <Link href={`/work/${project.slug}`} className="block overflow-hidden border-b border-[#252525]/10 bg-[#F7F5EF]">
                  <img
                    src={project.coverImage}
                    alt={`${project.name} (${project.classification})`}
                    className="w-full aspect-[16/10] object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </Link>
                <div className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <ClassificationBadge classification={project.classification} />
                    <span className="text-xs font-semibold text-[#252525]/65">
                      {project.industry}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#000000] mb-2">
                    <Link href={`/work/${project.slug}`} className="hover:underline">
                      {project.name}
                    </Link>
                  </h2>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#000000]/60 mb-3">
                    {project.projectType} • {project.platform}
                  </p>
                  <p className="text-sm text-[#252525]/80 leading-relaxed mb-4">
                    {project.shortDescription}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.relatedServiceSlugs.slice(0, 3).map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-0.5 rounded-full bg-[#F7F5EF] border border-[#252525]/10 text-[11px] font-medium text-[#000000]"
                      >
                        {s.replace(/-/g, " ")}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-3 border-t border-[#252525]/10 flex items-center justify-between">
                <span className="text-xs text-[#252525]/65">
                  {project.deliverables.length} deliverables
                </span>
                <Link
                  href={`/work/${project.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#000000] hover:underline"
                >
                  <span>View Case Study</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
