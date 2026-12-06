"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileEdit,
  Plus,
  Trash2,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { parseJson } from "@/lib/json";

export interface DynamicTypeRow {
  id: string;
  key: string;
  singularName: string;
  pluralName: string;
  description: string;
  hasArchive: boolean;
  archiveSlug: string;
  singleSlugPrefix: string;
  supportsVisualBuilder: boolean;
  fieldsSchemaJson: string;
  defaultTemplateId: string;
  isSystem: boolean;
}

export interface DynamicEntryRow {
  id: string;
  typeKey: string;
  title: string;
  slug: string;
  summary: string;
  dataJson: string;
  featuredImage: string;
  useCustomLayout: boolean;
  status: string;
  updatedAt?: string;
}

export function CustomContentTypesPanel({
  dynamicTypes,
  dynamicEntries,
  canManageTypes = true,
  canEditContent = true,
  initialTypeKey,
  initialEditEntryId,
  onOpenRecordBuilder,
  onRefresh,
}: {
  dynamicTypes: DynamicTypeRow[];
  dynamicEntries: DynamicEntryRow[];
  canManageTypes?: boolean;
  canEditContent?: boolean;
  initialTypeKey?: string;
  initialEditEntryId?: string;
  onOpenRecordBuilder: (contentType: string, recordId: string, title: string) => void;
  onRefresh: () => Promise<void>;
}) {
  const [selectedKey, setSelectedKey] = useState<string>(
    initialTypeKey || dynamicTypes[0]?.key || ""
  );
  const [singularName, setSingularName] = useState("");
  const [pluralName, setPluralName] = useState("");
  const [typeDesc, setTypeDesc] = useState("");
  const [creatingType, setCreatingType] = useState(false);

  const [entryTitle, setEntryTitle] = useState("");
  const [entrySummary, setEntrySummary] = useState("");
  const [entryImage, setEntryImage] = useState("/images/work/velora-beauty.svg");
  const [editingEntry, setEditingEntry] = useState<DynamicEntryRow | null>(() =>
    initialEditEntryId
      ? dynamicEntries.find((e) => e.id === initialEditEntryId) || null
      : null
  );
  const [customFieldsState, setCustomFieldsState] = useState<Record<string, string>>({});
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState<string | undefined>(undefined);
  const [conflictRecord, setConflictRecord] = useState<DynamicEntryRow | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activeType = useMemo(
    () => dynamicTypes.find((t) => t.key === selectedKey) || dynamicTypes[0] || null,
    [dynamicTypes, selectedKey]
  );

  const typeFields = useMemo(() => {
    if (!activeType) return [];
    return parseJson<
      Array<{ key: string; label: string; type: string }>
    >(activeType.fieldsSchemaJson, []);
  }, [activeType]);

  const entriesForType = useMemo(
    () =>
      activeType
        ? dynamicEntries.filter((e) => e.typeKey === activeType.key)
        : [],
    [activeType, dynamicEntries]
  );

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singularName.trim() || !pluralName.trim() || creatingType) return;
    setCreatingType(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/dynamic-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          singularName: singularName.trim(),
          pluralName: pluralName.trim(),
          description: typeDesc.trim(),
          hasArchive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed creating content type.");
        return;
      }
      setSingularName("");
      setPluralName("");
      setTypeDesc("");
      setSelectedKey(json.dynamicType.key);
      setNotice(`Created "${json.dynamicType.pluralName}" + live collection route /collections/${json.dynamicType.key}.`);
      await onRefresh();
    } catch {
      setError("Network error while creating custom content type.");
    } finally {
      setCreatingType(false);
    }
  };

  const loadEntryIntoForm = (entry: DynamicEntryRow) => {
    setEditingEntry(entry);
    setEntryTitle(entry.title);
    setEntrySummary(entry.summary);
    setEntryImage(entry.featuredImage || "");
    setExpectedUpdatedAt(entry.updatedAt);
    setConflictRecord(null);
    const parsedData = parseJson<Record<string, unknown>>(entry.dataJson, {});
    const nextMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsedData)) {
      nextMap[k] = String(v ?? "");
    }
    setCustomFieldsState(nextMap);
  };

  const clearEntryForm = () => {
    setEditingEntry(null);
    setEntryTitle("");
    setEntrySummary("");
    setEntryImage("/images/work/velora-beauty.svg");
    setCustomFieldsState({});
    setExpectedUpdatedAt(undefined);
    setConflictRecord(null);
  };

  const handleSaveEntry = async (e: React.FormEvent, forceOverwrite = false) => {
    e.preventDefault();
    if (!activeType || !entryTitle.trim() || savingEntry) return;
    setSavingEntry(true);
    setError("");
    setNotice("");
    try {
      const method = editingEntry ? "PATCH" : "POST";
      const res = await fetch("/api/admin/dynamic-entries", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingEntry ? { id: editingEntry.id } : { typeKey: activeType.key }),
          title: entryTitle.trim(),
          summary: entrySummary.trim(),
          featuredImage: entryImage.trim(),
          status: "PUBLISHED",
          data: customFieldsState,
          ...(editingEntry && expectedUpdatedAt ? { expectedUpdatedAt } : {}),
          ...(forceOverwrite ? { forceOverwrite: true } : {}),
        }),
      });
      const json = await res.json();
      if (res.status === 409 && json.conflict) {
        setConflictRecord(json.latestRecord);
        setError(json.error);
        return;
      }
      if (!res.ok) {
        setError(json.error || "Failed saving entry.");
        return;
      }
      setNotice(`Saved "${json.entry.title}" cleanly.`);
      clearEntryForm();
      await onRefresh();
    } catch {
      setError("Network error while saving entry.");
    } finally {
      setSavingEntry(false);
    }
  };

  const handleDeleteEntry = async (entry: DynamicEntryRow) => {
    if (!confirm(`Delete "${entry.title}"?`)) return;
    const res = await fetch(`/api/admin/dynamic-entries?id=${encodeURIComponent(entry.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice(`Deleted "${entry.title}".`);
      if (editingEntry?.id === entry.id) clearEntryForm();
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-2xl bg-[#000000] text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#D5F36A]">
            Custom Post Types & Dynamic Collections
          </p>
          <p className="text-xs text-white/75 mt-0.5">
            Define custom website collections (e.g., Team Spotlights, Case Notes, Resources, Client Guides) with live `/collections/[type]/[slug]` URLs and Dual Mode editing.
          </p>
        </div>
      </div>

      {error ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {conflictRecord ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2">
          <p className="font-bold">Conflict Warning: Entry updated in another session</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => loadEntryIntoForm(conflictRecord)}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-bold cursor-pointer"
            >
              Reload Latest Data
            </button>
            <button
              type="button"
              onClick={(ev) => handleSaveEntry(ev, true)}
              className="px-3 py-1.5 rounded-lg bg-amber-900 text-white font-bold cursor-pointer"
            >
              Force Overwrite
            </button>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Create Custom Content Type */}
      {canManageTypes ? (
        <form
          onSubmit={handleCreateType}
          className="p-5 rounded-2xl bg-white border border-[#252525]/15 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#252525]/70 mb-1">
              Singular Name
            </label>
            <input
              required
              value={singularName}
              onChange={(e) => setSingularName(e.target.value)}
              placeholder="e.g. Resource Guide"
              className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#252525]/70 mb-1">
              Plural Name
            </label>
            <input
              required
              value={pluralName}
              onChange={(e) => setPluralName(e.target.value)}
              placeholder="e.g. Resource Guides"
              className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#252525]/70 mb-1">
              Description
            </label>
            <input
              value={typeDesc}
              onChange={(e) => setTypeDesc(e.target.value)}
              placeholder="Collection purpose..."
              className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creatingType}
              className="w-full px-4 py-2.5 rounded-xl bg-[#000000] text-[#D5F36A] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingType ? "..." : "Create Type"}</span>
            </button>
          </div>
        </form>
      ) : null}

      {/* Type Switcher */}
      {dynamicTypes.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#252525]/15 text-center text-sm text-[#252525]/70">
          No custom content types created yet. Create one above to provision `/collections/[type]` & dynamic visual templates.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {dynamicTypes.map((dt) => (
              <button
                key={dt.id}
                type="button"
                onClick={() => {
                  setSelectedKey(dt.key);
                  clearEntryForm();
                }}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer",
                  activeType?.key === dt.key
                    ? "bg-[#000000] text-[#D5F36A]"
                    : "bg-white border border-[#252525]/15 text-[#252525]"
                )}
              >
                <Database className="w-3.5 h-3.5" />
                <span>{dt.pluralName}</span>
                <span className="opacity-70">
                  ({dynamicEntries.filter((e) => e.typeKey === dt.key).length})
                </span>
              </button>
            ))}
          </div>

          {activeType ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Entry Form (Mode B) */}
              {canEditContent ? (
                <form
                  onSubmit={(e) => handleSaveEntry(e, false)}
                  className="lg:col-span-5 p-5 rounded-2xl bg-white border border-[#252525]/15 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-bold text-[#000000]">
                      {editingEntry
                        ? `Edit ${activeType.singularName} (Mode B)`
                        : `New ${activeType.singularName}`}
                    </h4>
                    <a
                      href={`/collections/${activeType.key}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-black underline inline-flex items-center gap-1"
                    >
                      <span>Archive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#252525]/70 mb-1">
                      Title *
                    </label>
                    <input
                      required
                      value={entryTitle}
                      onChange={(e) => setEntryTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#252525]/70 mb-1">
                      Summary
                    </label>
                    <textarea
                      rows={3}
                      value={entrySummary}
                      onChange={(e) => setEntrySummary(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#252525]/70 mb-1">
                      Featured Image URL
                    </label>
                    <input
                      value={entryImage}
                      onChange={(e) => setEntryImage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
                    />
                  </div>

                  {typeFields.map((f) => (
                    <div key={f.key}>
                      <label className="block text-[11px] font-bold uppercase text-[#252525]/70 mb-1">
                        {f.label}
                      </label>
                      {f.type === "textarea" ? (
                        <textarea
                          rows={3}
                          value={customFieldsState[f.key] || ""}
                          onChange={(e) =>
                            setCustomFieldsState((p) => ({ ...p, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
                        />
                      ) : (
                        <input
                          value={customFieldsState[f.key] || ""}
                          onChange={(e) =>
                            setCustomFieldsState((p) => ({ ...p, [f.key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#252525]/15 text-sm"
                        />
                      )}
                    </div>
                  ))}

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={savingEntry}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
                    >
                      {savingEntry ? "Saving..." : editingEntry ? "Save Changes" : "Publish Entry"}
                    </button>
                    {editingEntry ? (
                      <button
                        type="button"
                        onClick={clearEntryForm}
                        className="px-4 py-2.5 rounded-xl border border-[#252525]/20 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </form>
              ) : null}

              {/* Right: Dual-Mode Entries List */}
              <div className="lg:col-span-7 space-y-3">
                {entriesForType.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white border border-[#252525]/15 text-sm text-[#252525]/65">
                    No {activeType.pluralName.toLowerCase()} yet. Use the form on the left to add one.
                  </div>
                ) : (
                  entriesForType.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded-2xl bg-white border border-[#252525]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-display font-bold text-sm text-black">
                          {entry.title}
                        </p>
                        <p className="text-xs font-mono text-[#252525]/65">
                          /collections/{entry.typeKey}/{entry.slug}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRecordBuilder(entry.typeKey, entry.id, entry.title)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#000000] text-[#D5F36A] text-[11px] font-bold cursor-pointer"
                        >
                          <Wand2 className="w-3 h-3" />
                          <span>Edit with Studio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadEntryIntoForm(entry)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#252525]/20 text-[11px] font-semibold cursor-pointer"
                        >
                          <FileEdit className="w-3 h-3" />
                          <span>Form Editor</span>
                        </button>
                        <a
                          href={`/collections/${entry.typeKey}/${entry.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-xl border border-[#252525]/20 hover:border-black"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry)}
                          className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
