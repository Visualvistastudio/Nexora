"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Monitor,
  Tablet,
  Smartphone,
  Undo2,
  Redo2,
  Layers,
  Settings,
  Plus,
  ExternalLink,
  Save,
  LayoutGrid,
  Search,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  WIDGET_CATALOG,
  createDefaultWidget,
  createSectionWithLayout,
  createStarterTemplateSection,
  createStarterSectionsForSystemPage,
  makeId,
  parseBuilderSections,
  type BuilderSection,
  type BuilderSectionLayout,
  type BuilderWidget,
  type BuilderWidgetType,
} from "@/lib/page-builder";
import { ElementorPageRenderer } from "@/components/pages/ElementorPageRenderer";

export interface CmsPageRow {
  id: string;
  title: string;
  slug: string;
  routePath: string;
  pageType: string;
  renderMode: string;
  elementsJson: string;
  showInNav: boolean;
  status: string;
  seoTitle: string;
  seoDescription: string;
  createdAt?: string;
  updatedAt?: string;
}

const COLOR_SWATCHES = [
  "#000000",
  "#252525",
  "#FFFFFF",
  "#F7F5EF",
  "#D5F36A",
  "#E7A17B",
];

function cloneSections(sections: BuilderSection[]): BuilderSection[] {
  return JSON.parse(JSON.stringify(sections)) as BuilderSection[];
}

