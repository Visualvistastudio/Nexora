"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Wand2,
  CheckCircle2,
  AlertCircle,
  Save,
  ArrowLeft,
  Package,
} from "lucide-react";
import { parseJson } from "@/lib/json";
import { createStudioNode } from "@/lib/studio/registry";
import {
  findNodeById,
  findNodePath,
  findParentNode,
  makeNodeId,
  updateNode,
} from "@/lib/studio/tree";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";
import { NodeInspector } from "@/components/admin/studio/NodeInspector";
import type {
  BuilderComponentExposedProp,
  BuilderComponentRecord,
  BuilderComponentVariant,
} from "@/lib/studio/theme-types";
import type { StudioInspectorTab, StudioNode } from "@/lib/studio/types";

export interface RawComponentRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  masterNodeJson: string;
  exposedPropsJson: string;
  variantsJson: string;
  status: string;
  updatedAt?: string;
}

export function toParsedComponent(row: RawComponentRow): BuilderComponentRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    description: row.description,
    masterNode: parseJson<StudioNode>(
      row.masterNodeJson,
      createStudioNode("card", row.name)
    ),
    exposedProps: parseJson<BuilderComponentExposedProp[]>(row.exposedPropsJson, []),
    variants: parseJson<BuilderComponentVariant[]>(row.variantsJson, []),
    status: row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
  };
}

