"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Wand2,
  ExternalLink,
  Copy,
  Trash2,
  AlertCircle,
  CheckCircle2,
  FileCode2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  ElementorBuilder,
  type CmsPageRow,
} from "@/components/admin/ElementorBuilder";
import type { ElementorLiveContext } from "@/components/pages/ElementorPageRenderer";
import { resolveStudioDocument } from "@/lib/studio/convert";
import { slugify } from "@/lib/json";
import {
  ThemeChromeBuilder,
  type RawNavMenuRow,
  type RawTemplateRow,
} from "@/components/admin/studio/ThemeChromeBuilder";
import { MenuManagerPanel } from "@/components/admin/studio/MenuManagerPanel";
import {
  ComponentsManagerPanel,
  toParsedComponent,
  type RawComponentRow,
} from "@/components/admin/studio/ComponentsManagerPanel";
import { DynamicTemplatesPanel } from "@/components/admin/studio/DynamicTemplatesPanel";
import {
  CustomContentTypesPanel,
  type DynamicEntryRow,
  type DynamicTypeRow,
} from "@/components/admin/studio/CustomContentTypesPanel";
import {
  SiteAuditRegistryPanel,
  type AuditLogRow,
} from "@/components/admin/studio/SiteAuditRegistryPanel";
import {
  GlobalDesignTokensPanel,
  PopupsManagerPanel,
  type BuilderPopupRow,
  type DesignTokensPayload,
} from "@/components/admin/studio/DesignTokensAndPopupsPanel";
import type { BuilderComponentRecord } from "@/lib/studio/theme-types";
import type { StudioDocument } from "@/lib/studio/types";