export function ElementorBuilder({
  page,
  onSaved,
  onClose,
}: {
  page: CmsPageRow;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const initialSections = useMemo(() => {
    const parsed = parseBuilderSections(page.elementsJson);
    if (parsed.length === 0 && page.pageType === "SYSTEM") {
      return createStarterSectionsForSystemPage(page.slug);
    }
    return parsed;
  }, [page.elementsJson, page.pageType, page.slug]);

  const [sections, setSections] = useState<BuilderSection[]>(initialSections);
  const [history, setHistory] = useState<BuilderSection[][]>([initialSections]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [renderMode, setRenderMode] = useState(page.renderMode || "BUILDER_FULL");
  const [status, setStatus] = useState(page.status || "DRAFT");
  const [showInNav, setShowInNav] = useState(Boolean(page.showInNav));
  const [seoTitle, setSeoTitle] = useState(page.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(page.seoDescription || "");

  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [leftTab, setLeftTab] = useState<"widgets" | "inspector" | "page">("widgets");
  const [inspectorSubTab, setInspectorSubTab] = useState<
    "content" | "style" | "advanced"
  >("content");
  const [showNavigator, setShowNavigator] = useState(false);
  const [widgetQuery, setWidgetQuery] = useState("");

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    initialSections[0]?.id || null
  );
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(
    initialSections[0]?.columns[0]?.id || null
  );
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");
  const [saveError, setSaveError] = useState("");

  const commitSections = (next: BuilderSection[]) => {
    const trimmedHistory = history.slice(0, historyIdx + 1).slice(-24);
    const cloned = cloneSections(next);
    setSections(cloned);
    setHistory([...trimmedHistory, cloned]);
    setHistoryIdx(trimmedHistory.length);
  };

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setSections(cloneSections(history[nextIdx]));
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setSections(cloneSections(history[nextIdx]));
  };

  const selectedSection =
    sections.find((s) => s.id === selectedSectionId) || null;
  const selectedColumn =
    selectedSection?.columns.find((c) => c.id === selectedColumnId) ||
    selectedSection?.columns[0] ||
    null;
  const selectedWidget = selectedSection
    ? selectedSection.columns
        .flatMap((c) => c.widgets)
        .find((w) => w.id === selectedWidgetId) || null
    : null;

  const updateSelectedWidget = (
    updater: (prev: BuilderWidget) => BuilderWidget
  ) => {
    if (!selectedWidgetId) return;
    const next = sections.map((sec) => ({
      ...sec,
      columns: sec.columns.map((col) => ({
        ...col,
        widgets: col.widgets.map((w) =>
          w.id === selectedWidgetId ? updater(w) : w
        ),
      })),
    }));
    commitSections(next);
  };

  const updateSelectedSection = (
    updater: (prev: BuilderSection) => BuilderSection
  ) => {
    if (!selectedSectionId) return;
    const next = sections.map((sec) =>
      sec.id === selectedSectionId ? updater(sec) : sec
    );
    commitSections(next);
  };

  const addWidgetToTarget = (
    type: BuilderWidgetType,
    targetSecId?: string,
    targetColId?: string
  ) => {
    const widget = createDefaultWidget(type);
    const next = cloneSections(sections);
    let sec =
      next.find((s) => s.id === (targetSecId || selectedSectionId)) || next[0];
    if (!sec) {
      sec = createSectionWithLayout("1-col", "New Section");
      next.push(sec);
    }
    const col =
      sec.columns.find((c) => c.id === (targetColId || selectedColumnId)) ||
      sec.columns[0];
    col.widgets.push(widget);
    commitSections(next);
    setSelectedSectionId(sec.id);
    setSelectedColumnId(col.id);
    setSelectedWidgetId(widget.id);
    setLeftTab("inspector");
    setInspectorSubTab("content");
  };

  const addSection = (layout: BuilderSectionLayout) => {
    const newSec = createSectionWithLayout(
      layout,
      `Section ${sections.length + 1}`
    );
    const next = [...sections, newSec];
    commitSections(next);
    setSelectedSectionId(newSec.id);
    setSelectedColumnId(newSec.columns[0]?.id || null);
    setSelectedWidgetId(null);
    setLeftTab("inspector");
    setInspectorSubTab("style");
  };

  const addPresetSection = (
    preset: "hero" | "split-feature" | "three-cards" | "cta-band"
  ) => {
    const newSec = createStarterTemplateSection(preset);
    const next = [...sections, newSec];
    commitSections(next);
    setSelectedSectionId(newSec.id);
    setSelectedColumnId(newSec.columns[0]?.id || null);
    setSelectedWidgetId(null);
  };

  const changeSectionLayout = (layout: BuilderSectionLayout) => {
    if (!selectedSection) return;
    const desiredCount =
      layout === "3-col"
        ? 3
        : layout === "2-col" || layout === "1-2-col" || layout === "2-1-col"
        ? 2
        : 1;
    updateSelectedSection((sec) => {
      const cols = cloneSections([sec])[0].columns;
      while (cols.length < desiredCount) {
        cols.push({ id: makeId("col"), widgets: [] });
      }
      if (cols.length > desiredCount) {
        const overflow = cols
          .slice(desiredCount)
          .flatMap((c) => c.widgets);
        cols.length = desiredCount;
        cols[cols.length - 1].widgets.push(...overflow);
      }
      return { ...sec, layout, columns: cols };
    });
  };

  const handleUploadWidgetImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data?.url) {
        updateSelectedWidget((w) => ({
          ...w,
          content: { ...w.content, url: data.url },
        }));
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (
    nextStatus?: "DRAFT" | "PUBLISHED",
    overrideMode?: string
  ) => {
    setSaving(true);
    setSaveNotice("");
    setSaveError("");
    const targetStatus = nextStatus || status;
    // Automatically publish Elementor edits live when clicking Publish on a DEFAULT built-in page.
    const nextRenderMode =
      overrideMode ||
      (page.pageType === "SYSTEM" &&
      targetStatus === "PUBLISHED" &&
      renderMode === "DEFAULT"
        ? "BUILDER_FULL"
        : renderMode);

    try {
      const res = await fetch("/api/admin/pages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: page.id,
          title,
          ...(page.pageType !== "SYSTEM"
            ? { slug, showInNav }
            : { renderMode: nextRenderMode }),
          elements: sections,
          status: targetStatus,
          seoTitle,
          seoDescription,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || "Could not save page changes.");
        return;
      }
      setStatus(targetStatus);
      setRenderMode(nextRenderMode);
      if (data?.page?.slug) setSlug(data.page.slug);
      setSaveNotice(
        targetStatus === "PUBLISHED"
          ? nextRenderMode === "DEFAULT" && page.pageType === "SYSTEM"
            ? "Restored original built-in page layout."
            : "Page published & live on website."
          : "Draft saved cleanly."
      );
      await onSaved();
    } catch {
      setSaveError("Network error while saving Elementor page.");
    } finally {
      setSaving(false);
    }
  };

  const interactiveHandlers = {
    selectedSectionId,
    selectedColumnId,
    selectedWidgetId,
    onSelectSection: (sectionId: string) => {
      setSelectedSectionId(sectionId);
      setSelectedWidgetId(null);
      setLeftTab("inspector");
      setInspectorSubTab("content");
    },
    onSelectColumn: (sectionId: string, columnId: string) => {
      setSelectedSectionId(sectionId);
      setSelectedColumnId(columnId);
      setSelectedWidgetId(null);
      setLeftTab("inspector");
    },
    onSelectWidget: (
      sectionId: string,
      columnId: string,
      widgetId: string
    ) => {
      setSelectedSectionId(sectionId);
      setSelectedColumnId(columnId);
      setSelectedWidgetId(widgetId);
      setLeftTab("inspector");
    },
    onMoveSection: (sectionId: string, direction: "up" | "down") => {
      const idx = sections.findIndex((s) => s.id === sectionId);
      if (idx < 0) return;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sections.length) return;
      const next = cloneSections(sections);
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      commitSections(next);
    },
    onDuplicateSection: (sectionId: string) => {
      const idx = sections.findIndex((s) => s.id === sectionId);
      if (idx < 0) return;
      const copy = cloneSections([sections[idx]])[0];
      copy.id = makeId("sec");
      copy.label = `${copy.label} (Copy)`;
      copy.columns = copy.columns.map((c) => ({
        id: makeId("col"),
        widgets: c.widgets.map((w) => ({ ...w, id: makeId("w") })),
      }));
      const next = cloneSections(sections);
      next.splice(idx + 1, 0, copy);
      commitSections(next);
      setSelectedSectionId(copy.id);
      setSelectedWidgetId(null);
    },
    onDeleteSection: (sectionId: string) => {
      const next = sections.filter((s) => s.id !== sectionId);
      commitSections(next);
      if (selectedSectionId === sectionId) {
        setSelectedSectionId(next[0]?.id || null);
        setSelectedWidgetId(null);
      }
    },
    onMoveWidget: (
      sectionId: string,
      columnId: string,
      widgetId: string,
      direction: "up" | "down"
    ) => {
      const next = cloneSections(sections);
      const col = next
        .find((s) => s.id === sectionId)
        ?.columns.find((c) => c.id === columnId);
      if (!col) return;
      const idx = col.widgets.findIndex((w) => w.id === widgetId);
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= col.widgets.length) return;
      const [item] = col.widgets.splice(idx, 1);
      col.widgets.splice(targetIdx, 0, item);
      commitSections(next);
    },
    onDuplicateWidget: (
      sectionId: string,
      columnId: string,
      widgetId: string
    ) => {
      const next = cloneSections(sections);
      const col = next
        .find((s) => s.id === sectionId)
        ?.columns.find((c) => c.id === columnId);
      if (!col) return;
      const idx = col.widgets.findIndex((w) => w.id === widgetId);
      if (idx < 0) return;
      const clone = {
        ...(JSON.parse(JSON.stringify(col.widgets[idx])) as BuilderWidget),
        id: makeId("w"),
      };
      col.widgets.splice(idx + 1, 0, clone);
      commitSections(next);
      setSelectedWidgetId(clone.id);
    },
    onDeleteWidget: (sectionId: string, columnId: string, widgetId: string) => {
      const next = cloneSections(sections);
      const col = next
        .find((s) => s.id === sectionId)
        ?.columns.find((c) => c.id === columnId);
      if (!col) return;
      col.widgets = col.widgets.filter((w) => w.id !== widgetId);
      commitSections(next);
      if (selectedWidgetId === widgetId) setSelectedWidgetId(null);
    },
    onDropWidget: (
      targetSectionId: string,
      targetColumnId: string,
      payload: {
        newType?: BuilderWidgetType;
        fromWidgetId?: string;
        fromSectionId?: string;
        fromColumnId?: string;
      },
      targetWidgetId?: string
    ) => {
      if (payload.newType) {
        addWidgetToTarget(payload.newType, targetSectionId, targetColumnId);
        return;
      }
      if (!payload.fromWidgetId || payload.fromWidgetId === targetWidgetId) {
        return;
      }
      const next = cloneSections(sections);
      const srcCol = next
        .find((s) => s.id === payload.fromSectionId)
        ?.columns.find((c) => c.id === payload.fromColumnId);
      const dstCol = next
        .find((s) => s.id === targetSectionId)
        ?.columns.find((c) => c.id === targetColumnId);
      if (!srcCol || !dstCol) return;
      const srcIdx = srcCol.widgets.findIndex((w) => w.id === payload.fromWidgetId);
      if (srcIdx < 0) return;
      const [moved] = srcCol.widgets.splice(srcIdx, 1);
      if (targetWidgetId) {
        const dstIdx = dstCol.widgets.findIndex((w) => w.id === targetWidgetId);
        if (dstIdx >= 0) {
          dstCol.widgets.splice(dstIdx, 0, moved);
        } else {
          dstCol.widgets.push(moved);
        }
      } else {
        dstCol.widgets.push(moved);
      }
      commitSections(next);
      setSelectedSectionId(targetSectionId);
      setSelectedColumnId(targetColumnId);
      setSelectedWidgetId(moved.id);
    },
    onRequestAddWidget: (sectionId: string, columnId: string) => {
      setSelectedSectionId(sectionId);
      setSelectedColumnId(columnId);
      setSelectedWidgetId(null);
      setLeftTab("widgets");
    },
  };

  const filteredWidgets = WIDGET_CATALOG.filter(
    (w) =>
      !widgetQuery.trim() ||
      w.label.toLowerCase().includes(widgetQuery.toLowerCase()) ||
      w.description.toLowerCase().includes(widgetQuery.toLowerCase())
  );

  const liveHref =
    page.pageType === "SYSTEM" ? page.routePath : `/${slug || page.slug}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#141414] text-[#252525] flex flex-col">
      {/* Elementor Top Toolbar */}
      <header className="h-14 bg-[#000000] text-white border-b border-white/15 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold hover:border-[#D5F36A] hover:text-[#D5F36A] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pages</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm truncate">
                {title || "Untitled Page"}
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10 text-[#D5F36A] shrink-0">
                {status}
              </span>
            </div>
            <p className="text-[11px] text-white/55 truncate">
              Elementor Builder · {liveHref}
            </p>
          </div>
        </div>

        {/* Viewport & History Controls */}
        <div className="hidden md:flex items-center gap-1 bg-white/[0.06] rounded-lg p-1 border border-white/10">
          {[
            { id: "desktop" as const, icon: Monitor, label: "Desktop" },
            { id: "tablet" as const, icon: Tablet, label: "Tablet (768px)" },
            { id: "mobile" as const, icon: Smartphone, label: "Mobile (375px)" },
          ].map((vp) => {
            const Icon = vp.icon;
            return (
              <button
                key={vp.id}
                type="button"
                title={vp.label}
                onClick={() => setViewport(vp.id)}
                className={cn(
                  "p-1.5 rounded cursor-pointer",
                  viewport === vp.id
                    ? "bg-[#D5F36A] text-[#000000]"
                    : "text-white/70 hover:text-white"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
          <div className="w-px h-4 bg-white/15 mx-1" />
          <button
            type="button"
            title="Undo"
            disabled={historyIdx <= 0}
            onClick={handleUndo}
            className="p-1.5 rounded text-white/70 hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Redo"
            disabled={historyIdx >= history.length - 1}
            onClick={handleRedo}
            className="p-1.5 rounded text-white/70 hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Toggle Navigator"
            onClick={() => setShowNavigator((v) => !v)}
            className={cn(
              "p-1.5 rounded cursor-pointer",
              showNavigator
                ? "bg-white text-[#000000]"
                : "text-white/70 hover:text-white"
            )}
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Save & Publish Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {page.pageType === "SYSTEM" ? (
            <select
              aria-label="Page Render Mode"
              value={renderMode}
              onChange={(e) => setRenderMode(e.target.value)}
              className="hidden lg:block px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-[11px] font-bold text-white"
            >
              <option value="DEFAULT" className="bg-[#1C1C1E]">
                Mode: Built-In Default
              </option>
              <option value="BUILDER_FULL" className="bg-[#1C1C1E]">
                Mode: Elementor Live
              </option>
              <option value="BUILDER_APPEND" className="bg-[#1C1C1E]">
                Mode: Append Below Default
              </option>
            </select>
          ) : null}
          {page.pageType === "SYSTEM" && renderMode !== "DEFAULT" ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("PUBLISHED", "DEFAULT")}
              className="hidden xl:inline-flex items-center px-3 py-1.5 rounded-lg border border-amber-400/50 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
            >
              Restore Built-In
            </button>
          ) : null}
          <a
            href={liveHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold text-white/85 hover:text-[#D5F36A]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview</span>
          </a>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 text-xs font-bold text-white hover:bg-white/25 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save"}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("PUBLISHED")}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#D5F36A] text-[#000000] text-xs font-bold hover:bg-white cursor-pointer disabled:opacity-60"
          >
            <span>Publish</span>
          </button>
        </div>
      </header>

      {(saveNotice || saveError) ? (
        <div
          className={cn(
            "px-5 py-2 text-xs font-semibold flex items-center justify-between gap-2 shrink-0",
            saveError
              ? "bg-red-900/90 text-red-100"
              : "bg-emerald-900/90 text-emerald-100"
          )}
        >
          <span className="flex items-center gap-2">
            {saveError ? (
              <AlertCircle className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{saveError || saveNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setSaveNotice("");
              setSaveError("");
            }}
            className="cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {/* Main 3-Pane Elementor Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Elementor Sidebar */}
        <aside className="w-80 lg:w-96 bg-[#1C1C1E] text-white border-r border-white/10 flex flex-col shrink-0">
          {/* Primary Sidebar Tabs */}
          <div className="grid grid-cols-3 border-b border-white/10 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLeftTab("widgets")}
              className={cn(
                "py-3 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer",
                leftTab === "widgets"
                  ? "border-[#D5F36A] text-[#D5F36A]"
                  : "border-transparent text-white/60 hover:text-white"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Widgets</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("inspector")}
              className={cn(
                "py-3 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer",
                leftTab === "inspector"
                  ? "border-[#D5F36A] text-[#D5F36A]"
                  : "border-transparent text-white/60 hover:text-white"
              )}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Edit Element</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("page")}
              className={cn(
                "py-3 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer",
                leftTab === "page"
                  ? "border-[#D5F36A] text-[#D5F36A]"
                  : "border-transparent text-white/60 hover:text-white"
              )}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Page</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {leftTab === "widgets" ? (
              <>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={widgetQuery}
                    onChange={(e) => setWidgetQuery(e.target.value)}
                    placeholder="Search Elementor widgets..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-white focus:border-[#D5F36A] focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/45 mb-2.5">
                    Click or Drag Widget to Column
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredWidgets.map((w) => (
                      <button
                        key={w.type}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/nexora-elementor",
                            JSON.stringify({ newType: w.type })
                          );
                        }}
                        onClick={() => addWidgetToTarget(w.type)}
                        className="p-3 rounded-xl border border-white/10 bg-white/[0.04] hover:border-[#D5F36A] hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-bold text-white">{w.label}</p>
                        <p className="text-[10px] text-white/50 mt-0.5 line-clamp-1">
                          {w.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#E7A17B]">
                    Pre-Built Section Blocks
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "hero" as const, label: "+ Hero Block" },
                      { id: "split-feature" as const, label: "+ 2-Col Feature" },
                      { id: "three-cards" as const, label: "+ Cards Grid" },
                      { id: "cta-band" as const, label: "+ CTA Banner" },
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => addPresetSection(preset.id)}
                        className="px-3 py-2 rounded-lg border border-white/15 bg-black/40 hover:border-[#E7A17B] text-[11px] font-semibold text-white/85 text-left cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {leftTab === "inspector" ? (
              selectedWidget ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#D5F36A]">
                      Widget: {selectedWidget.type}
                    </span>
                    <div className="flex gap-1">
                      {(["content", "style", "advanced"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setInspectorSubTab(st)}
                          className={cn(
                            "px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer",
                            inspectorSubTab === st
                              ? "bg-[#D5F36A] text-[#000000]"
                              : "bg-white/10 text-white/70"
                          )}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {inspectorSubTab === "content" ? (
                    <WidgetContentFields
                      widget={selectedWidget}
                      uploading={uploading}
                      onUploadImage={handleUploadWidgetImage}
                      onChange={(contentPatch) =>
                        updateSelectedWidget((w) => ({
                          ...w,
                          content: { ...w.content, ...contentPatch },
                        }))
                      }
                    />
                  ) : null}

                  {inspectorSubTab === "style" ? (
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-white/70 font-semibold mb-1">
                          Alignment
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(["left", "center", "right"] as const).map((al) => (
                            <button
                              key={al}
                              type="button"
                              onClick={() =>
                                updateSelectedWidget((w) => ({
                                  ...w,
                                  style: { ...w.style, textAlign: al },
                                }))
                              }
                              className={cn(
                                "py-1.5 rounded border text-xs uppercase font-bold cursor-pointer",
                                (selectedWidget.style.textAlign || "left") === al
                                  ? "border-[#D5F36A] bg-[#D5F36A]/15 text-[#D5F36A]"
                                  : "border-white/15 text-white/70"
                              )}
                            >
                              {al}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-white/70 font-semibold mb-1">
                          Font Family
                        </label>
                        <select
                          value={selectedWidget.style.fontFamily || "sans"}
                          onChange={(e) =>
                            updateSelectedWidget((w) => ({
                              ...w,
                              style: {
                                ...w.style,
                                fontFamily: e.target.value as "display" | "sans" | "accent",
                              },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15 text-xs"
                        >
                          <option value="sans">Instrument Sans</option>
                          <option value="display">Archivo Display</option>
                          <option value="accent">Caveat Script Accent</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-white/70 font-semibold mb-1">
                          Text Size
                        </label>
                        <select
                          value={selectedWidget.style.fontSize || "base"}
                          onChange={(e) =>
                            updateSelectedWidget((w) => ({
                              ...w,
                              style: {
                                ...w.style,
                                fontSize: e.target.value as "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl",
                              },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15 text-xs"
                        >
                          {["sm", "base", "lg", "xl", "2xl", "3xl", "4xl"].map(
                            (sz) => (
                              <option key={sz} value={sz}>
                                {sz.toUpperCase()}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-white/70 font-semibold mb-1">
                          Text Color Override
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                updateSelectedWidget((w) => ({
                                  ...w,
                                  style: { ...w.style, textColor: hex },
                                }))
                              }
                              style={{ backgroundColor: hex }}
                              className="w-6 h-6 rounded border border-white/30 cursor-pointer"
                            />
                          ))}
                          <input
                            type="color"
                            value={selectedWidget.style.textColor || "#000000"}
                            onChange={(e) =>
                              updateSelectedWidget((w) => ({
                                ...w,
                                style: { ...w.style, textColor: e.target.value },
                              }))
                            }
                            className="w-7 h-7 rounded bg-transparent cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedWidget((w) => ({
                                ...w,
                                style: { ...w.style, textColor: "" },
                              }))
                            }
                            className="text-[10px] underline text-white/60 ml-1 cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-white/70 font-semibold mb-1">
                          Background Color Override
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                updateSelectedWidget((w) => ({
                                  ...w,
                                  style: { ...w.style, backgroundColor: hex },
                                }))
                              }
                              style={{ backgroundColor: hex }}
                              className="w-6 h-6 rounded border border-white/30 cursor-pointer"
                            />
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedWidget((w) => ({
                                ...w,
                                style: { ...w.style, backgroundColor: "" },
                              }))
                            }
                            className="text-[10px] underline text-white/60 ml-1 cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {inspectorSubTab === "advanced" ? (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-white/70 font-semibold mb-1">
                            Margin Top (px)
                          </label>
                          <input
                            type="number"
                            value={selectedWidget.style.marginTop || 0}
                            onChange={(e) =>
                              updateSelectedWidget((w) => ({
                                ...w,
                                style: {
                                  ...w.style,
                                  marginTop: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/15"
                          />
                        </div>
                        <div>
                          <label className="block text-white/70 font-semibold mb-1">
                            Margin Bottom (px)
                          </label>
                          <input
                            type="number"
                            value={selectedWidget.style.marginBottom || 0}
                            onChange={(e) =>
                              updateSelectedWidget((w) => ({
                                ...w,
                                style: {
                                  ...w.style,
                                  marginBottom: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/15"
                          />
                        </div>
                      </div>

                      <div className="pt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            selectedSection &&
                            selectedColumn &&
                            interactiveHandlers.onDeleteWidget(
                              selectedSection.id,
                              selectedColumn.id,
                              selectedWidget.id
                            )
                          }
                          className="w-full py-2 rounded-lg border border-red-400/50 text-red-300 font-bold hover:bg-red-500/20 cursor-pointer"
                        >
                          Delete Widget
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : selectedSection ? (
                <div className="space-y-4 text-xs">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D5F36A]">
                    Edit Section: {selectedSection.label}
                  </p>

                  <div>
                    <label className="block text-white/70 font-semibold mb-1">
                      Section Name
                    </label>
                    <input
                      value={selectedSection.label}
                      onChange={(e) =>
                        updateSelectedSection((sec) => ({
                          ...sec,
                          label: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
                    />
                  </div>

                  <div>
                    <label className="block text-white/70 font-semibold mb-1">
                      Column Layout Structure
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          "1-col",
                          "2-col",
                          "3-col",
                          "1-2-col",
                          "2-1-col",
                        ] as const
                      ).map((ly) => (
                        <button
                          key={ly}
                          type="button"
                          onClick={() => changeSectionLayout(ly)}
                          className={cn(
                            "py-1.5 rounded border text-[11px] font-bold cursor-pointer",
                            selectedSection.layout === ly
                              ? "border-[#D5F36A] bg-[#D5F36A]/15 text-[#D5F36A]"
                              : "border-white/15 text-white/70"
                          )}
                        >
                          {ly}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-white/70 font-semibold mb-1">
                      Background Theme
                    </label>
                    <select
                      value={selectedSection.settings.background}
                      onChange={(e) =>
                        updateSelectedSection((sec) => ({
                          ...sec,
                          settings: {
                            ...sec.settings,
                            background: e.target.value as
                              | "black"
                              | "ivory"
                              | "white"
                              | "lime"
                              | "custom",
                          },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
                    >
                      <option value="black">Pure Black (#000000)</option>
                      <option value="ivory">Warm Ivory (#F7F5EF)</option>
                      <option value="white">Crisp White (#FFFFFF)</option>
                      <option value="lime">Lime Accent (#D5F36A)</option>
                      <option value="custom">Custom Hex Color</option>
                    </select>
                  </div>

                  {selectedSection.settings.background === "custom" ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-white/70 mb-1">Bg Hex</label>
                        <input
                          type="color"
                          value={selectedSection.settings.customBgColor || "#000000"}
                          onChange={(e) =>
                            updateSelectedSection((sec) => ({
                              ...sec,
                              settings: {
                                ...sec.settings,
                                customBgColor: e.target.value,
                              },
                            }))
                          }
                          className="w-full h-9 rounded cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-white/70 mb-1">Text Hex</label>
                        <input
                          type="color"
                          value={selectedSection.settings.customTextColor || "#FFFFFF"}
                          onChange={(e) =>
                            updateSelectedSection((sec) => ({
                              ...sec,
                              settings: {
                                ...sec.settings,
                                customTextColor: e.target.value,
                              },
                            }))
                          }
                          className="w-full h-9 rounded cursor-pointer"
                        />
                      </div>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-white/70 font-semibold mb-1">
                        Vertical Padding
                      </label>
                      <select
                        value={selectedSection.settings.paddingY}
                        onChange={(e) =>
                          updateSelectedSection((sec) => ({
                            ...sec,
                            settings: {
                              ...sec.settings,
                              paddingY: e.target.value as
                                | "compact"
                                | "normal"
                                | "spacious",
                            },
                          }))
                        }
                        className="w-full px-2.5 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
                      >
                        <option value="compact">Compact</option>
                        <option value="normal">Normal</option>
                        <option value="spacious">Spacious</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-white/70 font-semibold mb-1">
                        Container Width
                      </label>
                      <select
                        value={selectedSection.settings.maxWidth}
                        onChange={(e) =>
                          updateSelectedSection((sec) => ({
                            ...sec,
                            settings: {
                              ...sec.settings,
                              maxWidth: e.target.value as
                                | "boxed"
                                | "narrow"
                                | "full",
                            },
                          }))
                        }
                        className="w-full px-2.5 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
                      >
                        <option value="boxed">Boxed (7xl)</option>
                        <option value="narrow">Narrow (4xl)</option>
                        <option value="full">Full Width</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-white/60">
                  Click any section or widget on the canvas to edit its Content,
                  Style, and Advanced spacing.
                </p>
              )
            ) : null}

            {leftTab === "page" ? (
              <div className="space-y-4 text-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D5F36A]">
                  Page Settings ({page.pageType})
                </p>

                <div>
                  <label className="block text-white/70 font-semibold mb-1">
                    Page Title *
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
                  />
                </div>

                {page.pageType !== "SYSTEM" ? (
                  <>
                    <div>
                      <label className="block text-white/70 font-semibold mb-1">
                        URL Slug
                      </label>
                      <input
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15 font-mono"
                      />
                    </div>
                    <label className="flex items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        checked={showInNav}
                        onChange={(e) => setShowInNav(e.target.checked)}
                      />
                      <span>Show Link in Header Navigation</span>
                    </label>
                  </>
                ) : (
                  <div>
                    <label className="block text-white/70 font-semibold mb-1">
                      Elementor Mode for Built-In Page
                    </label>
                    <select
                      value={renderMode}
                      onChange={(e) => setRenderMode(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
                    >
                      <option value="DEFAULT">
                        Default Built-In Design (No Elementor Override)
                      </option>
                      <option value="BUILDER_APPEND">
                        Append Elementor Sections Below Built-In Page
                      </option>
                      <option value="BUILDER_FULL">
                        Full Elementor Canvas (Replace Built-In Body)
                      </option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-white/70 font-semibold mb-1">
                    Publication Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white/70 font-semibold mb-1">
                    SEO Title
                  </label>
                  <input
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
                  />
                </div>

                <div>
                  <label className="block text-white/70 font-semibold mb-1">
                    SEO Meta Description
                  </label>
                  <textarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </aside>

        {/* Center Responsive Live Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#262629] p-4 sm:p-6">
          <div
            className={cn(
              "mx-auto bg-white rounded-2xl overflow-hidden shadow-2xl border border-white/10 transition-all duration-200",
              viewport === "mobile"
                ? "max-w-[375px]"
                : viewport === "tablet"
                ? "max-w-[768px]"
                : "w-full max-w-[1360px]"
            )}
          >
            {sections.length === 0 ? (
              <div className="p-16 text-center space-y-4">
                <p className="font-display text-2xl font-bold text-[#000000]">
                  Start Designing with Elementor
                </p>
                <p className="text-sm text-[#252525]/70 max-w-md mx-auto">
                  Add a section layout below or pick a pre-built section block
                  from the left panel to build your page visually.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => addPresetSection("hero")}
                    className="px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
                  >
                    + Hero Section
                  </button>
                  <button
                    type="button"
                    onClick={() => addPresetSection("split-feature")}
                    className="px-4 py-2 rounded-full border border-[#252525]/25 text-xs font-bold cursor-pointer"
                  >
                    + 2-Column Feature
                  </button>
                </div>
              </div>
            ) : (
              <ElementorPageRenderer
                sections={sections}
                interactive={interactiveHandlers}
              />
            )}

            {/* Elementor Bottom "+ Add Section" Structure Creator */}
            <div className="p-6 bg-[#F7F5EF] border-t border-dashed border-[#252525]/25 text-center space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#252525]/65">
                Add New Section Structure
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {(
                  [
                    { id: "1-col" as const, label: "1 Column" },
                    { id: "2-col" as const, label: "2 Columns" },
                    { id: "3-col" as const, label: "3 Columns" },
                    { id: "1-2-col" as const, label: "1/3 + 2/3" },
                    { id: "2-1-col" as const, label: "2/3 + 1/3" },
                  ]
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSection(s.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#252525]/20 bg-white text-xs font-bold text-[#000000] hover:border-[#000000] hover:bg-[#D5F36A] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* Optional Floating Navigator Panel */}
        {showNavigator ? (
          <aside className="w-64 bg-[#1C1C1E] text-white border-l border-white/10 p-4 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D5F36A]">
                Navigator
              </span>
              <button
                type="button"
                onClick={() => setShowNavigator(false)}
                className="text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {sections.map((sec) => (
                <div key={sec.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => interactiveHandlers.onSelectSection(sec.id)}
                    className={cn(
                      "w-full text-left px-2.5 py-1.5 rounded font-bold cursor-pointer",
                      selectedSectionId === sec.id && !selectedWidgetId
                        ? "bg-[#D5F36A] text-[#000000]"
                        : "bg-white/[0.06] text-white"
                    )}
                  >
                    {sec.label}
                  </button>
                  {sec.columns.map((col, colIdx) => (
                    <div key={col.id} className="pl-3 space-y-1">
                      <p className="text-[10px] text-white/45">
                        Column {colIdx + 1}
                      </p>
                      {col.widgets.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() =>
                            interactiveHandlers.onSelectWidget(
                              sec.id,
                              col.id,
                              w.id
                            )
                          }
                          className={cn(
                            "w-full text-left px-2 py-1 rounded text-[11px] truncate cursor-pointer",
                            selectedWidgetId === w.id
                              ? "bg-[#E7A17B] text-[#000000] font-bold"
                              : "text-white/75 hover:bg-white/10"
                          )}
                        >
                          {w.type}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function WidgetContentFields({
  widget,
  uploading,
  onUploadImage,
  onChange,
}: {
  widget: BuilderWidget;
  uploading: boolean;
  onUploadImage: (file: File) => Promise<void>;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const c = widget.content || {};

  switch (widget.type) {
    case "heading":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              HTML Tag
            </label>
            <select
              value={String(c.tag || "h2")}
              onChange={(e) => onChange({ tag: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
            >
              <option value="h1">H1</option>
              <option value="h2">H2</option>
              <option value="h3">H3</option>
              <option value="h4">H4</option>
            </select>
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Eyebrow Label (Optional)
            </label>
            <input
              value={String(c.eyebrow || "")}
              onChange={(e) => onChange({ eyebrow: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Heading Text
            </label>
            <textarea
              rows={3}
              value={String(c.text || "")}
              onChange={(e) => onChange({ text: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
        </div>
      );

    case "text":
      return (
        <div className="space-y-3 text-xs">
          <label className="block text-white/70 font-semibold">
            Paragraph Copy
          </label>
          <textarea
            rows={6}
            value={String(c.text || "")}
            onChange={(e) => onChange({ text: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
        </div>
      );

    case "button":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Button Text
            </label>
            <input
              value={String(c.label || "")}
              onChange={(e) => onChange({ label: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Link URL
            </label>
            <input
              value={String(c.href || "")}
              onChange={(e) => onChange({ href: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Button Style
            </label>
            <select
              value={String(c.variant || "lime")}
              onChange={(e) => onChange({ variant: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
            >
              <option value="lime">Lime Primary (#D5F36A)</option>
              <option value="black">Solid Black (#000000)</option>
              <option value="outline-light">Outline (Light Text)</option>
              <option value="outline-dark">Outline (Dark Text)</option>
            </select>
          </div>
        </div>
      );

    case "image":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Image URL or Upload
            </label>
            <input
              value={String(c.url || "")}
              onChange={(e) => onChange({ url: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15 mb-2"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#D5F36A] text-[#000000] font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? "Uploading..." : "Upload Image"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadImage(f);
                }}
              />
            </label>
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Alt Text
            </label>
            <input
              value={String(c.alt || "")}
              onChange={(e) => onChange({ alt: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Aspect Ratio
            </label>
            <select
              value={String(c.aspect || "16:9")}
              onChange={(e) => onChange({ aspect: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
            >
              <option value="16:9">16:9 Widescreen</option>
              <option value="4:3">4:3 Standard</option>
              <option value="1:1">1:1 Square</option>
              <option value="auto">Natural Height</option>
            </select>
          </div>
        </div>
      );

    case "video":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Video URL (YouTube, Vimeo, or MP4)
            </label>
            <input
              value={String(c.url || "")}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Accessible Title
            </label>
            <input
              value={String(c.title || "")}
              onChange={(e) => onChange({ title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
        </div>
      );

    case "icon-box":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Icon
            </label>
            <select
              value={String(c.icon || "sparkles")}
              onChange={(e) => onChange({ icon: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#2A2A2D] border border-white/15"
            >
              <option value="sparkles">Sparkles</option>
              <option value="zap">Zap / Speed</option>
              <option value="shield">Shield</option>
              <option value="target">Target</option>
              <option value="layers">Layers</option>
              <option value="chart">Bar Chart</option>
            </select>
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Title
            </label>
            <input
              value={String(c.title || "")}
              onChange={(e) => onChange({ title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={String(c.description || "")}
              onChange={(e) => onChange({ description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
        </div>
      );

    case "spacer":
      return (
        <div className="space-y-2 text-xs">
          <label className="block text-white/70 font-semibold">
            Spacer Height ({Number(c.height || 40)}px)
          </label>
          <input
            type="range"
            min={8}
            max={200}
            value={Number(c.height || 40)}
            onChange={(e) => onChange({ height: Number(e.target.value) })}
            className="w-full accent-[#D5F36A]"
          />
        </div>
      );

    case "divider":
      return (
        <div className="space-y-2 text-xs">
          <label className="block text-white/70 font-semibold">
            Width ({Number(c.widthPercent || 100)}%)
          </label>
          <input
            type="range"
            min={10}
            max={100}
            value={Number(c.widthPercent || 100)}
            onChange={(e) => onChange({ widthPercent: Number(e.target.value) })}
            className="w-full accent-[#D5F36A]"
          />
        </div>
      );

    case "cta-banner":
      return (
        <div className="space-y-3 text-xs">
          <input
            placeholder="Eyebrow"
            value={String(c.eyebrow || "")}
            onChange={(e) => onChange({ eyebrow: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
          <input
            placeholder="Heading"
            value={String(c.heading || "")}
            onChange={(e) => onChange({ heading: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
          <textarea
            rows={2}
            placeholder="Description"
            value={String(c.description || "")}
            onChange={(e) => onChange({ description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
          <input
            placeholder="Button Label"
            value={String(c.buttonLabel || "")}
            onChange={(e) => onChange({ buttonLabel: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
          <input
            placeholder="Button Href"
            value={String(c.buttonHref || "")}
            onChange={(e) => onChange({ buttonHref: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
        </div>
      );

    case "card-grid": {
      const cards = Array.isArray(c.cards)
        ? (c.cards as Array<{ badge?: string; title?: string; description?: string }>)
        : [];
      return (
        <div className="space-y-3 text-xs">
          {cards.map((card, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#D5F36A]">Card {idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ cards: cards.filter((_, i) => i !== idx) })
                  }
                  className="text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                placeholder="Badge"
                value={card.badge || ""}
                onChange={(e) =>
                  onChange({
                    cards: cards.map((x, i) =>
                      i === idx ? { ...x, badge: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
              <input
                placeholder="Title"
                value={card.title || ""}
                onChange={(e) =>
                  onChange({
                    cards: cards.map((x, i) =>
                      i === idx ? { ...x, title: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={card.description || ""}
                onChange={(e) =>
                  onChange({
                    cards: cards.map((x, i) =>
                      i === idx ? { ...x, description: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                cards: [
                  ...cards,
                  { badge: `0${cards.length + 1}`, title: "New Item", description: "Description" },
                ],
              })
            }
            className="w-full py-2 rounded-lg border border-white/20 text-xs font-bold hover:border-[#D5F36A] cursor-pointer"
          >
            + Add Card
          </button>
        </div>
      );
    }

    case "metric-row": {
      const items = Array.isArray(c.items)
        ? (c.items as Array<{ value?: string; label?: string }>)
        : [];
      return (
        <div className="space-y-2.5 text-xs">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 space-y-2"
            >
              <input
                placeholder="Value (e.g. +140%)"
                value={item.value || ""}
                onChange={(e) =>
                  onChange({
                    items: items.map((x, i) =>
                      i === idx ? { ...x, value: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
              <input
                placeholder="Metric Label"
                value={item.label || ""}
                onChange={(e) =>
                  onChange({
                    items: items.map((x, i) =>
                      i === idx ? { ...x, label: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
            </div>
          ))}
        </div>
      );
    }

    case "testimonial":
      return (
        <div className="space-y-3 text-xs">
          <textarea
            rows={4}
            placeholder="Quote"
            value={String(c.quote || "")}
            onChange={(e) => onChange({ quote: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
          <input
            placeholder="Author"
            value={String(c.author || "")}
            onChange={(e) => onChange({ author: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
          <input
            placeholder="Role / Company"
            value={String(c.role || "")}
            onChange={(e) => onChange({ role: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
          />
        </div>
      );

    case "faq-list": {
      const items = Array.isArray(c.items)
        ? (c.items as Array<{ question: string; answer: string }>)
        : [];
      return (
        <div className="space-y-3 text-xs">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#D5F36A]">FAQ {idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ items: items.filter((_, i) => i !== idx) })
                  }
                  className="text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                placeholder="Question"
                value={item.question}
                onChange={(e) =>
                  onChange({
                    items: items.map((x, i) =>
                      i === idx ? { ...x, question: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
              <textarea
                rows={2}
                placeholder="Answer"
                value={item.answer}
                onChange={(e) =>
                  onChange({
                    items: items.map((x, i) =>
                      i === idx ? { ...x, answer: e.target.value } : x
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white/[0.06] border border-white/15"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                items: [...items, { question: "New question?", answer: "Answer..." }],
              })
            }
            className="w-full py-2 rounded-lg border border-white/20 font-bold cursor-pointer"
          >
            + Add Question
          </button>
        </div>
      );
    }

    case "enquiry-form":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Form Heading
            </label>
            <input
              value={String(c.heading || "")}
              onChange={(e) => onChange({ heading: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Subheading Note
            </label>
            <input
              value={String(c.subheading || "")}
              onChange={(e) => onChange({ subheading: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
        </div>
      );

    case "services-grid":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Max Services Shown
            </label>
            <input
              type="number"
              min={1}
              max={12}
              value={Number(c.limit || 6)}
              onChange={(e) => onChange({ limit: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Card Link Label
            </label>
            <input
              value={String(c.ctaLabel || "Explore Service")}
              onChange={(e) => onChange({ ctaLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
        </div>
      );

    case "projects-grid":
      return (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-white/70 font-semibold mb-1">
              Max Portfolio Projects Shown
            </label>
            <input
              type="number"
              min={1}
              max={9}
              value={Number(c.limit || 3)}
              onChange={(e) => onChange({ limit: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15"
            />
          </div>
        </div>
      );

    case "html":
      return (
        <div className="space-y-2 text-xs">
          <label className="block text-white/70 font-semibold">
            Raw HTML Snippet
          </label>
          <textarea
            rows={7}
            value={String(c.html || "")}
            onChange={(e) => onChange({ html: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15 font-mono"
          />
        </div>
      );
  }
}
