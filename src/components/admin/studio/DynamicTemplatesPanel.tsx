"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Layers,
  Plus,
  Send,
  Trash2,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { RawTemplateRow } from "@/components/admin/studio/ThemeChromeBuilder";
import type { BuilderTemplateKind } from "@/lib/studio/theme-types";

const DYNAMIC_TEMPLATE_KINDS: Array<{
  type: BuilderTemplateKind;
  label: string;
  description: string;
  sampleUrl: string;
}> = [
  {
    type: "SINGLE_PROJECT",
    label: "Single Portfolio Project",
    description: "Controls showcase hero, challenge/strategy & deliverables across /work/[slug]",
    sampleUrl: "/work/velora-beauty",
  },
  {
    type: "SINGLE_SERVICE",
    label: "Single Agency Service",
    description: "Controls capability overview, benefits & conversion flow across /services/[slug]",
    sampleUrl: "/services/shopify-development",
  },
  {
    type: "SINGLE_POST",
    label: "Single Blog / Insight Post",
    description: "Controls editorial header, featured cover, reading typography across /insights/[slug]",
    sampleUrl: "/insights",
  },
  {
    type: "SINGLE_SOLUTION",
    label: "Single Growth Solution",
    description: "Controls dynamic structure on /solutions/ecommerce-growth & /solutions/business-growth",
    sampleUrl: "/solutions/ecommerce-growth",
  },
  {
    type: "CUSTOM_SINGLE",
    label: "Custom Content Single Entry",
    description: "Controls rendering for custom Dynamic Content Types at /collections/[type]/[slug]",
    sampleUrl: "/search",
  },
  {
    type: "ARCHIVE",
    label: "Archive / Listing Override",
    description: "Shared template for archive & listing views (or assign collections inside pages)",
    sampleUrl: "/search",
  },
  {
    type: "ERROR_404",
    label: "Global 404 Error Page",
    description: "Controls the live website /404 page shown when visitors hit missing URLs",
    sampleUrl: "/non-existent-route-preview",
  },
];

export function DynamicTemplatesPanel({
  templates,
  canEditGlobal = true,
  canEditDynamic = true,
  onOpenTemplateBuilder,
  onRefresh,
}: {
  templates: RawTemplateRow[];
  canEditGlobal?: boolean;
  canEditDynamic?: boolean;
  onOpenTemplateBuilder: (tpl: RawTemplateRow) => void;
  onRefresh: () => Promise<void>;
}) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<BuilderTemplateKind>("SINGLE_PROJECT");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const dynamicTemplates = useMemo(
    () =>
      templates.filter(
        (t) => t.type !== "HEADER" && t.type !== "FOOTER"
      ),
    [templates]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          type: newType,
          status: "DRAFT",
          priority: 20,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create template.");
        return;
      }
      setNewName("");
      setNotice(`Created "${json.template.name}" as DRAFT.`);
      await onRefresh();
    } catch {
      setError("Network error while creating dynamic template.");
    } finally {
      setCreating(false);
    }
  };

  const handleTogglePublish = async (tpl: RawTemplateRow) => {
    setBusyId(tpl.id);
    setError("");
    setNotice("");
    const action = tpl.status === "PUBLISHED" ? "unpublish" : "publish";
    try {
      const res = await fetch("/api/admin/templates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tpl.id, action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed updating template status.");
        return;
      }
      setNotice(
        action === "publish"
          ? `Published "${tpl.name}" globally across matching routes.`
          : `Reverted "${tpl.name}" to DRAFT (default built-in layout remains active).`
      );
      await onRefresh();
    } catch {
      setError("Network error updating template status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (tpl: RawTemplateRow) => {
    if (!confirm(`Delete template "${tpl.name}"?`)) return;
    setBusyId(tpl.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/templates?id=${encodeURIComponent(tpl.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed deleting template.");
        return;
      }
      setNotice(`Deleted "${tpl.name}".`);
      await onRefresh();
    } catch {
      setError("Network error deleting template.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Shared Template Scope Warning */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-bold">
            Global Shared Template Scope — Non-Destructive by Default
          </p>
          <p className="text-amber-900/85 leading-relaxed">
            Templates stay in <strong>DRAFT</strong> preserving the existing Nexora codebase design until you click <strong>Publish</strong>. Publishing a dynamic template updates all matching items (unless an item has a per-record custom Studio layout).
          </p>
        </div>
      </div>

      {!canEditDynamic ? (
        <div className="p-3.5 rounded-xl bg-black text-white text-xs">
          Your role ({canEditGlobal ? "ADMIN" : "EDITOR"}) has read-only access to shared Dynamic Templates. You can still edit individual records and content!
        </div>
      ) : null}

      {error ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Create Dynamic Template */}
      {canEditDynamic ? (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-2xl bg-white border border-[#252525]/15 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#252525]/70 mb-1">
              Template Name
            </label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Case Study Editorial Template"
              className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm bg-white"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#252525]/70 mb-1">
              Template Target Slot
            </label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as BuilderTemplateKind)}
              className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm bg-white"
            >
              {DYNAMIC_TEMPLATE_KINDS.map((k) => (
                <option key={k.type} value={k.type}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="w-full px-4 py-2.5 rounded-xl bg-[#000000] text-[#D5F36A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#1A1A1A] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? "Creating..." : "Create Template"}</span>
            </button>
          </div>
        </form>
      ) : null}

      {/* Templates List */}
      <div className="grid grid-cols-1 gap-3">
        {dynamicTemplates.map((tpl) => {
          const meta = DYNAMIC_TEMPLATE_KINDS.find((k) => k.type === tpl.type);
          const isBusy = busyId === tpl.id;
          const isPublished = tpl.status === "PUBLISHED";
          return (
            <div
              key={tpl.id}
              className="p-5 rounded-2xl bg-white border border-[#252525]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold uppercase tracking-wider">
                    <Layers className="w-3 h-3" />
                    <span>{tpl.type}</span>
                  </span>
                  <h3 className="font-display text-base font-bold text-[#000000]">
                    {tpl.name}
                  </h3>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                      isPublished
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-neutral-100 border-neutral-300 text-neutral-700"
                    )}
                  >
                    {isPublished ? "Published Globally" : "Draft (Inactive)"}
                  </span>
                </div>
                <p className="text-xs text-[#252525]/70">
                  {meta?.description || "Dynamic visual template with data-bound fields."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!canEditDynamic}
                  onClick={() => onOpenTemplateBuilder(tpl)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] disabled:opacity-45 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Edit Template in Studio</span>
                </button>

                {canEditDynamic ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleTogglePublish(tpl)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer",
                      isPublished
                        ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    )}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isPublished ? "Unpublish" : "Publish Globally"}</span>
                  </button>
                ) : null}

                {meta?.sampleUrl ? (
                  <a
                    href={meta.sampleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#252525]/15 text-xs font-semibold hover:border-black"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Live Example</span>
                  </a>
                ) : null}

                {canEditDynamic && !tpl.isDefault ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(tpl)}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete template"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