export function ComponentsManagerPanel({
  components,
  editingComponentId,
  onSelectEditComponent,
  onRefresh,
}: {
  components: RawComponentRow[];
  editingComponentId: string | null;
  onSelectEditComponent: (id: string | null) => void;
  onRefresh: () => Promise<void>;
}) {
  const parsedList = useMemo(
    () => components.map(toParsedComponent),
    [components]
  );

  const activeMaster = useMemo(
    () => parsedList.find((c) => c.id === editingComponentId) || null,
    [parsedList, editingComponentId]
  );

  const [loadedId, setLoadedId] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [categoryDraft, setCategoryDraft] = useState("Cards");
  const [masterNode, setMasterNode] = useState<StudioNode | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<StudioInspectorTab>("style");
  const [variants, setVariants] = useState<BuilderComponentVariant[]>([]);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  if (activeMaster && activeMaster.id !== loadedId) {
    setLoadedId(activeMaster.id);
    setNameDraft(activeMaster.name);
    setCategoryDraft(activeMaster.category);
    setMasterNode(JSON.parse(JSON.stringify(activeMaster.masterNode)) as StudioNode);
    setSelectedChildId(activeMaster.masterNode.id);
    setVariants(activeMaster.variants || []);
  }

  const handleCreateComponent = async () => {
    const name = window.prompt(
      "New Reusable Master Component Name:",
      "Service Highlight Card"
    );
    if (!name?.trim()) return;
    setError("");
    setNotice("");
    try {
      const starter = createStudioNode("card", name.trim());
      const res = await fetch("/api/admin/components", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          category: "Cards",
          description: "Reusable Studio master component.",
          masterNode: starter,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create component.");
        return;
      }
      await onRefresh();
      if (data?.component?.id) {
        setLoadedId("");
        onSelectEditComponent(data.component.id);
      }
      setNotice(`Created Master Component "${name.trim()}".`);
    } catch {
      setError("Network error creating component.");
    }
  };

  const handleSaveMaster = async () => {
    if (!activeMaster || !masterNode || saving) return;
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/components", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeMaster.id,
          name: nameDraft.trim() || activeMaster.name,
          category: categoryDraft,
          masterNode,
          variants,
          status: "PUBLISHED",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed updating master component.");
        return;
      }
      await onRefresh();
      setNotice(
        `Saved Master "${nameDraft}". All linked component instances across your pages have synced.`
      );
    } catch {
      setError("Network error updating component.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComponent = async (comp: BuilderComponentRecord) => {
    if (!window.confirm(`Delete Master Component "${comp.name}"?`)) return;
    await fetch(
      `/api/admin/components?id=${encodeURIComponent(comp.id)}`,
      { method: "DELETE" }
    );
    await onRefresh();
    if (editingComponentId === comp.id) {
      setLoadedId("");
      onSelectEditComponent(null);
    }
  };

  const handleUploadFile = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    return res.ok && data?.url ? String(data.url) : null;
  };

  // Master Component Full Editor Mode
  if (activeMaster && masterNode) {
    const selectedNode =
      (selectedChildId ? findNodeById([masterNode], selectedChildId) : null) ||
      masterNode;
    const breadcrumb = findNodePath([masterNode], selectedNode.id);

    return (
      <div className="space-y-4">
        <div className="bg-[#000000] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setLoadedId("");
                onSelectEditComponent(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold hover:border-[#D5F36A] hover:text-[#D5F36A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Components Library
            </button>
            <span className="px-2.5 py-0.5 rounded bg-[#D5F36A] text-[#000000] text-[10px] font-extrabold uppercase">
              Master Component Editor
            </span>
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="px-2.5 py-1 rounded bg-white/10 border border-white/20 text-sm font-bold text-white"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveMaster}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#D5F36A] text-[#000000] text-xs font-bold hover:bg-white cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving ? "Propagating..." : "Save Master & Propagate to Instances"}
            </span>
          </button>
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#252525]/15 p-4 max-h-[75vh] overflow-y-auto space-y-4">
            <NodeInspector
              node={selectedNode}
              parentNode={findParentNode([masterNode], selectedNode.id)}
              breadcrumb={breadcrumb}
              viewport="desktop"
              subTab={subTab}
              onChangeSubTab={setSubTab}
              onSelectNode={(id) => setSelectedChildId(id)}
              onUpdateNode={(updater) => {
                const next = updateNode([masterNode], selectedNode.id, updater);
                if (next[0]) setMasterNode(next[0]);
              }}
              onCopyStyle={() => undefined}
              onPasteStyle={() => undefined}
              hasCopiedStyle={false}
              onUploadFile={handleUploadFile}
            />

            <div className="pt-3 border-t border-[#252525]/15 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
                  Component Variants ({variants.length})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setVariants([
                      ...variants,
                      {
                        id: makeNodeId("var"),
                        name: `Variant ${variants.length + 1}`,
                        rootStyleOverrides: {
                          backgroundMode: "solid",
                          backgroundColor: "#F7F5EF",
                        },
                      },
                    ])
                  }
                  className="text-[11px] font-bold text-[#000000] hover:underline cursor-pointer"
                >
                  + Add Variant
                </button>
              </div>
              {variants.map((v, idx) => (
                <div
                  key={v.id}
                  className="p-2.5 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 flex items-center gap-2 text-xs"
                >
                  <input
                    value={v.name}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, name: e.target.value };
                      setVariants(next);
                    }}
                    className="px-2 py-1 rounded border border-[#252525]/20 bg-white flex-1"
                  />
                  <input
                    value={v.rootStyleOverrides.backgroundColor || ""}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = {
                        ...v,
                        rootStyleOverrides: {
                          ...v.rootStyleOverrides,
                          backgroundMode: "solid",
                          backgroundColor: e.target.value,
                        },
                      };
                      setVariants(next);
                    }}
                    placeholder="#BG"
                    className="w-20 px-2 py-1 rounded border border-[#252525]/20 bg-white font-mono"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#232323] rounded-2xl p-8 flex flex-col items-center justify-center min-h-[420px]">
            <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl p-6">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#252525]/55 mb-3">
                Click any nested element inside the Master to customize styles or children
              </p>
              <StudioPageRenderer
                document={{
                  version: 2,
                  root: [
                    {
                      id: "master-preview-sec",
                      type: "section",
                      name: "Master Wrapper",
                      content: { maxWidth: "full", paddingY: "compact" },
                      styles: { backgroundMode: "solid", backgroundColor: "#F7F5EF" },
                      children: [masterNode],
                    },
                  ],
                }}
                interactive={{
                  viewport: "desktop",
                  selectedNodeId: selectedNode.id,
                  parentMap: new Map(),
                  onSelectNode: (id) => {
                    if (id !== "master-preview-sec") setSelectedChildId(id);
                  },
                  onStepMoveNode: () => undefined,
                  onDuplicateNode: () => undefined,
                  onDeleteNode: () => undefined,
                  onDropPayload: () => undefined,
                  onRequestAddInContainer: () => undefined,
                  onInlineUpdateText: (id, field, value) => {
                    const next = updateNode([masterNode], id, (prev) => ({
                      ...prev,
                      content: { ...(prev.content || {}), [field]: value },
                    }));
                    if (next[0]) setMasterNode(next[0]);
                  },
                  onContextMenuNode: () => undefined,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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

      <div className="bg-white rounded-2xl border border-[#252525]/15 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#000000] flex items-center gap-2">
            <Package className="w-5 h-5" />
            <span>Reusable Master Components ({parsedList.length})</span>
          </h3>
          <p className="text-xs text-[#252525]/65 mt-0.5">
            Create master cards or blocks once, reuse linked instances across pages, and push design updates globally from one source.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateComponent}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Master Component</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {parsedList.map((comp) => (
          <div
            key={comp.id}
            className="bg-white rounded-2xl border border-[#252525]/15 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#D5F36A] text-[#000000] text-[10px] font-bold uppercase">
                  {comp.category}
                </span>
                <span className="text-[10px] font-semibold text-[#252525]/60">
                  {comp.exposedProps.length} exposed props · {comp.variants.length} variants
                </span>
              </div>
              <h4 className="font-display font-bold text-base text-[#000000]">
                {comp.name}
              </h4>
              <p className="text-xs text-[#252525]/70">{comp.description}</p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#252525]/10">
              <button
                type="button"
                onClick={() => {
                  setLoadedId("");
                  onSelectEditComponent(comp.id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" /> Edit Master
              </button>
              <button
                type="button"
                onClick={() => handleDeleteComponent(comp)}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                title="Delete component"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
