"use client";

import React, { useState } from "react";
import { Plus, Edit3, Trash2, Upload, X, AlertCircle, CheckCircle2, Wand2 } from "lucide-react";
import { parseJson, parseStringArray, slugify } from "@/lib/json";
import { cn } from "@/lib/cn";

export type ResourceType =
  | "services"
  | "solutions"
  | "projects"
  | "testimonials"
  | "team"
  | "articles"
  | "lead-magnets"
  | "faqs"
  | "metrics";

interface AdminContentManagerProps {
  resource: ResourceType;
  items: Array<Record<string, unknown>>;
  projects?: Array<{ id: string; name: string }>;
  initialEditRecordId?: string;
  onOpenStudioRecord?: (resource: ResourceType, id: string, title: string) => void;
  onRefresh: () => Promise<void>;
}

const STUDIO_COMPATIBLE_RESOURCES = new Set<ResourceType>([
  "services",
  "solutions",
  "projects",
  "articles",
  "testimonials",
  "team",
]);

function listToLines(val: unknown): string {
  if (Array.isArray(val)) return val.join("\n");
  if (typeof val === "string") return parseStringArray(val).join("\n");
  return "";
}

function linesToList(str: string): string[] {
  return str
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
}

function buildEditingCopy(
  resource: ResourceType,
  raw: Record<string, unknown>
): Record<string, unknown> {
  const copy: Record<string, unknown> = {
    ...raw,
    expectedUpdatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
  };

  if (resource === "projects") {
    copy.objectivesText = listToLines(raw.objectives);
    copy.deliverablesText = listToLines(raw.deliverables);
    copy.toolsUsedText = listToLines(raw.toolsUsed);
    copy.outcomesText = listToLines(raw.outcomes);
    copy.relatedServiceSlugsText = listToLines(raw.relatedServiceSlugs);
  } else if (resource === "services") {
    copy.targetAudienceText = listToLines(raw.targetAudience);
    copy.problemsAddressedText = listToLines(raw.problemsAddressed);
    copy.deliverablesText = listToLines(raw.deliverables);
    copy.benefitsText = listToLines(raw.benefits);
    copy.relatedProjectSlugsText = listToLines(raw.relatedProjectSlugs);
  } else if (resource === "solutions") {
    copy.includedServiceSlugsText = listToLines(raw.includedServiceSlugs);
    copy.deliverablesText = listToLines(raw.deliverables);
  } else if (resource === "testimonials") {
    copy.serviceCategoriesText = listToLines(raw.serviceCategories);
  } else if (resource === "team") {
    const social = parseJson<{ linkedin?: string; x?: string }>(
      String(raw.socialLinks || "{}"),
      {}
    );
    copy.linkedin = social.linkedin || "";
    copy.x = social.x || "";
  } else if (resource === "articles") {
    copy.relatedArticleSlugsText = listToLines(raw.relatedArticleSlugs);
    copy.tagsText = listToLines(raw.tags);
    copy.publishedAt = raw.publishedAt
      ? String(raw.publishedAt).slice(0, 10)
      : "";
  } else if (resource === "lead-magnets") {
    copy.checklistJson = JSON.stringify(
      parseJson(String(raw.checklistItems || "[]"), []),
      null,
      2
    );
  } else if (resource === "faqs") {
    copy.placementsText = listToLines(raw.placements);
  }

  return copy;
}

