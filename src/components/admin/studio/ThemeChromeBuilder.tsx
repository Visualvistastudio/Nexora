"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  Send,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  LayoutTemplate,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { parseJson } from "@/lib/json";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { DEFAULT_SITE_SETTINGS } from "@/lib/default-data";
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  DEFAULT_PRIMARY_MENU_ITEMS,
} from "@/lib/studio/theme-defaults";
import { makeNodeId } from "@/lib/studio/tree";
import type {
  FooterColumnConfig,
  FooterConfig,
  HeaderConfig,
  NavMenuItem,
  ThemeCondition,
} from "@/lib/studio/theme-types";

export interface RawTemplateRow {
  id: string;
  name: string;
  slug: string;
  type: string;
  isDefault: boolean;
  priority: number;
  conditionsJson: string;
  draftConfigJson: string;
  publishedConfigJson: string;
  status: string;
  publishedAt?: string | null;
  updatedAt?: string;
}

export interface RawNavMenuRow {
  id: string;
  name: string;
  slug: string;
  location: string;
  itemsJson: string;
  updatedAt?: string;
}

function buildDraftFromTemplate(
  tpl: RawTemplateRow | null | undefined
): HeaderConfig | FooterConfig | null {
  if (!tpl) return null;
  if (tpl.type === "HEADER") {
    return {
      ...DEFAULT_HEADER_CONFIG,
      ...parseJson<Partial<HeaderConfig>>(tpl.draftConfigJson, {}),
    };
  }
  if (tpl.type === "FOOTER") {
    const parsed = parseJson<Partial<FooterConfig>>(tpl.draftConfigJson, {});
    return {
      ...DEFAULT_FOOTER_CONFIG,
      ...parsed,
      columns: Array.isArray(parsed.columns)
        ? parsed.columns
        : DEFAULT_FOOTER_CONFIG.columns,
      socialLinks: Array.isArray(parsed.socialLinks)
        ? parsed.socialLinks
        : DEFAULT_FOOTER_CONFIG.socialLinks,
      legalLinks: Array.isArray(parsed.legalLinks)
        ? parsed.legalLinks
        : DEFAULT_FOOTER_CONFIG.legalLinks,
    };
  }
  return null;
}

const SWATCHES = ["#000000", "#252525", "#FFFFFF", "#F7F5EF", "#D5F36A", "#E7A17B"];