export function AdminPagesManager({
  pages,
  templates = [],
  menus = [],
  components = [],
  dynamicTypes = [],
  dynamicEntries = [],
  auditLogs = [],
  designTokens,
  popups = [],
  permissions = {},
  userRole = "ADMIN",
  initialSubTab,
  initialEditPageSlug,
  initialEditTemplateId,
  initialEditRecordType,
  initialEditRecordId,
  initialTypeKey,
  initialEditEntryId,
  pendingRecordLaunch,
  onClearPendingRecordLaunch,
  onNavigateToFormRecord,
  liveContext,
  dbConnected = true,
  onRefresh,
}: {
  pages: CmsPageRow[];
  templates?: RawTemplateRow[];
  menus?: RawNavMenuRow[];
  components?: RawComponentRow[];
  dynamicTypes?: DynamicTypeRow[];
  dynamicEntries?: DynamicEntryRow[];
  auditLogs?: AuditLogRow[];
  designTokens?: DesignTokensPayload;
  popups?: BuilderPopupRow[];
  permissions?: Record<string, boolean>;
  userRole?: string;
  initialSubTab?: string;
  initialEditPageSlug?: string;
  initialEditTemplateId?: string;
  initialEditRecordType?: string;
  initialEditRecordId?: string;
  initialTypeKey?: string;
  initialEditEntryId?: string;
  pendingRecordLaunch?: { contentType: string; recordId: string; title: string } | null;
  onClearPendingRecordLaunch?: () => void;
  onNavigateToFormRecord?: (resource: string, recordId: string) => void;
  liveContext?: ElementorLiveContext;
  dbConnected?: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [studioArea, setStudioArea] = useState<
    | "pages"
    | "dynamic-templates"
    | "custom-types"
    | "theme"
    | "menus"
    | "components"
    | "design-tokens"
    | "popups"
    | "audit"
  >(() => {
    if (
      initialSubTab === "dynamic-templates" ||
      initialSubTab === "custom-types" ||
      initialSubTab === "theme" ||
      initialSubTab === "menus" ||
      initialSubTab === "components" ||
      initialSubTab === "design-tokens" ||
      initialSubTab === "popups" ||
      initialSubTab === "audit"
    ) {
      return initialSubTab;
    }
    return "pages";
  });
  const [editingComponentId, setEditingComponentId] = useState<string | null>(
    null
  );
  const [editingPopup, setEditingPopup] = useState<{
    popup: BuilderPopupRow;
    doc: StudioDocument;
  } | null>(null);
  const [editingPage, setEditingPage] = useState<CmsPageRow | null>(() =>
    initialEditPageSlug
      ? pages.find((p) => p.slug === initialEditPageSlug) || null
      : null
  );
  const [editingTemplate, setEditingTemplate] = useState<RawTemplateRow | null>(() => {
    if (!initialEditTemplateId || initialSubTab === "theme") return null;
    return (
      templates.find(
        (t) => t.id === initialEditTemplateId && t.type !== "HEADER" && t.type !== "FOOTER"
      ) || null
    );
  });
  const [editingRecordVisual, setEditingRecordVisual] = useState<{
    contentType: string;
    recordId: string;
    recordTitle: string;
    livePath: string;
    syntheticPage: CmsPageRow;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<
    "ALL" | "SYSTEM" | "CUSTOM" | "PUBLISHED" | "DRAFT"
  >("ALL");

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newStatus, setNewStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [newShowInNav, setNewShowInNav] = useState(false);
  const [creating, setCreating] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (filterType === "SYSTEM" && p.pageType !== "SYSTEM") return false;
      if (filterType === "CUSTOM" && p.pageType !== "CUSTOM") return false;
      if (filterType === "PUBLISHED" && p.status !== "PUBLISHED") return false;
      if (filterType === "DRAFT" && p.status !== "DRAFT") return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.routePath.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pages, search, filterType]);

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setErrorMsg("");
    setNotice("");

    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          slug: newSlug || slugify(newTitle),
          status: newStatus,
          showInNav: newShowInNav,
          useStarterTemplate: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not create page.");
        return;
      }
      setShowCreate(false);
      setNewTitle("");
      setNewSlug("");
      await onRefresh();
      if (data?.page) {
        setEditingPage(data.page);
      }
    } catch {
      setErrorMsg("Network error while creating page.");
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (source: CmsPageRow) => {
    setBusyId(source.id);
    setErrorMsg("");
    setNotice("");
    try {
      const copyTitle = `${source.title} Copy`;
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: copyTitle,
          slug: `${source.slug}-copy-${Math.floor(100 + Math.random() * 900)}`,
          duplicateFromId: source.id,
          status: "DRAFT",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not duplicate page.");
        return;
      }
      setNotice(`Duplicated "${source.title}" into a new draft page.`);
      await onRefresh();
    } catch {
      setErrorMsg("Network error while duplicating page.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (page: CmsPageRow) => {
    setBusyId(page.id);
    setErrorMsg("");
    try {
      const nextStatus = page.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      const res = await fetch("/api/admin/pages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: page.id, status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not update page status.");
        return;
      }
      await onRefresh();
    } catch {
      setErrorMsg("Network error while updating page status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (page: CmsPageRow) => {
    if (!confirm(`Permanently delete custom page "${page.title}"?`)) return;
    setBusyId(page.id);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/pages?id=${encodeURIComponent(page.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not delete page.");
        return;
      }
      setNotice(`Deleted "${page.title}".`);
      await onRefresh();
    } catch {
      setErrorMsg("Network error while deleting page.");
    } finally {
      setBusyId(null);
    }
  };

  const parsedComponents = useMemo(
    () => components.map(toParsedComponent),
    [components]
  );

  const enrichedLiveContext = useMemo<ElementorLiveContext>(() => {
    const componentsMap: Record<string, BuilderComponentRecord> = {};
    for (const c of parsedComponents) {
      componentsMap[c.id] = c;
    }
    return {
      ...(liveContext || {}),
      componentsMap,
    };
  }, [liveContext, parsedComponents]);

  const fetchRecordLayoutPayload = async (
    contentType: string,
    recordId: string,
    recordTitle: string
  ) => {
    try {
      const res = await fetch(
        `/api/admin/record-layout?contentType=${encodeURIComponent(contentType)}&recordId=${encodeURIComponent(recordId)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        return { error: data.error || "Could not open record in Studio Builder." };
      }
      const doc: StudioDocument = data.document || { version: 2, root: [] };
      const slug = String(data.activeRecord?.slug || "");
      const livePath =
        contentType === "projects"
          ? `/work/${slug}`
          : contentType === "services"
            ? `/services/${slug}`
            : contentType === "articles"
              ? `/insights/${slug}`
              : contentType === "solutions"
                ? `/solutions/${slug}`
                : `/collections/${contentType}/${slug}`;
      const syntheticPage: CmsPageRow = {
        id: `record:${contentType}:${recordId}`,
        title: recordTitle || data.activeRecord?.title || "Record Layout",
        slug: slug || recordId,
        routePath: livePath,
        pageType: "CUSTOM",
        renderMode: "BUILDER_FULL",
        schemaVersion: 2,
        elementsJson: "[]",
        draftDocumentJson: JSON.stringify(doc),
        publishedDocumentJson: JSON.stringify(doc),
        pageCss: data.layout?.pageCss || doc.pageSettings?.pageCss || "",
        showInNav: false,
        status: data.layout?.useCustomLayout ? "PUBLISHED" : "DRAFT",
        seoTitle: "",
        seoDescription: "",
        updatedAt: data.layout?.updatedAt,
      };
      return {
        visual: {
          contentType,
          recordId,
          recordTitle: syntheticPage.title,
          livePath,
          syntheticPage,
        },
      };
    } catch {
      return { error: "Network error opening record layout." };
    }
  };

  const openRecordVisualBuilder = async (
    contentType: string,
    recordId: string,
    recordTitle: string
  ) => {
    setErrorMsg("");
    const out = await fetchRecordLayoutPayload(contentType, recordId, recordTitle);
    if (out.error) setErrorMsg(out.error);
    else if (out.visual) setEditingRecordVisual(out.visual);
  };

  useEffect(() => {
    if (!initialEditRecordType || !initialEditRecordId) return;
    let active = true;
    fetchRecordLayoutPayload(initialEditRecordType, initialEditRecordId, "").then(
      (out) => {
        if (!active) return;
        if (out.error) setErrorMsg(out.error);
        else if (out.visual) setEditingRecordVisual(out.visual);
      }
    );
    return () => {
      active = false;
    };
  }, [initialEditRecordType, initialEditRecordId]);

  useEffect(() => {
    if (!pendingRecordLaunch) return;
    let active = true;
    fetchRecordLayoutPayload(
      pendingRecordLaunch.contentType,
      pendingRecordLaunch.recordId,
      pendingRecordLaunch.title
    ).then((out) => {
      if (!active) return;
      if (out.error) setErrorMsg(out.error);
      else if (out.visual) setEditingRecordVisual(out.visual);
      onClearPendingRecordLaunch?.();
    });
    return () => {
      active = false;
    };
  }, [pendingRecordLaunch, onClearPendingRecordLaunch]);

  if (editingRecordVisual) {
    return (
      <ElementorBuilder
        page={editingRecordVisual.syntheticPage}
        allPages={pages}
        allTemplates={templates}
        dynamicTypes={dynamicTypes}
        liveContext={enrichedLiveContext}
        componentsList={parsedComponents}
        editorTarget={{
          kind: "record-layout",
          contentType: editingRecordVisual.contentType,
          recordId: editingRecordVisual.recordId,
          recordTitle: editingRecordVisual.recordTitle,
          livePath: editingRecordVisual.livePath,
          onOpenFormEditor: onNavigateToFormRecord
            ? () => {
                const { contentType, recordId } = editingRecordVisual;
                setEditingRecordVisual(null);
                onNavigateToFormRecord(contentType, recordId);
              }
            : undefined,
        }}
        onEditMasterComponent={(compId) => {
          setEditingRecordVisual(null);
          setStudioArea("components");
          setEditingComponentId(compId);
        }}
        onSaved={onRefresh}
        onClose={() => setEditingRecordVisual(null)}
      />
    );
  }

  if (editingTemplate) {
    const freshTpl = templates.find((t) => t.id === editingTemplate.id) || editingTemplate;
    const syntheticTplPage: CmsPageRow = {
      id: freshTpl.id,
      title: freshTpl.name,
      slug: freshTpl.slug,
      routePath: `/${freshTpl.type.toLowerCase()}`,
      pageType: "CUSTOM",
      renderMode: "BUILDER_FULL",
      schemaVersion: 2,
      elementsJson: "[]",
      draftDocumentJson: freshTpl.draftConfigJson,
      publishedDocumentJson: freshTpl.publishedConfigJson,
      showInNav: false,
      status: freshTpl.status,
      seoTitle: "",
      seoDescription: "",
      updatedAt: freshTpl.updatedAt,
    };
    return (
      <ElementorBuilder
        page={syntheticTplPage}
        allPages={pages}
        allTemplates={templates}
        dynamicTypes={dynamicTypes}
        liveContext={enrichedLiveContext}
        componentsList={parsedComponents}
        editorTarget={{
          kind: "dynamic-template",
          templateId: freshTpl.id,
          templateType: freshTpl.type,
          templateName: freshTpl.name,
          isGlobal: true,
        }}
        onEditMasterComponent={(compId) => {
          setEditingTemplate(null);
          setStudioArea("components");
          setEditingComponentId(compId);
        }}
        onSaved={onRefresh}
        onClose={() => setEditingTemplate(null)}
      />
    );
  }

  if (editingPopup) {
    const freshPopup = popups.find((p) => p.id === editingPopup.popup.id) || editingPopup.popup;
    const syntheticPopupPage: CmsPageRow = {
      id: `popup:${freshPopup.id}`,
      title: freshPopup.name,
      slug: freshPopup.slug,
      routePath: "/",
      pageType: "CUSTOM",
      renderMode: "BUILDER_FULL",
      schemaVersion: 2,
      elementsJson: "[]",
      draftDocumentJson: freshPopup.documentJson,
      publishedDocumentJson: freshPopup.documentJson,
      pageCss: freshPopup.pageCss || "",
      showInNav: false,
      status: freshPopup.status,
      seoTitle: "",
      seoDescription: "",
      updatedAt: freshPopup.updatedAt,
    };
    return (
      <ElementorBuilder
        page={syntheticPopupPage}
        allPages={pages}
        allTemplates={templates}
        dynamicTypes={dynamicTypes}
        liveContext={enrichedLiveContext}
        componentsList={parsedComponents}
        editorTarget={{
          kind: "popup",
          popupId: freshPopup.id,
          popupName: freshPopup.name,
          popupSlug: freshPopup.slug,
        }}
        onSaved={onRefresh}
        onClose={() => setEditingPopup(null)}
      />
    );
  }

  if (editingPage) {
    const fresh = pages.find((p) => p.id === editingPage.id) || editingPage;
    return (
      <ElementorBuilder
        page={fresh}
        allPages={pages}
        allTemplates={templates}
        dynamicTypes={dynamicTypes}
        liveContext={enrichedLiveContext}
        componentsList={parsedComponents}
        onSelectPage={(next) => setEditingPage(next)}
        onEditMasterComponent={(compId) => {
          setEditingPage(null);
          setStudioArea("components");
          setEditingComponentId(compId);
        }}
        onSaved={onRefresh}
        onClose={() => setEditingPage(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Studio Builder Area Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#252525]/15 pb-3">
        {(
          [
            { id: "pages", label: `All Pages (${pages.length})` },
            { id: "dynamic-templates", label: `Dynamic Templates (${templates.filter((t) => t.type !== "HEADER" && t.type !== "FOOTER").length})` },
            { id: "custom-types", label: `Custom Types (${dynamicTypes.length})` },
            { id: "theme", label: "Header & Footer Builder" },
            { id: "menus", label: "Menus & Mega Menus" },
            { id: "components", label: `Master Components (${components.length})` },
            { id: "design-tokens", label: "Global Design Tokens" },
            { id: "popups", label: `Popups (${popups.length})` },
            { id: "audit", label: "Editability Registry & Audit" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStudioArea(tab.id)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer",
              studioArea === tab.id
                ? "bg-[#000000] text-[#D5F36A]"
                : "bg-white border border-[#252525]/15 text-[#252525] hover:border-[#000000]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {studioArea === "dynamic-templates" ? (
        <DynamicTemplatesPanel
          templates={templates}
          canEditGlobal={permissions["template:global_edit"] !== false}
          canEditDynamic={permissions["template:dynamic_edit"] !== false}
          onOpenTemplateBuilder={(tpl) => setEditingTemplate(tpl)}
          onRefresh={onRefresh}
        />
      ) : null}

      {studioArea === "custom-types" ? (
        <CustomContentTypesPanel
          dynamicTypes={dynamicTypes}
          dynamicEntries={dynamicEntries}
          canManageTypes={permissions["content_type:manage"] !== false}
          canEditContent={permissions["content:edit"] !== false}
          initialTypeKey={initialTypeKey}
          initialEditEntryId={initialEditEntryId}
          onOpenRecordBuilder={(ct, id, title) =>
            openRecordVisualBuilder(ct, id, title)
          }
          onRefresh={onRefresh}
        />
      ) : null}

      {studioArea === "audit" ? (
        <SiteAuditRegistryPanel
          auditLogs={auditLogs}
          userRole={userRole}
          onOpenPageSlug={(slug) => {
            const match = pages.find((p) => p.slug === slug);
            if (match) setEditingPage(match);
          }}
        />
      ) : null}

      {studioArea === "theme" ? (
        <ThemeChromeBuilder
          templates={templates}
          menus={menus}
          initialTemplateId={initialEditTemplateId}
          onRefresh={onRefresh}
          onJumpToMenus={() => setStudioArea("menus")}
        />
      ) : null}

      {studioArea === "menus" ? (
        <MenuManagerPanel menus={menus} onRefresh={onRefresh} />
      ) : null}

      {studioArea === "components" ? (
        <ComponentsManagerPanel
          components={components}
          editingComponentId={editingComponentId}
          onSelectEditComponent={setEditingComponentId}
          onRefresh={onRefresh}
        />
      ) : null}

      {studioArea === "design-tokens" ? (
        <GlobalDesignTokensPanel
          initialTokens={designTokens}
          canEditCode={permissions["code:edit"] !== false}
          onRefresh={onRefresh}
        />
      ) : null}

      {studioArea === "popups" ? (
        <PopupsManagerPanel
          popups={popups}
          onEditPopupVisual={(popup, doc) => setEditingPopup({ popup, doc })}
          onRefresh={onRefresh}
        />
      ) : null}

      {studioArea === "pages" ? (
        <>
      {errorMsg ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Top Action & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#252525]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search page title or URL..."
              className="pl-9 pr-4 py-2 rounded-xl border border-[#252525]/20 bg-white text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "SYSTEM", label: "Built-In" },
                { id: "CUSTOM", label: "Custom" },
                { id: "PUBLISHED", label: "Published" },
                { id: "DRAFT", label: "Draft" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer",
                  filterType === f.id
                    ? "bg-[#000000] text-[#D5F36A]"
                    : "bg-white border border-[#252525]/15 text-[#252525]/75 hover:border-[#000000]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={!dbConnected}
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Page</span>
        </button>
      </div>

      {/* Quick New Page Form */}
      {showCreate ? (
        <form
          onSubmit={handleCreatePage}
          className="rounded-2xl border border-[#000000]/20 bg-white p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-bold text-[#000000]">
            Create New Elementor Page
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4">
              <label className="block text-xs font-bold uppercase text-[#252525]/70 mb-1">
                Page Title *
              </label>
              <input
                required
                value={newTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTitle(val);
                  if (!newSlug || newSlug === slugify(newTitle)) {
                    setNewSlug(slugify(val));
                  }
                }}
                placeholder="e.g. Black Friday Offer"
                className="w-full px-3.5 py-2 rounded-xl border border-[#252525]/20 text-sm"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-bold uppercase text-[#252525]/70 mb-1">
                URL Path Slug
              </label>
              <input
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="black-friday-offer"
                className="w-full px-3.5 py-2 rounded-xl border border-[#252525]/20 font-mono text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase text-[#252525]/70 mb-1">
                Initial Status
              </label>
              <select
                value={newStatus}
                onChange={(e) =>
                  setNewStatus(e.target.value as "DRAFT" | "PUBLISHED")
                }
                className="w-full px-3 py-2 rounded-xl border border-[#252525]/20 bg-white text-sm"
              >
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 rounded-xl bg-[#D5F36A] text-[#000000] text-xs font-bold hover:bg-[#000000] hover:text-[#D5F36A] transition-colors cursor-pointer"
              >
                {creating ? "Creating..." : "Create & Edit"}
              </button>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={newShowInNav}
              onChange={(e) => setNewShowInNav(e.target.checked)}
            />
            <span>Add page link to top Header Navigation</span>
          </label>
        </form>
      ) : null}

      {/* WordPress-Style All Pages Table */}
      <div className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden">
        <div className="p-5 border-b border-[#252525]/10 flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[#000000] flex items-center gap-2">
              <FileCode2 className="w-5 h-5" />
              <span>All Website Pages ({filtered.length})</span>
            </h3>
            <p className="text-xs text-[#252525]/65 mt-0.5">
              Edit built-in site pages (append sections or override full canvas)
              or build brand-new landing pages visually with Elementor.
            </p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-[#252525]/65">
            {pages.length === 0
              ? "No pages found (connect a writable database or reload)."
              : "No pages match your current filter."}
          </p>
        ) : (
          <div className="divide-y divide-[#252525]/10">
            {filtered.map((page) => {
              const blockCount = resolveStudioDocument({
                draftDocumentJson: page.draftDocumentJson,
                publishedDocumentJson: page.publishedDocumentJson,
                elementsJson: page.elementsJson,
                preferPublished: false,
              }).root.length;

              const isBusy = busyId === page.id;

              return (
                <div
                  key={page.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F7F5EF]/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-base text-[#000000]">
                        {page.title}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                          page.pageType === "SYSTEM"
                            ? "bg-[#F7F5EF] border border-[#252525]/20 text-[#252525]"
                            : "bg-[#D5F36A] text-[#000000]"
                        )}
                      >
                        {page.pageType === "SYSTEM" ? "Built-In" : "Custom"}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || page.pageType === "SYSTEM"}
                        onClick={() => handleToggleStatus(page)}
                        className={cn(
                          "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border",
                          page.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-neutral-100 text-neutral-700 border-neutral-300",
                          page.pageType !== "SYSTEM" && "cursor-pointer"
                        )}
                      >
                        {page.status}
                      </button>
                      {page.pageType === "SYSTEM" ? (
                        <span
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full",
                            page.renderMode === "BUILDER_FULL"
                              ? "bg-[#D5F36A] text-[#000000]"
                              : page.renderMode === "BUILDER_APPEND"
                              ? "bg-[#E7A17B] text-[#000000]"
                              : "bg-black text-white"
                          )}
                        >
                          {page.renderMode === "BUILDER_FULL"
                            ? "Studio Live"
                            : page.renderMode === "BUILDER_APPEND"
                            ? "Studio Appended"
                            : "Built-In Layout"}
                        </span>
                      ) : null}
                    </div>

                    <p className="text-xs font-mono text-[#252525]/70">
                      {page.routePath} · {blockCount} Studio section(s)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingPage(page)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Open Studio Builder</span>
                    </button>

                    <a
                      href={`/preview/${page.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#252525]/20 text-xs font-semibold hover:border-[#000000]"
                    >
                      <span>Preview Draft</span>
                    </a>

                    <a
                      href={page.routePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#252525]/20 text-xs font-semibold hover:border-[#000000]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Live</span>
                    </a>

                    <button
                      type="button"
                      disabled={isBusy}
                      title="Duplicate as new page"
                      onClick={() => handleDuplicate(page)}
                      className="p-2 rounded-xl border border-[#252525]/20 text-xs hover:border-[#000000] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {page.pageType !== "SYSTEM" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-label={`Delete ${page.title}`}
                        onClick={() => handleDelete(page)}
                        className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
        </>
      ) : null}
    </div>
  );
}