export function AdminContentManager({
  resource,
  items,
  projects = [],
  initialEditRecordId,
  onOpenStudioRecord,
  onRefresh,
}: AdminContentManagerProps) {
  const [editing, setEditing] = useState<Record<string, unknown> | null>(() => {
    if (!initialEditRecordId) return null;
    const match = items.find((i) => String(i.id) === initialEditRecordId);
    return match ? buildEditingCopy(resource, match) : null;
  });
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");
  const [conflictLatest, setConflictLatest] = useState<Record<string, unknown> | null>(null);
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const openCreate = () => {
    setError("");
    setIsNew(true);
    switch (resource) {
      case "projects":
        setEditing({
          name: "",
          slug: "",
          classification: "CONCEPT",
          clientName: "",
          industry: "",
          audienceSegment: "ECOMMERCE",
          platform: "Shopify",
          projectType: "E-commerce",
          projectUrl: "",
          shortDescription: "",
          overview: "",
          challenge: "",
          objectivesText: "",
          strategy: "",
          implementation: "",
          deliverablesText: "",
          toolsUsedText: "",
          outcomesText: "",
          relatedServiceSlugsText: "shopify-development",
          coverImage: "",
          featured: false,
          displayOrder: items.length + 1,
          status: "DRAFT",
          seoTitle: "",
          seoDescription: "",
        });
        break;
      case "services":
        setEditing({
          name: "",
          slug: "",
          category: "ECOMMERCE_WEB",
          shortDescription: "",
          fullDescription: "",
          heroHeading: "",
          heroDescription: "",
          heroImage: "",
          iconName: "sparkles",
          ctaLabel: "",
          ctaHref: "",
          targetAudienceText: "",
          problemsAddressedText: "",
          deliverablesText: "",
          benefitsText: "",
          relatedProjectSlugsText: "",
          displayOrder: items.length + 1,
          seoTitle: "",
          seoDescription: "",
          status: "DRAFT",
        });
        break;
      case "solutions":
        setEditing({
          name: "",
          slug: "",
          audience: "ECOMMERCE",
          badge: "",
          shortDescription: "",
          heroHeading: "",
          heroSubheading: "",
          heroDescription: "",
          includedServiceSlugsText: "",
          deliverablesText: "",
          ctaLabel: "Start a Project",
          ctaHref: "/start-a-project",
          seoTitle: "",
          seoDescription: "",
          displayOrder: items.length + 1,
          status: "DRAFT",
        });
        break;
      case "testimonials":
        setEditing({
          customerName: "",
          company: "",
          companyLogo: "",
          role: "",
          profileImage: "",
          rating: 5,
          displayOrder: items.length + 1,
          industry: "",
          audienceSegment: "ECOMMERCE",
          serviceCategoriesText: "Shopify Development",
          quoteText: "",
          videoUrl: "",
          videoTranscript: "",
          relatedProjectId: "",
          featured: false,
          permissionConfirmed: false,
          approvalStatus: "PENDING",
          status: "DRAFT",
        });
        break;
      case "metrics":
        setEditing({
          name: "",
          value: "",
          unit: "",
          category: "ECOMMERCE",
          projectId: "",
          baseline: "",
          measurementPeriod: "",
          measurementMethod: "",
          evidenceReference: "",
          permissionConfirmed: false,
          status: "DRAFT",
        });
        break;
      case "team":
        setEditing({
          name: "",
          jobTitle: "",
          category: "Leadership",
          biography: "",
          profileImage: "",
          email: "",
          linkedin: "",
          x: "",
          displayOrder: items.length + 1,
          status: "DRAFT",
        });
        break;
      case "articles":
        setEditing({
          title: "",
          slug: "",
          author: "Nexora Editorial Team",
          category: "E-commerce",
          coverImage: "",
          summary: "",
          content: "",
          readTimeMinutes: 5,
          publishedAt: "",
          seoTitle: "",
          seoDescription: "",
          relatedArticleSlugsText: "",
          tagsText: "",
          ctaTitle: "Ready to put this strategy into practice?",
          ctaDescription: "",
          ctaLabel: "Start a Project",
          ctaHref: "/start-a-project",
          featured: false,
          status: "DRAFT",
        });
        break;
      case "lead-magnets":
        setEditing({
          title: "",
          slug: "",
          category: "E-commerce",
          audienceSegment: "BOTH",
          shortDescription: "",
          resourceFormat: "CHECKLIST",
          checklistJson: JSON.stringify(
            [{ sectionTitle: "Section 1", items: ["Action item 1"] }],
            null,
            2
          ),
          status: "DRAFT",
        });
        break;
      case "faqs":
        setEditing({
          question: "",
          answer: "",
          category: "Services",
          placementsText: "home\nservices",
          displayOrder: items.length + 1,
          status: "PUBLISHED",
        });
        break;
    }
  };

  const openEdit = (raw: Record<string, unknown>) => {
    setError("");
    setConflictLatest(null);
    setIsNew(false);
    setEditing(buildEditingCopy(resource, raw));
  };

  const handleUploadImage = async (
    file: File,
    fieldKey: string
  ) => {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Image upload failed.");
        return;
      }
      setEditing((prev) => (prev ? { ...prev, [fieldKey]: data.url } : prev));
    } finally {
      setUploading(false);
    }
  };

  const buildPayload = (): Record<string, unknown> => {
    if (!editing) return {};
    const e = editing;
    switch (resource) {
      case "projects":
        return {
          ...e,
          slug: String(e.slug || slugify(String(e.name || ""))),
          objectives: linesToList(String(e.objectivesText || "")),
          deliverables: linesToList(String(e.deliverablesText || "")),
          toolsUsed: linesToList(String(e.toolsUsedText || "")),
          outcomes: linesToList(String(e.outcomesText || "")),
          relatedServiceSlugs: linesToList(String(e.relatedServiceSlugsText || "")),
          gallery: parseJson(String(e.gallery || "[]"), []),
          beforeAfter: e.beforeAfter
            ? parseJson(String(e.beforeAfter), null)
            : null,
          displayOrder: Number(e.displayOrder || 0),
        };
      case "services":
        return {
          ...e,
          slug: String(e.slug || slugify(String(e.name || ""))),
          targetAudience: linesToList(String(e.targetAudienceText || "")),
          problemsAddressed: linesToList(String(e.problemsAddressedText || "")),
          methodology: parseJson(String(e.methodology || "[]"), []),
          deliverables: linesToList(String(e.deliverablesText || "")),
          benefits: linesToList(String(e.benefitsText || "")),
          process: parseJson(String(e.process || "[]"), []),
          faqs: parseJson(String(e.faqs || "[]"), []),
          relatedProjectSlugs: linesToList(String(e.relatedProjectSlugsText || "")),
          displayOrder: Number(e.displayOrder || 0),
        };
      case "solutions":
        return {
          ...e,
          slug: String(e.slug || slugify(String(e.name || ""))),
          mainChallenges: parseJson(String(e.mainChallenges || "[]"), []),
          methodology: parseJson(String(e.methodology || "[]"), []),
          packages: parseJson(String(e.packages || "[]"), []),
          includedServiceSlugs: linesToList(
            String(e.includedServiceSlugsText || "")
          ),
          deliverables: linesToList(String(e.deliverablesText || "")),
          faqs: parseJson(String(e.faqs || "[]"), []),
          displayOrder: Number(e.displayOrder || 0),
        };
      case "testimonials":
        return {
          ...e,
          rating: Number(e.rating || 5),
          displayOrder: Number(e.displayOrder || 0),
          serviceCategories: linesToList(String(e.serviceCategoriesText || "")),
          relatedProjectId: e.relatedProjectId || null,
        };
      case "team":
        return {
          ...e,
          socialLinks: {
            linkedin: String(e.linkedin || ""),
            x: String(e.x || ""),
          },
          displayOrder: Number(e.displayOrder || 0),
        };
      case "articles":
        return {
          ...e,
          slug: String(e.slug || slugify(String(e.title || ""))),
          readTimeMinutes: Number(e.readTimeMinutes || 5),
          publishedAt:
            typeof e.publishedAt === "string" && e.publishedAt.trim().length > 0
              ? e.publishedAt.trim()
              : null,
          relatedArticleSlugs: linesToList(
            String(e.relatedArticleSlugsText || "")
          ),
          tags: linesToList(String(e.tagsText || "")),
        };
      case "lead-magnets":
        return {
          ...e,
          slug: String(e.slug || slugify(String(e.title || ""))),
          checklistItems: parseJson(String(e.checklistJson || "[]"), []),
        };
      case "faqs":
        return {
          ...e,
          placements: linesToList(String(e.placementsText || "home")),
          displayOrder: Number(e.displayOrder || 0),
        };
      case "metrics":
        return {
          ...e,
          projectId: e.projectId || null,
        };
    }
  };

  const submitSave = async (forceOverwrite = false) => {
    if (!editing || saving) return;
    setSaving(true);
    setError("");
    setConflictLatest(null);
    setActionError("");
    try {
      const payload = {
        ...buildPayload(),
        ...(forceOverwrite ? { forceOverwrite: true } : {}),
      };
      const res = await fetch(`/api/admin/content/${resource}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.conflict) {
        setConflictLatest(data.latestRecord || null);
        setError(data.error || "Record was updated in another session.");
        setSaving(false);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not save item.");
        setSaving(false);
        return;
      }
      setEditing(null);
      await onRefresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitSave(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this CMS item permanently?")) return;
    setActionError("");
    try {
      const res = await fetch(
        `/api/admin/content/${resource}?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.error || "Could not delete entry.");
        return;
      }
      await onRefresh();
    } catch {
      setActionError("Network error while deleting entry.");
    }
  };

  return (
    <div className="space-y-6">
      {actionError ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-[#252525]/70">
            {items.length} item(s) in {resource}
          </p>
          {STUDIO_COMPATIBLE_RESOURCES.has(resource) ? (
            <span className="px-2.5 py-0.5 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold uppercase tracking-wider">
              Dual Mode: Standard Form + Studio Builder
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-[#F7F5EF] border border-[#252525]/15 text-[#252525]/70 text-[10px] font-bold uppercase tracking-wider">
              Standard Form CMS Only
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Entry</span>
        </button>
      </div>

      {/* Items List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const title = String(
            item.name || item.title || item.customerName || item.question || item.id
          );
          const subtitle = String(
            item.slug ||
              item.company ||
              item.jobTitle ||
              item.category ||
              item.industry ||
              ""
          );
          const status = String(item.status || "PUBLISHED");

          return (
            <div
              key={String(item.id)}
              className="rounded-2xl border border-[#252525]/15 bg-white p-5 flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      status === "PUBLISHED"
                        ? "bg-[#D5F36A] text-[#000000]"
                        : "bg-[#252525]/10 text-[#252525]/70"
                    )}
                  >
                    {status}
                  </span>
                  {item.classification ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E7A17B]/25 text-[#000000] text-[10px] font-bold uppercase">
                      {String(item.classification)}
                    </span>
                  ) : null}
                  {resource === "testimonials" ? (
                    <span className="text-[10px] font-semibold text-[#000000]/70">
                      {item.permissionConfirmed ? "Permission ✓" : "Permission pending"}
                    </span>
                  ) : null}
                  {resource === "metrics" ? (
                    <span className="text-[10px] font-semibold text-[#000000]/70">
                      {item.permissionConfirmed && item.evidenceReference
                        ? "Verified ✓"
                        : "Needs evidence & permission"}
                    </span>
                  ) : null}
                </div>
                <h4 className="font-display font-bold text-base text-[#000000] truncate">
                  {title}
                </h4>
                {subtitle ? (
                  <p className="text-xs text-[#252525]/65 truncate mt-0.5">
                    {subtitle}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {STUDIO_COMPATIBLE_RESOURCES.has(resource) && onOpenStudioRecord ? (
                  <button
                    type="button"
                    onClick={() => onOpenStudioRecord(resource, String(item.id), title)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#000000] text-[#D5F36A] text-[11px] font-bold hover:bg-[#1A1A1A] cursor-pointer"
                    title="Design this item visually in Studio Builder"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Studio Visual</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label={`Edit ${title}`}
                  className="p-2 rounded-xl border border-[#252525]/15 hover:border-[#000000] cursor-pointer"
                  title="Edit structured fields (Mode B)"
                >
                  <Edit3 className="w-4 h-4 text-[#000000]" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(String(item.id))}
                  aria-label={`Delete ${title}`}
                  className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Editor */}
      {editing ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#000000]/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-[#252525]/20 shadow-2xl"
          >
            <div className="p-5 bg-[#000000] text-white flex items-center justify-between">
              <h3 className="font-display text-lg font-bold capitalize">
                {isNew ? `New ${resource}` : `Edit ${resource}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm">
              {error ? (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                  {conflictLatest ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEdit(conflictLatest)}
                        className="px-3 py-1 rounded-lg bg-white border border-red-200 text-xs font-bold text-black cursor-pointer"
                      >
                        Reload Latest Version
                      </button>
                      <button
                        type="button"
                        onClick={() => submitSave(true)}
                        className="px-3 py-1 rounded-lg bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Force Overwrite Anyway
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Dynamic fields per resource */}
              {"name" in editing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Name *</label>
                    <input
                      required
                      value={String(editing.name || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  {"slug" in editing ? (
                    <div>
                      <label className="block font-semibold mb-1">Slug</label>
                      <input
                        value={String(editing.slug || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, slug: e.target.value })
                        }
                        placeholder="auto-generated-from-name"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {"title" in editing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Title *</label>
                    <input
                      required
                      value={String(editing.title || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, title: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  {"slug" in editing ? (
                    <div>
                      <label className="block font-semibold mb-1">Slug</label>
                      <input
                        value={String(editing.slug || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, slug: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {resource === "projects" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Classification
                      </label>
                      <select
                        value={String(editing.classification || "CONCEPT")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            classification: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="CONCEPT">Concept Project</option>
                        <option value="CLIENT">Client Project</option>
                        <option value="INTERNAL">Internal Agency Project</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Audience Segment
                      </label>
                      <select
                        value={String(editing.audienceSegment || "ECOMMERCE")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            audienceSegment: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="ECOMMERCE">E-commerce</option>
                        <option value="BUSINESS">Business Growth</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Industry *
                      </label>
                      <input
                        required
                        value={String(editing.industry || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, industry: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Client / Brand Name</label>
                      <input
                        value={String(editing.clientName || "")}
                        onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
                        placeholder="Optional client or concept brand"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Live Project URL</label>
                      <input
                        value={String(editing.projectUrl || "")}
                        onChange={(e) => setEditing({ ...editing, projectUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Tools &amp; Stack Used (one per line)</label>
                    <textarea
                      rows={2}
                      value={String(editing.toolsUsedText || "")}
                      onChange={(e) => setEditing({ ...editing, toolsUsedText: e.target.value })}
                      placeholder={"Shopify Plus\nNext.js\nKlaviyo"}
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Platform *
                      </label>
                      <input
                        required
                        value={String(editing.platform || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, platform: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Project Type *
                      </label>
                      <input
                        required
                        value={String(editing.projectType || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, projectType: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Cover Image URL or Upload
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={String(editing.coverImage || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, coverImage: e.target.value })
                        }
                        placeholder="/images/work/..."
                        className="flex-1 px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F7F5EF] border border-[#252525]/20 text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploading ? "..." : "Upload"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadImage(f, "coverImage");
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Short Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.shortDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          shortDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Overview *</label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.overview || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, overview: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Challenge *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.challenge || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, challenge: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Strategy *</label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.strategy || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, strategy: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Deliverables (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={String(editing.deliverablesText || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            deliverablesText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Outcomes (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={String(editing.outcomesText || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, outcomesText: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.featured)}
                      onChange={(e) =>
                        setEditing({ ...editing, featured: e.target.checked })
                      }
                    />
                    <span>Feature on Homepage</span>
                  </label>
                </>
              ) : null}

              {resource === "services" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Department
                      </label>
                      <select
                        value={String(editing.category || "ECOMMERCE_WEB")}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="ECOMMERCE_WEB">
                          01. E-commerce &amp; Web
                        </option>
                        <option value="EMAIL_AUTOMATION">
                          02. Email &amp; Automation
                        </option>
                        <option value="DIGITAL_MARKETING">
                          03. Digital Marketing
                        </option>
                        <option value="SEO_GROWTH">
                          04. SEO &amp; Growth CRO
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Display Order
                      </label>
                      <input
                        type="number"
                        value={Number(editing.displayOrder || 0)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            displayOrder: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Icon Key</label>
                      <input
                        value={String(editing.iconName || "sparkles")}
                        onChange={(e) => setEditing({ ...editing, iconName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">CTA Button Text</label>
                      <input
                        value={String(editing.ctaLabel || "")}
                        onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                        placeholder="Enquire About Service"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">CTA Link URL</label>
                      <input
                        value={String(editing.ctaHref || "")}
                        onChange={(e) => setEditing({ ...editing, ctaHref: e.target.value })}
                        placeholder="/start-a-project"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Hero Heading *
                    </label>
                    <input
                      required
                      value={String(editing.heroHeading || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, heroHeading: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Hero Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.heroDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          heroDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Short Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.shortDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          shortDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Full Description *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={String(editing.fullDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          fullDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Deliverables (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={String(editing.deliverablesText || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            deliverablesText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Business Benefits (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={String(editing.benefitsText || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, benefitsText: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {resource === "solutions" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Audience
                      </label>
                      <select
                        value={String(editing.audience || "ECOMMERCE")}
                        onChange={(e) =>
                          setEditing({ ...editing, audience: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="ECOMMERCE">E-commerce</option>
                        <option value="BUSINESS">Business Growth</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        CTA Label
                      </label>
                      <input
                        value={String(editing.ctaLabel || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, ctaLabel: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Icon Key</label>
                      <input
                        value={String(editing.iconName || "sparkles")}
                        onChange={(e) => setEditing({ ...editing, iconName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">CTA Button Text</label>
                      <input
                        value={String(editing.ctaLabel || "")}
                        onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                        placeholder="Enquire About Service"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">CTA Link URL</label>
                      <input
                        value={String(editing.ctaHref || "")}
                        onChange={(e) => setEditing({ ...editing, ctaHref: e.target.value })}
                        placeholder="/start-a-project"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Hero Heading *
                    </label>
                    <input
                      required
                      value={String(editing.heroHeading || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, heroHeading: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Short Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.shortDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          shortDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Deliverables (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={String(editing.deliverablesText || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          deliverablesText: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                </>
              ) : null}

              {resource === "testimonials" ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#F7F5EF] border border-[#000000]/20 text-xs text-[#000000]">
                    <strong>Governance Rule:</strong> Testimonials cannot be set
                    to PUBLISHED unless Permission Confirmed is checked and
                    Approval Status is APPROVED.
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Customer Name *
                      </label>
                      <input
                        required
                        value={String(editing.customerName || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            customerName: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Company *
                      </label>
                      <input
                        required
                        value={String(editing.company || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, company: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Role</label>
                      <input
                        value={String(editing.role || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, role: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Industry
                      </label>
                      <input
                        value={String(editing.industry || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, industry: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Company Logo URL</label>
                      <input
                        value={String(editing.companyLogo || "")}
                        onChange={(e) => setEditing({ ...editing, companyLogo: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Star Rating (1-5)</label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={Number(editing.rating ?? 5)}
                        onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Display Order</label>
                      <input
                        type="number"
                        value={Number(editing.displayOrder ?? 0)}
                        onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Quote Text *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={String(editing.quoteText || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, quoteText: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Related Project
                      </label>
                      <select
                        value={String(editing.relatedProjectId || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            relatedProjectId: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="">None</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Approval Status
                      </label>
                      <select
                        value={String(editing.approvalStatus || "PENDING")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            approvalStatus: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Audience Segment
                      </label>
                      <select
                        value={String(editing.audienceSegment || "ECOMMERCE")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            audienceSegment: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="ECOMMERCE">ECOMMERCE</option>
                        <option value="BUSINESS">BUSINESS</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Video Testimonial URL (Optional)
                      </label>
                      <input
                        value={String(editing.videoUrl || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, videoUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Service Categories (One per line)
                      </label>
                      <textarea
                        rows={2}
                        value={String(editing.serviceCategoriesText || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            serviceCategoriesText: e.target.value,
                          })
                        }
                        placeholder="Shopify Development"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Video Transcript (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={String(editing.videoTranscript || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            videoTranscript: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-5">
                    <label className="flex items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.permissionConfirmed)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            permissionConfirmed: e.target.checked,
                          })
                        }
                      />
                      <span>Client Permission Confirmed</span>
                    </label>
                    <label className="flex items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.featured)}
                        onChange={(e) =>
                          setEditing({ ...editing, featured: e.target.checked })
                        }
                      />
                      <span>Featured Review</span>
                    </label>
                  </div>
                </>
              ) : null}

              {resource === "metrics" ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#F7F5EF] border border-[#000000]/20 text-xs text-[#000000]">
                    <strong>Governance Rule:</strong> Metrics cannot publish
                    without a documented baseline, evidence reference, and
                    client permission confirmation.
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Value *</label>
                      <input
                        required
                        value={String(editing.value || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, value: e.target.value })
                        }
                        placeholder="e.g. +24%"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Unit</label>
                      <input
                        value={String(editing.unit || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, unit: e.target.value })
                        }
                        placeholder="CVR / Leads"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Category
                      </label>
                      <select
                        value={String(editing.category || "ECOMMERCE")}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="AGENCY">Agency</option>
                        <option value="ECOMMERCE">E-commerce</option>
                        <option value="BUSINESS_GROWTH">Business Growth</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Baseline *
                      </label>
                      <input
                        required
                        value={String(editing.baseline || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, baseline: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Measurement Period *
                      </label>
                      <input
                        required
                        value={String(editing.measurementPeriod || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            measurementPeriod: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Measurement Method *
                      </label>
                      <input
                        required
                        value={String(editing.measurementMethod || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            measurementMethod: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Evidence Reference
                      </label>
                      <input
                        value={String(editing.evidenceReference || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            evidenceReference: e.target.value,
                          })
                        }
                        placeholder="GA4 / Shopify export reference"
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Related Project (Optional)
                    </label>
                    <select
                      value={String(editing.projectId || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, projectId: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                    >
                      <option value="">None</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.permissionConfirmed)}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          permissionConfirmed: e.target.checked,
                        })
                      }
                    />
                    <span>Client Permission Confirmed</span>
                  </label>
                </>
              ) : null}

              {resource === "team" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Job Title *
                      </label>
                      <input
                        required
                        value={String(editing.jobTitle || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, jobTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Category
                      </label>
                      <input
                        value={String(editing.category || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Contact Email (Optional)</label>
                    <input
                      type="email"
                      value={String(editing.email || "")}
                      onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Profile Image URL or Upload
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={String(editing.profileImage || "")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            profileImage: e.target.value,
                          })
                        }
                        className="flex-1 px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F7F5EF] border border-[#252525]/20 text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadImage(f, "profileImage");
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Biography *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={String(editing.biography || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, biography: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                </>
              ) : null}

              {resource === "articles" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Author *</label>
                      <input
                        required
                        value={String(editing.author || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, author: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Category *
                      </label>
                      <input
                        required
                        value={String(editing.category || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Read Time (min)
                      </label>
                      <input
                        type="number"
                        value={Number(editing.readTimeMinutes || 5)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            readTimeMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Cover Image URL or Upload
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={String(editing.coverImage || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, coverImage: e.target.value })
                        }
                        className="flex-1 px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F7F5EF] border border-[#252525]/20 text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadImage(f, "coverImage");
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Summary *</label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.summary || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, summary: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Article Content (Markdown) *
                    </label>
                    <textarea
                      rows={6}
                      required
                      value={String(editing.content || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, content: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 font-mono text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block font-semibold mb-1">
                        Publish Date (Optional / Scheduled)
                      </label>
                      <input
                        type="date"
                        value={
                          editing.publishedAt
                            ? String(editing.publishedAt).slice(0, 10)
                            : ""
                        }
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            publishedAt: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <label className="flex items-center gap-2 font-semibold pt-5">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.featured)}
                        onChange={(e) =>
                          setEditing({ ...editing, featured: e.target.checked })
                        }
                      />
                      <span>Featured Article</span>
                    </label>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Tags (one per line)</label>
                    <textarea
                      rows={2}
                      value={String(editing.tagsText || "")}
                      onChange={(e) => setEditing({ ...editing, tagsText: e.target.value })}
                      placeholder={"CRO\nShopify Plus\nRetention"}
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                </>
              ) : null}

              {resource === "lead-magnets" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Category
                      </label>
                      <input
                        value={String(editing.category || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Format</label>
                      <select
                        value={String(editing.resourceFormat || "CHECKLIST")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            resourceFormat: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                      >
                        <option value="AUDIT">AUDIT</option>
                        <option value="CHECKLIST">CHECKLIST</option>
                        <option value="BLUEPRINT">BLUEPRINT</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Short Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={String(editing.shortDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          shortDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Checklist Sections JSON
                    </label>
                    <textarea
                      rows={5}
                      value={String(editing.checklistJson || "[]")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          checklistJson: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 font-mono text-xs"
                    />
                  </div>
                </>
              ) : null}

              {resource === "faqs" ? (
                <>
                  <div>
                    <label className="block font-semibold mb-1">
                      Question *
                    </label>
                    <input
                      required
                      value={String(editing.question || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, question: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Answer *</label>
                    <textarea
                      rows={4}
                      required
                      value={String(editing.answer || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, answer: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">
                        Category
                      </label>
                      <input
                        value={String(editing.category || "")}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Placements (home, services, ecommerce, business)
                      </label>
                      <textarea
                        rows={2}
                        value={String(editing.placementsText || "home")}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            placementsText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={Number(editing.displayOrder ?? 0)}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          displayOrder: Number(e.target.value),
                        })
                      }
                      className="w-full sm:w-40 px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                </>
              ) : null}

              {/* Shared SEO + Publication Status */}
              {"seoTitle" in editing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#252525]/10">
                  <div>
                    <label className="block font-semibold mb-1">SEO Title</label>
                    <input
                      value={String(editing.seoTitle || "")}
                      onChange={(e) =>
                        setEditing({ ...editing, seoTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      SEO Description
                    </label>
                    <input
                      value={String(editing.seoDescription || "")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          seoDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/20"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label className="block font-semibold mb-1">
                  Publication Status
                </label>
                <select
                  value={String(editing.status || "DRAFT")}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white"
                >
                  <option value="DRAFT">DRAFT</option>
                  {resource === "articles" ? (
                    <option value="SCHEDULED">SCHEDULED</option>
                  ) : null}
                  <option value="PUBLISHED">PUBLISHED</option>
                </select>
              </div>
            </div>

            <div className="p-5 border-t border-[#252525]/15 bg-[#F7F5EF] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-full border border-[#252525]/20 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? "Saving..." : "Save Entry"}</span>
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
