"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquareQuote, Play, FileText, ArrowUpRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";

export interface PublicTestimonial {
  id: string;
  customerName: string;
  company: string;
  role: string;
  profileImage: string;
  industry: string;
  audienceSegment: string;
  serviceCategories: string[];
  quoteText: string;
  videoUrl: string;
  videoTranscript: string;
  featured: boolean;
  relatedProject: {
    id: string;
    name: string;
    slug: string;
    classification: string;
  } | null;
}

const CANDIDATE_FILTERS = [
  "E-commerce",
  "Business Growth",
  "Website Development",
  "Shopify Development",
  "Email Marketing",
  "Digital Marketing",
  "SEO",
];

export function TestimonialsBrowser({
  testimonials,
}: {
  testimonials: PublicTestimonial[];
}) {
  const [activeFilter, setActiveFilter] = useState("All");
  const [openTranscriptId, setOpenTranscriptId] = useState<string | null>(null);

  // PRD 14.4: Only display a filter when at least one published testimonial belongs to it
  const availableFilters = useMemo(() => {
    const present = CANDIDATE_FILTERS.filter((filter) =>
      testimonials.some((t) => {
        if (filter === "E-commerce" && t.audienceSegment === "ECOMMERCE")
          return true;
        if (filter === "Business Growth" && t.audienceSegment === "BUSINESS")
          return true;
        return t.serviceCategories.some(
          (cat) => cat.toLowerCase() === filter.toLowerCase()
        );
      })
    );
    return present.length > 0 ? ["All", ...present] : [];
  }, [testimonials]);

  const filtered = useMemo(() => {
    if (activeFilter === "All") return testimonials;
    return testimonials.filter((t) => {
      if (activeFilter === "E-commerce" && t.audienceSegment === "ECOMMERCE")
        return true;
      if (activeFilter === "Business Growth" && t.audienceSegment === "BUSINESS")
        return true;
      return t.serviceCategories.some(
        (cat) => cat.toLowerCase() === activeFilter.toLowerCase()
      );
    });
  }, [testimonials, activeFilter]);

  const videoTestimonials = testimonials.filter((t) => Boolean(t.videoUrl));

  return (
    <div className="space-y-12">
      {availableFilters.length > 0 ? (
        <div
          role="tablist"
          aria-label="Filter testimonials"
          className="flex flex-wrap gap-2.5"
        >
          {availableFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={activeFilter === filter}
              onClick={() => {
                setActiveFilter(filter);
                trackEvent({
                  eventName: "testimonial_interaction",
                  label: `filter_${filter}`,
                });
              }}
              className={cn(
                "px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer",
                activeFilter === filter
                  ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                  : "bg-white text-[#252525] border-[#252525]/20 hover:border-[#000000]"
              )}
            >
              {filter}
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        {filtered.map((t) => (
          <article
            key={t.id}
            className="rounded-2xl border border-[#252525]/15 bg-white p-7 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <MessageSquareQuote className="w-6 h-6 text-[#000000]/40" />
                {t.industry ? (
                  <span className="px-3 py-1 rounded-full bg-[#F7F5EF] border border-[#252525]/10 text-xs font-semibold text-[#000000]">
                    {t.industry}
                  </span>
                ) : null}
              </div>
              <p className="text-base sm:text-lg leading-relaxed text-[#252525] mb-6">
                &ldquo;{t.quoteText}&rdquo;
              </p>
            </div>

            <div className="pt-4 border-t border-[#252525]/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {t.profileImage ? (
                  <img
                    src={t.profileImage}
                    alt={t.customerName}
                    className="w-11 h-11 rounded-full object-cover border border-[#252525]/15"
                  />
                ) : null}
                <div>
                  <p className="font-display font-bold text-[#000000]">
                    {t.customerName}
                  </p>
                  <p className="text-xs text-[#252525]/70">
                    {t.role ? `${t.role}, ` : ""}
                    {t.company}
                  </p>
                </div>
              </div>
              {t.relatedProject ? (
                <Link
                  href={`/work/${t.relatedProject.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#000000] hover:underline"
                >
                  <span>{t.relatedProject.name}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      {videoTestimonials.length > 0 ? (
        <div className="pt-8 border-t border-[#252525]/15">
          <h3 className="font-display text-2xl font-bold text-[#000000] mb-6">
            Video Testimonials
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {videoTestimonials.map((vt) => (
              <div
                key={vt.id}
                className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden"
              >
                <div className="bg-[#000000] aspect-video relative">
                  <video
                    src={vt.videoUrl}
                    controls
                    preload="metadata"
                    onPlay={() =>
                      trackEvent({
                        eventName: "video_testimonial_play",
                        label: vt.customerName,
                      })
                    }
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="font-display font-bold text-[#000000] flex items-center gap-2">
                      <Play className="w-4 h-4 text-[#E7A17B]" />
                      <span>
                        {vt.customerName} — {vt.company}
                      </span>
                    </p>
                    {vt.videoTranscript ? (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenTranscriptId(
                            openTranscriptId === vt.id ? null : vt.id
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#000000] underline cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>
                          {openTranscriptId === vt.id
                            ? "Hide Transcript"
                            : "Read Transcript"}
                        </span>
                      </button>
                    ) : null}
                  </div>
                  {openTranscriptId === vt.id && vt.videoTranscript ? (
                    <p className="mt-3 p-4 rounded-xl bg-[#F7F5EF] text-xs leading-relaxed text-[#252525]/85">
                      {vt.videoTranscript}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