export function ThemeChromeBuilder({
  templates,
  menus,
  initialTemplateId,
  onRefresh,
  onJumpToMenus,
}: {
  templates: RawTemplateRow[];
  menus: RawNavMenuRow[];
  initialTemplateId?: string;
  onRefresh: () => Promise<void>;
  onJumpToMenus?: () => void;
}) {
  const headerTemplates = useMemo(
    () => templates.filter((t) => t.type === "HEADER"),
    [templates]
  );
  const footerTemplates = useMemo(
    () => templates.filter((t) => t.type === "FOOTER"),
    [templates]
  );

  const initialTemplate =
    (initialTemplateId
      ? templates.find(
          (t) =>
            t.id === initialTemplateId &&
            (t.type === "HEADER" || t.type === "FOOTER")
        )
      : undefined) ||
    headerTemplates[0] ||
    footerTemplates[0] ||
    null;
  const [activeId, setActiveId] = useState<string>(initialTemplate?.id || "");

  const selectedTemplate = useMemo(
    () =>
      templates.find((t) => t.id === activeId) ||
      headerTemplates[0] ||
      footerTemplates[0] ||
      null,
    [templates, activeId, headerTemplates, footerTemplates]
  );

  const [editingDraft, setEditingDraft] = useState<
    HeaderConfig | FooterConfig | null
  >(() => buildDraftFromTemplate(initialTemplate));
  const [editingName, setEditingName] = useState(initialTemplate?.name || "");
  const [editingIsDefault, setEditingIsDefault] = useState(
    Boolean(initialTemplate?.isDefault)
  );
  const [editingPriority, setEditingPriority] = useState(
    initialTemplate?.priority ?? 10
  );
  const [editingConditions, setEditingConditions] = useState<ThemeCondition[]>(
    () =>
      initialTemplate
        ? parseJson<ThemeCondition[]>(initialTemplate.conditionsJson, [])
        : []
  );

  const [loadedTemplateId, setLoadedTemplateId] = useState<string>(
    initialTemplate?.id || ""
  );
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const applyTemplateSelection = (tpl: RawTemplateRow | null) => {
    if (!tpl) {
      setLoadedTemplateId("");
      setEditingDraft(null);
      return;
    }
    setActiveId(tpl.id);
    setLoadedTemplateId(tpl.id);
    setEditingName(tpl.name);
    setEditingIsDefault(tpl.isDefault);
    setEditingPriority(tpl.priority);
    setEditingConditions(parseJson<ThemeCondition[]>(tpl.conditionsJson, []));
    setEditingDraft(buildDraftFromTemplate(tpl));
  };

  const activeDraft =
    selectedTemplate && loadedTemplateId === selectedTemplate.id
      ? editingDraft
      : buildDraftFromTemplate(selectedTemplate);

  const menusBySlug = useMemo(() => {
    const out: Record<string, NavMenuItem[]> = {
      "primary-navigation": DEFAULT_PRIMARY_MENU_ITEMS,
    };
    for (const m of menus) {
      out[m.slug] = parseJson<NavMenuItem[]>(m.itemsJson, []);
    }
    return out;
  }, [menus]);

  const handleUploadAsset = async (
    file: File | undefined,
    cb: (url: string) => void
  ) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        setError(data?.error || "Logo upload failed.");
        return;
      }
      cb(String(data.url));
    } catch {
      setError("Network error while uploading logo.");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateTemplate = async (type: "HEADER" | "FOOTER") => {
    setError("");
    setNotice("");
    const name = window.prompt(
      `New ${type === "HEADER" ? "Header" : "Footer"} Template Name:`,
      type === "HEADER" ? "Landing Campaign Header" : "Compact Minimal Footer"
    );
    if (!name?.trim()) return;
    try {
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
          isDefault: false,
          status: "DRAFT",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create template.");
        return;
      }
      await onRefresh();
      if (data?.template) {
        applyTemplateSelection(data.template as RawTemplateRow);
      }
      setNotice(`Created new ${type.toLowerCase()} draft "${name.trim()}".`);
    } catch {
      setError("Network error creating template.");
    }
  };

  const handleSaveTemplate = async (action: "save-draft" | "publish") => {
    if (!selectedTemplate || !activeDraft || saving) return;
    setSaving(action === "publish" ? "publish" : "draft");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/templates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedTemplate.id,
          action,
          name: editingName.trim() || selectedTemplate.name,
          isDefault: editingIsDefault,
          priority: editingPriority,
          conditions: editingConditions,
          draftConfig: activeDraft,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not save template.");
        return;
      }
      await onRefresh();
      setNotice(
        action === "publish"
          ? `${selectedTemplate.name} published live across matching website routes.`
          : `${selectedTemplate.name} draft saved.`
      );
    } catch {
      setError("Network error saving template.");
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteTemplate = async (tpl: RawTemplateRow) => {
    if (tpl.isDefault) {
      setError("Cannot delete active default template. Set another template default first.");
      return;
    }
    if (!window.confirm(`Delete "${tpl.name}"?`)) return;
    const res = await fetch(
      `/api/admin/templates?id=${encodeURIComponent(tpl.id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Delete failed.");
      return;
    }
    await onRefresh();
    const fallback = templates.find((t) => t.id !== tpl.id) || null;
    applyTemplateSelection(fallback);
  };

  const inputCls =
    "w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 text-xs bg-white text-[#252525] focus:outline-none focus:border-[#000000]";
  const labelCls =
    "block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1";

  const isHeader = selectedTemplate?.type === "HEADER";
  const hdr =
    isHeader && activeDraft && !("columns" in activeDraft)
      ? (activeDraft as HeaderConfig)
      : null;
  const ftr =
    !isHeader && activeDraft && "columns" in activeDraft
      ? (activeDraft as FooterConfig)
      : null;

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">
            Global Shared Chrome Scope ({selectedTemplate?.type === "FOOTER" ? "Website Footer" : "Website Header"})
          </p>
          <p className="text-amber-900/80 mt-0.5">
            Changes published here update the active shared Header/Footer sitewide according to your Display Conditions (unless overridden per page in Studio Page Settings).
          </p>
        </div>
        {selectedTemplate ? (
          <span className="px-2.5 py-1 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold uppercase">
            {selectedTemplate.name}
          </span>
        ) : null}
      </div>
      {notice ? (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Top Template Selector Bar */}
      <div className="bg-white rounded-2xl border border-[#252525]/15 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#000000] mr-2">
            <LayoutTemplate className="w-4 h-4" /> Theme Builder Parts:
          </span>
          {[...headerTemplates, ...footerTemplates].map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setNotice("");
                setError("");
                applyTemplateSelection(tpl);
              }}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5",
                selectedTemplate?.id === tpl.id
                  ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                  : "bg-[#F7F5EF] text-[#252525] border-[#252525]/15 hover:border-[#000000]"
              )}
            >
              <span className="text-[9px] uppercase opacity-75">{tpl.type}</span>
              <span>{tpl.name}</span>
              {tpl.isDefault ? (
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[9px]">
                  Default
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCreateTemplate("HEADER")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#252525]/25 text-xs font-bold hover:border-[#000000] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Header
          </button>
          <button
            type="button"
            onClick={() => handleCreateTemplate("FOOTER")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#252525]/25 text-xs font-bold hover:border-[#000000] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Footer
          </button>
        </div>
      </div>

      {selectedTemplate && activeDraft ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-[#252525]/15 p-5 space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#252525]/10">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#252525]/60">
                  {selectedTemplate.type} TEMPLATE · {selectedTemplate.status}
                </span>
                <input
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="block w-full font-display font-bold text-base text-[#000000] bg-transparent border-b border-transparent focus:border-[#000000] outline-none mt-0.5"
                />
              </div>
              {!selectedTemplate.isDefault ? (
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(selectedTemplate)}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Delete template"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {/* HEADER BUILDER CONTROLS */}
            {isHeader && hdr ? (
              <div className="space-y-4">
                {/* Identity & Logo */}
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                    1. Logo &amp; Site Identity
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Identity Mode</label>
                      <select
                        value={hdr.logoMode}
                        onChange={(e) =>
                          setEditingDraft({
                            ...hdr,
                            logoMode: e.target.value as HeaderConfig["logoMode"],
                          })
                        }
                        className={inputCls}
                      >
                        <option value="svg-mark">Brand Mark + Name</option>
                        <option value="image">Image Logo</option>
                        <option value="text">Text Company Name Only</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Company Name</label>
                      <input
                        value={hdr.companyName}
                        onChange={(e) =>
                          setEditingDraft({ ...hdr, companyName: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {hdr.logoMode === "image" ? (
                    <div className="space-y-2 p-3 rounded-xl bg-[#F7F5EF] border border-[#252525]/10">
                      <div>
                        <label className={labelCls}>Primary Logo Image URL</label>
                        <div className="flex gap-1.5">
                          <input
                            value={hdr.logoImageUrl}
                            onChange={(e) =>
                              setEditingDraft({
                                ...hdr,
                                logoImageUrl: e.target.value,
                              })
                            }
                            placeholder="/uploads/logo.png"
                            className={inputCls}
                          />
                          <label className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0">
                            <Upload className="w-3 h-3" />
                            <span>{uploading ? "..." : "Upload"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleUploadAsset(e.target.files?.[0], (url) =>
                                  setEditingDraft({ ...hdr, logoImageUrl: url })
                                )
                              }
                            />
                          </label>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={labelCls}>Mobile Logo URL (opt.)</label>
                          <input
                            value={hdr.mobileLogoUrl}
                            onChange={(e) =>
                              setEditingDraft({
                                ...hdr,
                                mobileLogoUrl: e.target.value,
                              })
                            }
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Logo Width (px)</label>
                          <input
                            type="number"
                            min={40}
                            max={320}
                            value={hdr.logoWidthPx}
                            onChange={(e) =>
                              setEditingDraft({
                                ...hdr,
                                logoWidthPx: Number(e.target.value || 132),
                              })
                            }
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Layout & Navigation */}
                <div className="space-y-3 pt-3 border-t border-[#252525]/10">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                      2. Layout &amp; Menu
                    </p>
                    {onJumpToMenus ? (
                      <button
                        type="button"
                        onClick={onJumpToMenus}
                        className="text-[11px] font-bold text-[#000000] underline cursor-pointer"
                      >
                        Edit Menu Items &amp; Dropdowns →
                      </button>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Header Layout</label>
                      <select
                        value={hdr.layout}
                        onChange={(e) =>
                          setEditingDraft({
                            ...hdr,
                            layout: e.target.value as HeaderConfig["layout"],
                          })
                        }
                        className={inputCls}
                      >
                        <option value="logo-left-nav-right">
                          Logo Left · Nav Right
                        </option>
                        <option value="logo-left-nav-center-cta">
                          Logo Left · Nav Centered · CTA
                        </option>
                        <option value="logo-center-nav-below">
                          Logo Centered · Nav Below
                        </option>
                        <option value="minimal">Minimal (Drawer Only)</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Assigned Navigation Menu</label>
                      <select
                        value={hdr.menuSlug}
                        onChange={(e) =>
                          setEditingDraft({ ...hdr, menuSlug: e.target.value })
                        }
                        className={inputCls}
                      >
                        {menus.map((m) => (
                          <option key={m.id} value={m.slug}>
                            {m.name} ({m.slug})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={hdr.sticky}
                        onChange={(e) =>
                          setEditingDraft({ ...hdr, sticky: e.target.checked })
                        }
                      />
                      <span>Sticky Header</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={hdr.shrinkOnScroll}
                        onChange={(e) =>
                          setEditingDraft({
                            ...hdr,
                            shrinkOnScroll: e.target.checked,
                          })
                        }
                      />
                      <span>Shrink on Scroll</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={hdr.transparent}
                        onChange={(e) =>
                          setEditingDraft({
                            ...hdr,
                            transparent: e.target.checked,
                          })
                        }
                      />
                      <span>Transparent Top</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={hdr.hideOnScrollDown}
                        onChange={(e) =>
                          setEditingDraft({
                            ...hdr,
                            hideOnScrollDown: e.target.checked,
                          })
                        }
                      />
                      <span>Hide on Scroll Down</span>
                    </label>
                  </div>
                </div>

                {/* CTA & Styling */}
                <div className="space-y-3 pt-3 border-t border-[#252525]/10">
                  <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                    3. Action Button &amp; Colours
                  </p>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={hdr.ctaEnabled}
                      onChange={(e) =>
                        setEditingDraft({ ...hdr, ctaEnabled: e.target.checked })
                      }
                    />
                    <span>Show Header CTA Button</span>
                  </label>
                  {hdr.ctaEnabled ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={labelCls}>CTA Label</label>
                        <input
                          value={hdr.ctaLabel}
                          onChange={(e) =>
                            setEditingDraft({ ...hdr, ctaLabel: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>CTA URL</label>
                        <input
                          value={hdr.ctaHref}
                          onChange={(e) =>
                            setEditingDraft({ ...hdr, ctaHref: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className={labelCls}>Background</label>
                      <input
                        value={hdr.backgroundColor}
                        onChange={(e) =>
                          setEditingDraft({
                            ...hdr,
                            backgroundColor: e.target.value,
                          })
                        }
                        className={cn(inputCls, "font-mono")}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Text Color</label>
                      <input
                        value={hdr.textColor}
                        onChange={(e) =>
                          setEditingDraft({ ...hdr, textColor: e.target.value })
                        }
                        className={cn(inputCls, "font-mono")}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Accent Color</label>
                      <input
                        value={hdr.accentColor}
                        onChange={(e) =>
                          setEditingDraft({ ...hdr, accentColor: e.target.value })
                        }
                        className={cn(inputCls, "font-mono")}
                      />
                    </div>
                  </div>
                  <div className="flex gap-1.5 items-center">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setEditingDraft({
                            ...hdr,
                            backgroundColor: hex,
                            textColor:
                              hex === "#FFFFFF" || hex === "#F7F5EF" || hex === "#D5F36A"
                                ? "#000000"
                                : "#FFFFFF",
                          })
                        }
                        title={`Set header background to ${hex}`}
                        style={{ backgroundColor: hex }}
                        className="w-6 h-6 rounded-full border border-[#252525]/25 cursor-pointer"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {/* FOOTER BUILDER CONTROLS */}
            {!isHeader && ftr ? (
              <div className="space-y-4">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                    1. Footer Logo &amp; Brand Info
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Footer Logo Mode</label>
                      <select
                        value={ftr.logoMode}
                        onChange={(e) =>
                          setEditingDraft({
                            ...ftr,
                            logoMode: e.target.value as FooterConfig["logoMode"],
                          })
                        }
                        className={inputCls}
                      >
                        <option value="svg-mark">Brand Mark + Name</option>
                        <option value="image">Image Logo</option>
                        <option value="text">Text Only</option>
                        <option value="none">Hide Logo</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Company Name</label>
                      <input
                        value={ftr.companyName}
                        onChange={(e) =>
                          setEditingDraft({ ...ftr, companyName: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {ftr.logoMode === "image" ? (
                    <div className="flex gap-1.5">
                      <input
                        value={ftr.logoImageUrl}
                        onChange={(e) =>
                          setEditingDraft({ ...ftr, logoImageUrl: e.target.value })
                        }
                        placeholder="Footer logo image URL"
                        className={inputCls}
                      />
                      <label className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[10px] font-bold cursor-pointer shrink-0">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadAsset(e.target.files?.[0], (url) =>
                              setEditingDraft({ ...ftr, logoImageUrl: url })
                            )
                          }
                        />
                      </label>
                    </div>
                  ) : null}

                  <div>
                    <label className={labelCls}>Company Description</label>
                    <textarea
                      rows={3}
                      value={ftr.description}
                      onChange={(e) =>
                        setEditingDraft({ ...ftr, description: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Contact Email</label>
                      <input
                        value={ftr.contactEmail}
                        onChange={(e) =>
                          setEditingDraft({ ...ftr, contactEmail: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Phone Number</label>
                      <input
                        value={ftr.contactPhone}
                        onChange={(e) =>
                          setEditingDraft({ ...ftr, contactPhone: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                {/* Social Links */}
                <div className="space-y-2 pt-3 border-t border-[#252525]/10">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                      2. Social Icons
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({
                          ...ftr,
                          socialLinks: [
                            ...(ftr.socialLinks || []),
                            {
                              id: makeNodeId("soc"),
                              network: "linkedin",
                              url: "https://linkedin.com",
                            },
                          ],
                        })
                      }
                      className="text-[11px] font-bold text-[#000000] hover:underline cursor-pointer"
                    >
                      + Add Social Link
                    </button>
                  </div>
                  {(ftr.socialLinks || []).map((soc, idx) => (
                    <div key={soc.id} className="flex gap-1.5 items-center">
                      <input
                        value={soc.network}
                        onChange={(e) => {
                          const next = [...ftr.socialLinks];
                          next[idx] = { ...next[idx], network: e.target.value };
                          setEditingDraft({ ...ftr, socialLinks: next });
                        }}
                        placeholder="linkedin"
                        className="w-24 px-2 py-1 rounded border border-[#252525]/20 text-xs"
                      />
                      <input
                        value={soc.url}
                        onChange={(e) => {
                          const next = [...ftr.socialLinks];
                          next[idx] = { ...next[idx], url: e.target.value };
                          setEditingDraft({ ...ftr, socialLinks: next });
                        }}
                        placeholder="https://..."
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingDraft({
                            ...ftr,
                            socialLinks: ftr.socialLinks.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-red-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Footer Columns */}
                <div className="space-y-2.5 pt-3 border-t border-[#252525]/10">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                      3. Footer Columns ({(ftr.columns || []).length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({
                          ...ftr,
                          columns: [
                            ...ftr.columns,
                            {
                              id: makeNodeId("fcol"),
                              title: "New Column",
                              type: "links",
                              links: [
                                {
                                  id: makeNodeId("flk"),
                                  label: "Sample Link",
                                  href: "/services",
                                },
                              ],
                            },
                          ],
                        })
                      }
                      className="text-[11px] font-bold text-[#000000] hover:underline cursor-pointer"
                    >
                      + Add Column
                    </button>
                  </div>

                  {(ftr.columns || []).map((col, colIdx) => (
                    <div
                      key={col.id}
                      className="p-3 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <input
                          value={col.title}
                          onChange={(e) => {
                            const cols = [...ftr.columns];
                            cols[colIdx] = { ...col, title: e.target.value };
                            setEditingDraft({ ...ftr, columns: cols });
                          }}
                          className="font-bold text-xs px-2 py-1 rounded border border-[#252525]/20 bg-white flex-1"
                        />
                        <select
                          value={col.type}
                          onChange={(e) => {
                            const cols = [...ftr.columns];
                            cols[colIdx] = {
                              ...col,
                              type: e.target.value as FooterColumnConfig["type"],
                            };
                            setEditingDraft({ ...ftr, columns: cols });
                          }}
                          className="text-[11px] px-2 py-1 rounded border border-[#252525]/20 bg-white"
                        >
                          <option value="links">Custom Links</option>
                          <option value="menu">Assigned Menu</option>
                          <option value="cta">CTA Box</option>
                        </select>
                        <button
                          type="button"
                          disabled={colIdx === 0}
                          onClick={() => {
                            const cols = [...ftr.columns];
                            const [item] = cols.splice(colIdx, 1);
                            cols.splice(colIdx - 1, 0, item);
                            setEditingDraft({ ...ftr, columns: cols });
                          }}
                          className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={colIdx === ftr.columns.length - 1}
                          onClick={() => {
                            const cols = [...ftr.columns];
                            const [item] = cols.splice(colIdx, 1);
                            cols.splice(colIdx + 1, 0, item);
                            setEditingDraft({ ...ftr, columns: cols });
                          }}
                          className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDraft({
                              ...ftr,
                              columns: ftr.columns.filter((_, i) => i !== colIdx),
                            })
                          }
                          className="p-1 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {col.type === "links" ? (
                        <div className="space-y-1.5">
                          {col.links.map((lk, lIdx) => (
                            <div key={lk.id} className="flex gap-1 items-center">
                              <input
                                value={lk.label}
                                onChange={(e) => {
                                  const cols = [...ftr.columns];
                                  const nextLinks = [...col.links];
                                  nextLinks[lIdx] = { ...lk, label: e.target.value };
                                  cols[colIdx] = { ...col, links: nextLinks };
                                  setEditingDraft({ ...ftr, columns: cols });
                                }}
                                placeholder="Label"
                                className="px-2 py-1 rounded border border-[#252525]/15 bg-white text-[11px] flex-1"
                              />
                              <input
                                value={lk.href}
                                onChange={(e) => {
                                  const cols = [...ftr.columns];
                                  const nextLinks = [...col.links];
                                  nextLinks[lIdx] = { ...lk, href: e.target.value };
                                  cols[colIdx] = { ...col, links: nextLinks };
                                  setEditingDraft({ ...ftr, columns: cols });
                                }}
                                placeholder="/path"
                                className="px-2 py-1 rounded border border-[#252525]/15 bg-white text-[11px] font-mono flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const cols = [...ftr.columns];
                                  cols[colIdx] = {
                                    ...col,
                                    links: col.links.filter((_, i) => i !== lIdx),
                                  };
                                  setEditingDraft({ ...ftr, columns: cols });
                                }}
                                className="p-1 text-red-600 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              const cols = [...ftr.columns];
                              cols[colIdx] = {
                                ...col,
                                links: [
                                  ...col.links,
                                  {
                                    id: makeNodeId("flk"),
                                    label: "New Link",
                                    href: "/",
                                  },
                                ],
                              };
                              setEditingDraft({ ...ftr, columns: cols });
                            }}
                            className="text-[10px] font-bold text-[#000000] hover:underline cursor-pointer"
                          >
                            + Add Link to Column
                          </button>
                        </div>
                      ) : col.type === "menu" ? (
                        <select
                          value={col.menuSlug || ""}
                          onChange={(e) => {
                            const cols = [...ftr.columns];
                            cols[colIdx] = { ...col, menuSlug: e.target.value };
                            setEditingDraft({ ...ftr, columns: cols });
                          }}
                          className={inputCls}
                        >
                          <option value="">Choose menu...</option>
                          {menus.map((m) => (
                            <option key={m.id} value={m.slug}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="space-y-1.5">
                          <input
                            value={col.ctaHeading || ""}
                            onChange={(e) => {
                              const cols = [...ftr.columns];
                              cols[colIdx] = { ...col, ctaHeading: e.target.value };
                              setEditingDraft({ ...ftr, columns: cols });
                            }}
                            placeholder="CTA heading"
                            className={inputCls}
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              value={col.ctaButtonLabel || ""}
                              onChange={(e) => {
                                const cols = [...ftr.columns];
                                cols[colIdx] = {
                                  ...col,
                                  ctaButtonLabel: e.target.value,
                                };
                                setEditingDraft({ ...ftr, columns: cols });
                              }}
                              placeholder="Button label"
                              className={inputCls}
                            />
                            <input
                              value={col.ctaButtonHref || ""}
                              onChange={(e) => {
                                const cols = [...ftr.columns];
                                cols[colIdx] = {
                                  ...col,
                                  ctaButtonHref: e.target.value,
                                };
                                setEditingDraft({ ...ftr, columns: cols });
                              }}
                              placeholder="/start-a-project"
                              className={inputCls}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Copyright & Colors */}
                <div className="space-y-2.5 pt-3 border-t border-[#252525]/10">
                  <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                    4. Copyright &amp; Footer Styling
                  </p>
                  <div>
                    <label className={labelCls}>Copyright Notice</label>
                    <input
                      value={ftr.copyrightText}
                      onChange={(e) =>
                        setEditingDraft({ ...ftr, copyrightText: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className={labelCls}>Background</label>
                      <input
                        value={ftr.backgroundColor}
                        onChange={(e) =>
                          setEditingDraft({
                            ...ftr,
                            backgroundColor: e.target.value,
                          })
                        }
                        className={cn(inputCls, "font-mono")}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Text</label>
                      <input
                        value={ftr.textColor}
                        onChange={(e) =>
                          setEditingDraft({ ...ftr, textColor: e.target.value })
                        }
                        className={cn(inputCls, "font-mono")}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Accent</label>
                      <input
                        value={ftr.accentColor}
                        onChange={(e) =>
                          setEditingDraft({ ...ftr, accentColor: e.target.value })
                        }
                        className={cn(inputCls, "font-mono")}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Display Conditions & Save Actions */}
            <div className="space-y-3 pt-3 border-t border-[#252525]/15">
              <p className="text-xs font-bold text-[#000000] uppercase tracking-wider">
                Display Conditions &amp; Publishing
              </p>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editingIsDefault}
                  onChange={(e) => setEditingIsDefault(e.target.checked)}
                />
                <span>Use as Global Default {selectedTemplate.type}</span>
              </label>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  disabled={Boolean(saving)}
                  onClick={() => handleSaveTemplate("save-draft")}
                  className="flex-1 py-2.5 px-4 rounded-full border border-[#252525]/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:border-[#000000] cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving === "draft" ? "Saving..." : "Save Draft"}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(saving)}
                  onClick={() => handleSaveTemplate("publish")}
                  className="flex-1 py-2.5 px-4 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#1A1A1A] cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{saving === "publish" ? "Publishing..." : "Publish Live"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Preview Frame */}
          <div className="xl:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-[#252525]/15 overflow-hidden shadow-lg">
              <div className="px-4 py-2.5 bg-[#F7F5EF] border-b border-[#252525]/15 flex items-center justify-between text-xs">
                <span className="font-bold text-[#000000]">
                  Live {selectedTemplate.type} Preview
                </span>
                <span className="text-[#252525]/65">
                  Edits preview instantaneously before publishing
                </span>
              </div>

              <div className="bg-neutral-900/5 overflow-x-auto">
                {isHeader && hdr ? (
                  <div className="min-w-[1040px]">
                    <SiteHeader
                      agencyName={hdr.companyName || "Nexora"}
                      headerConfig={hdr}
                      menuItems={
                        menusBySlug[hdr.menuSlug] || DEFAULT_PRIMARY_MENU_ITEMS
                      }
                      isPreview={true}
                    />
                    <div className="p-12 text-center text-xs text-[#252525]/55 bg-white">
                      Page Hero &amp; Body Content renders seamlessly below Header
                    </div>
                  </div>
                ) : ftr ? (
                  <div className="min-w-[1040px]">
                    <div className="p-12 text-center text-xs text-[#252525]/55 bg-white">
                      Page Sections render seamlessly above Footer
                    </div>
                    <SiteFooter
                      settings={{
                        ...DEFAULT_SITE_SETTINGS,
                        agencyName: ftr.companyName || "Nexora",
                      }}
                      footerConfig={ftr}
                      menusBySlug={menusBySlug}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
