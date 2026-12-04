"use client";

import React, { useState } from "react";
import { Download, Eye, X, CheckCircle2 } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export interface LeadMagnetData {
  id: string;
  title: string;
  slug: string;
  category: string;
  audienceSegment: string;
  shortDescription: string;
  resourceFormat: string;
  checklistItems: Array<{ sectionTitle: string; items: string[] }>;
}

export function LeadMagnetCard({ resource }: { resource: LeadMagnetData }) {
  const [previewOpen, setPreviewOpen] = useState(false);

  const trackDownload = () => {
    trackEvent({
      eventName: "lead_magnet_download",
      label: resource.slug,
      audience: resource.audienceSegment,
    });
  };

  return (
    <>
      <div className="h-full flex flex-col justify-between rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-6 hover:border-[#000000] transition-colors">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="px-3 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-[11px] font-bold uppercase tracking-[0.12em]">
              {resource.resourceFormat}
            </span>
            <span className="text-xs font-medium text-[#252525]/65">
              {resource.category}
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-[#000000] mb-2.5">
            {resource.title}
          </h3>
          <p className="text-sm leading-relaxed text-[#252525]/75 mb-6">
            {resource.shortDescription}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#252525]/10">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#252525]/25 text-xs font-semibold text-[#000000] hover:border-[#000000] bg-white transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Guide</span>
          </button>
          <a
            href={`/api/lead-magnets/${resource.slug}/download`}
            download={`${resource.slug}.md`}
            onClick={trackDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download (.md)</span>
          </a>
        </div>
      </div>

      {previewOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={resource.title}
          className="fixed inset-0 z-50 bg-[#000000]/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white text-[#252525] border border-[#252525]/20 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-start justify-between gap-4 p-6 bg-[#000000] text-white">
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-[#D5F36A] mb-1">
                  {resource.category} • {resource.resourceFormat}
                </span>
                <h4 className="font-display text-2xl font-bold">
                  {resource.title}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
                className="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center hover:border-[#D5F36A] text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6">
              <p className="text-sm text-[#252525]/80">
                {resource.shortDescription}
              </p>
              {resource.checklistItems.map((sec) => (
                <div
                  key={sec.sectionTitle}
                  className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-5"
                >
                  <h5 className="font-display font-bold text-[#000000] mb-3">
                    {sec.sectionTitle}
                  </h5>
                  <ul className="space-y-2.5">
                    {sec.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#252525]/85"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#000000] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="p-5 border-t border-[#252525]/15 bg-[#F7F5EF] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#252525]/65">
                Ready for immediate team download
              </span>
              <a
                href={`/api/lead-magnets/${resource.slug}/download`}
                download={`${resource.slug}.md`}
                onClick={trackDownload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Resource</span>
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
