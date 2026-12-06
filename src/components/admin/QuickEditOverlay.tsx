"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Layers,
  Save,
  Wand2,
  X,
} from "lucide-react";

export interface RouteContextData {
  path: string;
  user: { email: string; name: string; role: string };
  permissions: Record<string, boolean>;
  page: {
    id: string;
    slug: string;
    title: string;
    status: string;
    renderMode: string;
    pageType: string;
    updatedAt: string;
  } | null;
  headerTemplate: {
    id: string;
    name: string;
    slug: string;
    type: string;
    status: string;
    isGlobal: boolean;
  } | null;
  footerTemplate: {
    id: string;
    name: string;
    slug: string;
    type: string;
    status: string;
    isGlobal: boolean;
  } | null;
  dynamicTemplate: {
    id: string;
    name: string;
    slug: string;
    type: string;
    status: string;
    isGlobal: boolean;
  } | null;
  activeRecord: {
    contentType: string;
    resource: string;
    id: string;
    slug: string;
    title: string;
    updatedAt: string;
    hasCustomVisualLayout: boolean;
  } | null;
  is404: boolean;
  editTargets: {
    dashboardUrl: string;
    editPageUrl: string;
    editHeaderUrl: string;
    editFooterUrl: string;
    editTemplateUrl: string | null;
    editContentUrl: string | null;
  };
}

type SelectedQuickTarget =
  | {
      kind: "record-field";
      resource: string;
      id: string;
      field: string;
      value: string;
      label: string;
    }
  | {
      kind: "studio-node";
      nodeId: string;
      nodeType: string;
      prop: string;
      value: string;
    }
  | {
      kind: "dynamic-card";
      contentType: string;
      recordId: string;
      title: string;
      href: string;
      collectionNodeId: string;
    }
  | {
      kind: "global-chrome";
      chrome: "HEADER" | "FOOTER";
      templateName: string;
      editUrl: string;
    };

