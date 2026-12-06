"use client";

import React from "react";
import { Database, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { DynamicFieldBinding, StudioNode } from "@/lib/studio/types";

const RECORD_FIELD_OPTIONS: Record<
  "text" | "image" | "url",
  Array<{ value: string; label: string }>
> = {
  text: [
    { value: "title", label: "Record Title / Name" },
    { value: "name", label: "Name" },
    { value: "shortDescription", label: "Short Description / Summary" },
    { value: "overview", label: "Overview / Full Description" },
    { value: "challenge", label: "Challenge Copy" },
    { value: "strategy", label: "Solution & Strategy" },
    { value: "badge", label: "Category / Classification Badge" },
    { value: "category", label: "Category" },
    { value: "industry", label: "Industry" },
    { value: "platform", label: "Platform / Stack" },
    { value: "deliverables", label: "Deliverables List" },
    { value: "benefits", label: "Benefits List" },
    { value: "toolsUsed", label: "Tools Used" },
    { value: "clientName", label: "Client / Brand Name" },
    { value: "content", label: "Full Article / Body Content" },
    { value: "author", label: "Author Name" },
    { value: "ctaLabel", label: "Record CTA Label" },
  ],
  image: [
    { value: "heroImage", label: "Featured / Hero Image" },
    { value: "coverImage", label: "Cover / Thumbnail Image" },
  ],
  url: [
    { value: "ctaHref", label: "Record Action URL" },
    { value: "projectUrl", label: "Live Project URL" },
  ],
};

const SITE_FIELD_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "agencyName", label: "Site: Agency Name" },
  { value: "tagline", label: "Site: Brand Tagline" },
  { value: "heroHeadline", label: "Site: Global Hero Headline" },
  { value: "contactEmail", label: "Site: Contact Email" },
  { value: "contactPhone", label: "Site: Contact Phone" },
  { value: "footerDescription", label: "Site: Footer Description" },
];

export function DynamicBindingSelect({
  node,
  targetProp,
  kind = "text",
  onUpdateNode,
}: {
  node: StudioNode;
  targetProp: string;
  kind?: "text" | "image" | "url";
  onUpdateNode: (updater: (prev: StudioNode) => StudioNode) => void;
}) {
  const activeBinding = node.bindings?.[targetProp] as DynamicFieldBinding | undefined;
  const currentEncoded = activeBinding
    ? `${activeBinding.source}:${activeBinding.field}`
    : "";

  const handleChange = (encoded: string) => {
    if (node.locked) return;
    if (!encoded) {
      onUpdateNode((prev) => {
        const nextBindings = { ...(prev.bindings || {}) };
        delete nextBindings[targetProp];
        return { ...prev, bindings: nextBindings };
      });
      return;
    }
    const [source, field] = encoded.split(":");
    onUpdateNode((prev) => ({
      ...prev,
      bindings: {
        ...(prev.bindings || {}),
        [targetProp]: {
          source: source === "site" ? "site" : "record",
          field,
          fallback: String((prev.content || {})[targetProp] || ""),
        },
      },
    }));
  };

  return (
    <div className="mt-1 flex items-center gap-1.5">
      <div className="relative flex-1">
        <Database
          className={cn(
            "w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none",
            activeBinding ? "text-[#000000]" : "text-[#252525]/45"
          )}
        />
        <select
          disabled={Boolean(node.locked)}
          value={currentEncoded}
          onChange={(e) => handleChange(e.target.value)}
          className={cn(
            "w-full pl-6 pr-2 py-1 rounded-lg border text-[10px] font-semibold focus:outline-none",
            activeBinding
              ? "border-[#000000] bg-[#D5F36A]/35 text-[#000000]"
              : "border-[#252525]/15 bg-[#F7F5EF] text-[#252525]/75"
          )}
          title="Bind property to Dynamic Content Field"
        >
          <option value="">Dynamic Source: Static Value</option>
          <optgroup label="Active Content Record">
            {RECORD_FIELD_OPTIONS[kind].map((opt) => (
              <option key={`rec:${opt.value}`} value={`record:${opt.value}`}>
                Record → {opt.label}
              </option>
            ))}
          </optgroup>
          {kind === "text" ? (
            <optgroup label="Global Site Settings">
              {SITE_FIELD_OPTIONS.map((opt) => (
                <option key={`site:${opt.value}`} value={`site:${opt.value}`}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </div>
      {activeBinding ? (
        <button
          type="button"
          onClick={() => handleChange("")}
          title="Remove dynamic binding"
          className="p-1 rounded-md border border-[#252525]/15 text-[#252525]/70 hover:text-red-600 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      ) : null}
    </div>
  );
}