export function QuickEditOverlay({
  context,
  onCloseMode,
}: {
  context: RouteContextData;
  onCloseMode: () => void;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<SelectedQuickTarget | null>(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const handleClickCapture = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      if (
        el.closest("[data-nexora-admin-bar='true']") ||
        el.closest("[data-nexora-quick-dialog='true']")
      ) {
        return;
      }

      // 1. Dynamic Collection Card dual choice
      const dynCard = el.closest("[data-dynamic-card='true']") as HTMLElement | null;
      if (dynCard) {
        e.preventDefault();
        e.stopPropagation();
        setError("");
        setNotice("");
        setTarget({
          kind: "dynamic-card",
          contentType: dynCard.dataset.collectionType || "projects",
          recordId: dynCard.dataset.recordId || "",
          title: dynCard.dataset.recordTitle || "Record",
          href: dynCard.dataset.recordHref || "/",
          collectionNodeId: dynCard.dataset.collectionNode || "",
        });
        return;
      }

      // 2. Direct Authoritative Record Field ([data-quick-edit-resource])
      const recEl = el.closest("[data-quick-edit-resource]") as HTMLElement | null;
      if (recEl) {
        e.preventDefault();
        e.stopPropagation();
        const currentText = recEl.innerText?.trim() || "";
        setError("");
        setNotice("");
        setEditValue(currentText);
        setTarget({
          kind: "record-field",
          resource: recEl.dataset.quickEditResource || "",
          id: recEl.dataset.quickEditId || "",
          field: recEl.dataset.quickEditField || "",
          value: currentText,
          label: `${recEl.dataset.quickEditResource} → ${recEl.dataset.quickEditField}`,
        });
        return;
      }

      // 3. Studio Node ([data-studio-node])
      const studioEl = el.closest("[data-studio-node]") as HTMLElement | null;
      if (studioEl) {
        const nodeId = studioEl.dataset.studioNode || "";
        const nodeType = studioEl.dataset.studioNodeType || "";
        if (
          nodeType === "heading" ||
          nodeType === "text" ||
          nodeType === "button" ||
          nodeType === "cta-banner"
        ) {
          e.preventDefault();
          e.stopPropagation();
          const currentText = studioEl.innerText?.trim() || "";
          const prop =
            nodeType === "button"
              ? "label"
              : nodeType === "cta-banner"
                ? "heading"
                : "text";
          setError("");
          setNotice("");
          setEditValue(currentText);
          setTarget({
            kind: "studio-node",
            nodeId,
            nodeType,
            prop,
            value: currentText,
          });
          return;
        }
      }

      // 4. Global Header / Footer Chrome
      const headerEl = el.closest("header");
      if (headerEl) {
        e.preventDefault();
        e.stopPropagation();
        setError("");
        setNotice("");
        setTarget({
          kind: "global-chrome",
          chrome: "HEADER",
          templateName: context.headerTemplate?.name || "Primary Header",
          editUrl: context.editTargets.editHeaderUrl,
        });
        return;
      }

      const footerEl = el.closest("footer");
      if (footerEl) {
        e.preventDefault();
        e.stopPropagation();
        setError("");
        setNotice("");
        setTarget({
          kind: "global-chrome",
          chrome: "FOOTER",
          templateName: context.footerTemplate?.name || "Primary Footer",
          editUrl: context.editTargets.editFooterUrl,
        });
      }
    };

    document.addEventListener("click", handleClickCapture, true);
    return () => {
      document.removeEventListener("click", handleClickCapture, true);
    };
  }, [context]);

  const handleSaveInline = async () => {
    if (!target || saving) return;
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (target.kind === "record-field") {
        const res = await fetch("/api/admin/quick-edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetType: "record",
            resource: target.resource,
            id: target.id,
            field: target.field,
            value: editValue,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Could not save quick edit.");
          return;
        }
        setNotice("Live content updated cleanly.");
        setTarget(null);
        router.refresh();
        return;
      }

      if (target.kind === "studio-node") {
        if (context.activeRecord?.hasCustomVisualLayout) {
          const res = await fetch("/api/admin/quick-edit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              targetType: "record-layout-node",
              contentType: context.activeRecord.contentType,
              recordId: context.activeRecord.id,
              nodeId: target.nodeId,
              prop: target.prop,
              value: editValue,
              publish: true,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || "Could not update element.");
            return;
          }
          setNotice("Studio layout element published live.");
          setTarget(null);
          router.refresh();
          return;
        }

        if (context.page?.id) {
          const res = await fetch("/api/admin/quick-edit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              targetType: "page-node",
              pageId: context.page.id,
              nodeId: target.nodeId,
              prop: target.prop,
              value: editValue,
              publish: true,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || "Could not update Studio node.");
            return;
          }
          setNotice("Published Studio change live.");
          setTarget(null);
          router.refresh();
          return;
        }

        setError("Open the shared Dynamic Template in Studio Builder to modify bound template nodes.");
      }
    } catch {
      setError("Network error while saving quick edit.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <style>{`
        [data-quick-edit-resource],
        [data-studio-node-type="heading"],
        [data-studio-node-type="text"],
        [data-studio-node-type="button"],
        [data-studio-node-type="cta-banner"],
        [data-dynamic-card="true"] {
          cursor: pointer !important;
          transition: outline-color 0.15s ease;
        }
        [data-quick-edit-resource]:hover,
        [data-studio-node-type="heading"]:hover,
        [data-studio-node-type="text"]:hover,
        [data-studio-node-type="button"]:hover,
        [data-studio-node-type="cta-banner"]:hover,
        [data-dynamic-card="true"]:hover {
          outline: 2px dashed #D5F36A !important;
          outline-offset: 4px !important;
        }
      `}</style>

      {/* Active Quick Edit Mode Banner Pill */}
      <div
        data-nexora-quick-dialog="true"
        className="fixed bottom-4 right-4 z-[110] max-w-sm rounded-2xl bg-[#000000] text-white border border-[#D5F36A]/50 shadow-2xl px-4 py-3 text-xs space-y-1.5"
      >
        <div className="flex items-center justify-between gap-4">
          <span className="font-bold text-[#D5F36A] uppercase tracking-wider">
            Quick Edit Mode Active
          </span>
          <button
            type="button"
            onClick={onCloseMode}
            className="text-white/70 hover:text-white cursor-pointer"
          >
            Exit
          </button>
        </div>
        <p className="text-white/75 leading-relaxed">
          Click any highlighted heading, paragraph, card, Header, or Footer to edit inline or jump to Studio Builder.
        </p>
        {notice ? (
          <p className="text-emerald-300 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{notice}</span>
          </p>
        ) : null}
      </div>

      {/* Inline Editor / Dual Choice Modal */}
      {target ? (
        <div
          data-nexora-quick-dialog="true"
          className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white text-[#252525] border border-black/15 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#000000] text-white flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#D5F36A]">
                {target.kind === "dynamic-card"
                  ? `Dynamic Card: ${target.title}`
                  : target.kind === "global-chrome"
                    ? `Global ${target.chrome}: ${target.templateName}`
                    : target.kind === "record-field"
                      ? `Quick Edit Content (${target.label})`
                      : `Quick Edit Studio Element (${target.nodeType})`}
              </span>
              <button
                type="button"
                onClick={() => setTarget(null)}
                className="p-1 text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {error ? (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  {error}
                </div>
              ) : null}

              {target.kind === "global-chrome" ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <p className="leading-relaxed">
                      <strong>Shared Global Template:</strong> Modifying <em>{target.templateName}</em> updates the {target.chrome.toLowerCase()} across all matching pages on the website.
                    </p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setTarget(null)}
                      className="px-4 py-2 rounded-xl border border-black/15 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <a
                      href={target.editUrl}
                      className="px-4 py-2 rounded-xl bg-black text-[#D5F36A] font-bold inline-flex items-center gap-1.5"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Open Global {target.chrome} Builder</span>
                    </a>
                  </div>
                </div>
              ) : target.kind === "dynamic-card" ? (
                <div className="space-y-3">
                  <p className="text-[#252525]/75 leading-relaxed">
                    You clicked an item card inside a <strong>Dynamic Collection</strong>. Choose whether you want to edit the shared collection card layout or edit this specific content record:
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    <a
                      href={context.editTargets.editPageUrl}
                      className="p-3.5 rounded-xl border border-black/15 hover:border-black flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2 font-bold text-black">
                        <Layers className="w-4 h-4" />
                        <span>Edit Card Design &amp; Collection Layout (Studio)</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={
                        ["services", "projects", "articles", "solutions", "testimonials", "team"].includes(
                          target.contentType
                        )
                          ? `/admin?tab=content&resource=${encodeURIComponent(target.contentType)}&editRecordId=${encodeURIComponent(target.recordId)}`
                          : `/admin?tab=pages&studioSubTab=custom-types&typeKey=${encodeURIComponent(target.contentType)}&editEntryId=${encodeURIComponent(target.recordId)}`
                      }
                      className="p-3.5 rounded-xl bg-[#000000] text-[#D5F36A] flex items-center justify-between font-bold"
                    >
                      <span className="flex items-center gap-2">
                        <Database className="w-4 h-4" />
                        <span>Edit “{target.title}” Content (Form CMS)</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`/admin?tab=pages&editRecordType=${encodeURIComponent(target.contentType)}&editRecordId=${encodeURIComponent(target.recordId)}`}
                      className="p-3.5 rounded-xl border border-black/15 hover:border-black flex items-center justify-between font-semibold"
                    >
                      <span>Open Record Custom Layout in Studio</span>
                      <Wand2 className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={4}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/20 text-sm text-black focus:outline-none focus:border-black"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <a
                      href={
                        target.kind === "record-field" && context.editTargets.editContentUrl
                          ? context.editTargets.editContentUrl
                          : context.editTargets.editPageUrl
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold underline text-black"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Open Full Editor</span>
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTarget(null)}
                        className="px-4 py-2 rounded-xl border border-black/15 font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveInline}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#000000] text-[#D5F36A] font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{saving ? "Saving..." : "Save Live"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
