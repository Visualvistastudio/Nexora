"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileArchive,
  Film,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { SafeMediaAsset } from "@/lib/media-library";

const KIND_FILTERS = [
  { id: "ALL", label: "All Media" },
  { id: "IMAGE", label: "Images" },
  { id: "VIDEO", label: "Videos" },
  { id: "ICON", label: "Icons & SVG" },
  { id: "MODEL_3D", label: "3D (.glb)" },
  { id: "DOCUMENT", label: "PDF / Docs" },
] as const;

function MediaPreviewThumb({ asset }: { asset: SafeMediaAsset }) {
  if (asset.kind === "VIDEO") {
    return (
      <div className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-1 p-2">
        <Film className="w-7 h-7 text-[#D5F36A]" />
        <span className="text-[10px] font-mono truncate max-w-full px-2">
          {asset.filename}
        </span>
      </div>
    );
  }
  if (asset.kind === "MODEL_3D" || asset.kind === "DOCUMENT") {
    return (
      <div className="w-full h-full bg-[#111216] text-white flex flex-col items-center justify-center gap-1 p-2">
        <FileArchive className="w-7 h-7 text-[#D5F36A]" />
        <span className="text-[10px] font-mono truncate max-w-full px-2">
          {asset.filename}
        </span>
      </div>
    );
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={asset.url}
      alt={asset.altText || asset.title}
      className={cn(
        "w-full h-full",
        asset.kind === "ICON" ? "object-contain p-4 bg-[#F7F5EF]" : "object-cover"
      )}
    />
  );
}

export function MediaLibraryPanel({
  onSelectUrl,
  selectionMode = false,
  allowedKinds,
  onCloseModal,
}: {
  onSelectUrl?: (url: string, asset: SafeMediaAsset) => void;
  selectionMode?: boolean;
  allowedKinds?: string[];
  onCloseModal?: () => void;
}) {
  const [assets, setAssets] = useState<SafeMediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [kindFilter, setKindFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [activeAsset, setActiveAsset] = useState<SafeMediaAsset | null>(null);

  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // External URL attach form
  const [showExternal, setShowExternal] = useState(false);
  const [extUrl, setExtUrl] = useState("");
  const [extTitle, setExtTitle] = useState("");
  const [extKind, setExtKind] = useState<"IMAGE" | "VIDEO" | "ICON" | "MODEL_3D">("IMAGE");

  // Metadata editing inside Inspector Drawer
  const [editTitle, setEditTitle] = useState("");
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  const fetchFilteredAssets = useCallback(async () => {
    const qs = new URLSearchParams();
    if (kindFilter !== "ALL") qs.set("kind", kindFilter);
    if (query.trim()) qs.set("q", query.trim());
    const res = await fetch(`/api/admin/media?${qs.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(json.assets)) {
      return allowedKinds?.length
        ? (json.assets as SafeMediaAsset[]).filter((a) =>
            allowedKinds.includes(a.kind)
          )
        : (json.assets as SafeMediaAsset[]);
    }
    return null;
  }, [kindFilter, query, allowedKinds]);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const next = await fetchFilteredAssets();
      if (next) setAssets(next);
    } catch {
      setError("Failed loading Media Library.");
    } finally {
      setLoading(false);
    }
  }, [fetchFilteredAssets]);

  useEffect(() => {
    let active = true;
    fetchFilteredAssets()
      .then((next) => {
        if (active && next) setAssets(next);
      })
      .catch(() => {
        if (active) setError("Failed loading Media Library.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchFilteredAssets]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError("");
    setNotice("");
    let uploadedFirst: SafeMediaAsset | null = null;
    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(json.error || `Failed uploading "${file.name}".`);
        } else if (json.asset && !uploadedFirst) {
          uploadedFirst = json.asset as SafeMediaAsset;
        }
      }
      await loadAssets();
      if (uploadedFirst) {
        setActiveAsset(uploadedFirst);
        setEditTitle(uploadedFirst.title);
        setEditAlt(uploadedFirst.altText);
        setEditCaption(uploadedFirst.caption);
        setNotice(`Uploaded "${uploadedFirst.title}" cleanly to Media Library.`);
        if (selectionMode && onSelectUrl && fileList.length === 1) {
          onSelectUrl(uploadedFirst.url, uploadedFirst);
          onCloseModal?.();
        }
      }
    } finally {
      setUploading(false);
    }
  };

  const handleAddExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extUrl.trim() || !extTitle.trim()) return;
    setUploading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: extTitle.trim(),
          url: extUrl.trim(),
          kind: extKind,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not add URL asset.");
        return;
      }
      setExtUrl("");
      setExtTitle("");
      setShowExternal(false);
      setNotice("External media URL added cleanly to File Manager.");
      await loadAssets();
    } finally {
      setUploading(false);
    }
  };

  const selectAssetForDetails = (asset: SafeMediaAsset) => {
    setActiveAsset(asset);
    setEditTitle(asset.title);
    setEditAlt(asset.altText);
    setEditCaption(asset.caption);
  };

  const handleSaveMeta = async () => {
    if (!activeAsset) return;
    setSavingMeta(true);
    setError("");
    try {
      const res = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeAsset.id,
          title: editTitle,
          altText: editAlt,
          caption: editCaption,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not update media details.");
        return;
      }
      setActiveAsset(json.asset);
      setNotice("Media metadata saved.");
      await loadAssets();
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDeleteAsset = async (asset: SafeMediaAsset) => {
    if (!confirm(`Delete "${asset.title}" from Media Library?`)) return;
    const res = await fetch(`/api/admin/media?id=${encodeURIComponent(asset.id)}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Could not delete asset.");
      return;
    }
    if (activeAsset?.id === asset.id) setActiveAsset(null);
    setNotice(`Deleted "${asset.title}".`);
    await loadAssets();
  };

  return (
    <div className="space-y-5">
      {error ? (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Top Upload Dropzone + Actions */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleUploadFiles(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-2xl border-2 border-dashed p-5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4",
          dragActive
            ? "border-[#000000] bg-[#D5F36A]/20"
            : "border-[#252525]/25 bg-white"
        )}
      >
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-black flex items-center gap-2">
            <Layers className="w-4 h-4" />
            <span>WordPress-Style Media Library &amp; File Manager</span>
          </h3>
          <p className="text-xs text-[#252525]/70">
            Drop or upload images, videos (.mp4/.webm), SVG/PNG icons, or 3D (.glb) files cleanly from your computer (up to 12 MB each). Every upload is stored centrally and usable across backgrounds, widgets, and cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer hover:bg-[#1A1A1A]">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? "Uploading..." : "Upload from Desktop"}</span>
            <input
              type="file"
              multiple
              accept="image/*,video/*,.svg,.ico,.glb,.gltf,.pdf"
              className="hidden"
              onChange={(e) => void handleUploadFiles(e.target.files)}
            />
          </label>
          <button
            type="button"
            onClick={() => setShowExternal((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-black/20 text-xs font-bold hover:border-black cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Add External Link</span>
          </button>
        </div>
      </div>

      {showExternal ? (
        <form
          onSubmit={handleAddExternalUrl}
          className="rounded-2xl border border-black/15 bg-[#F7F5EF] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[10px] font-bold uppercase mb-1">Title</label>
            <input
              required
              value={extTitle}
              onChange={(e) => setExtTitle(e.target.value)}
              placeholder="Hero Backdrop Video"
              className="w-full px-3 py-2 rounded-xl border border-black/20 bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase mb-1">URL</label>
            <input
              required
              value={extUrl}
              onChange={(e) => setExtUrl(e.target.value)}
              placeholder="https://... or /images/..."
              className="w-full px-3 py-2 rounded-xl border border-black/20 bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase mb-1">Type</label>
            <select
              value={extKind}
              onChange={(e) =>
                setExtKind(e.target.value as "IMAGE" | "VIDEO" | "ICON" | "MODEL_3D")
              }
              className="w-full px-3 py-2 rounded-xl border border-black/20 bg-white text-xs"
            >
              <option value="IMAGE">Image</option>
              <option value="VIDEO">Video</option>
              <option value="ICON">Icon / SVG</option>
              <option value="MODEL_3D">3D Model</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save to Library</span>
          </button>
        </form>
      ) : null}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {KIND_FILTERS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKindFilter(k.id)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer",
                kindFilter === k.id
                  ? "bg-black text-[#D5F36A]"
                  : "bg-white border border-black/15 text-[#252525]"
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#252525]/50 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files, icons, videos..."
            className="pl-8 pr-3 py-2 rounded-xl border border-black/20 bg-white text-xs w-60"
          />
        </div>
      </div>

      {/* Main Split Grid + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="p-8 rounded-2xl bg-white border border-black/15 text-center text-xs text-[#252525]/60">
              Loading Media Library...
            </div>
          ) : assets.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white border border-black/15 text-center space-y-2">
              <ImageIcon className="w-8 h-8 mx-auto text-[#252525]/40" />
              <p className="text-sm font-bold text-black">No media files match your filter</p>
              <p className="text-xs text-[#252525]/65">
                Upload images, videos, or icons from your computer above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {assets.map((asset) => {
                const isSelected = activeAsset?.id === asset.id;
                return (
                  <div
                    key={asset.id}
                    onClick={() => {
                      selectAssetForDetails(asset);
                    }}
                    className={cn(
                      "group rounded-2xl border bg-white overflow-hidden cursor-pointer transition-all",
                      isSelected
                        ? "border-black ring-2 ring-[#D5F36A]"
                        : "border-black/15 hover:border-black"
                    )}
                  >
                    <div className="aspect-square relative overflow-hidden bg-[#F7F5EF]">
                      <MediaPreviewThumb asset={asset} />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-[#D5F36A] text-[9px] font-bold uppercase">
                        {asset.kind}
                      </span>
                    </div>
                    <div className="p-2.5 space-y-1.5">
                      <p className="font-bold text-xs text-black truncate">
                        {asset.title}
                      </p>
                      <div className="flex items-center justify-between gap-1 text-[10px] text-[#252525]/60">
                        <span>{asset.source === "WEBSITE" ? "Website" : "Uploaded"}</span>
                        {selectionMode && onSelectUrl ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectUrl(asset.url, asset);
                              onCloseModal?.();
                            }}
                            className="px-2 py-0.5 rounded-full bg-black text-[#D5F36A] font-bold cursor-pointer"
                          >
                            Use File
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Media Attachment Details Drawer */}
        <div className="lg:col-span-4">
          {activeAsset ? (
            <div className="rounded-2xl border border-black/15 bg-white p-5 space-y-4 sticky top-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-black">
                  Attachment Details
                </p>
                {selectionMode && onSelectUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectUrl(activeAsset.url, activeAsset);
                      onCloseModal?.();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Insert Into Studio</span>
                  </button>
                ) : null}
              </div>

              <div className="aspect-video rounded-xl overflow-hidden border border-black/10 bg-[#F7F5EF]">
                <MediaPreviewThumb asset={activeAsset} />
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1">
                    Title
                  </label>
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-black/20"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1">
                    Alt Text (Accessibility &amp; SEO)
                  </label>
                  <input
                    value={editAlt}
                    onChange={(e) => setEditAlt(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-black/20"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1">
                    File URL
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      readOnly
                      value={activeAsset.url}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-black/15 bg-[#F7F5EF] font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(activeAsset.url);
                        setNotice("Copied media URL to clipboard.");
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-black/20 hover:border-black cursor-pointer"
                      title="Copy URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={savingMeta}
                    onClick={handleSaveMeta}
                    className="px-4 py-2 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
                  >
                    {savingMeta ? "Saving..." : "Save Details"}
                  </button>
                  {activeAsset.source !== "WEBSITE" ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteAsset(activeAsset)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-black/15 bg-[#F7F5EF] p-6 text-center text-xs text-[#252525]/70">
              Click any media file to inspect details, copy its URL, or insert it into a section or card.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MediaLibraryModal({
  open,
  title = "Select or Upload Media",
  allowedKinds,
  onSelect,
  onClose,
}: {
  open: boolean;
  title?: string;
  allowedKinds?: string[];
  onSelect: (url: string, asset: SafeMediaAsset) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm p-4 sm:p-6 flex items-center justify-center overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[90vh] rounded-3xl bg-[#F7F5EF] border border-black/20 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-black text-white flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#D5F36A]">
              WordPress-Style File Manager
            </p>
            <h3 className="font-display text-lg font-bold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">
          <MediaLibraryPanel
            selectionMode
            allowedKinds={allowedKinds}
            onSelectUrl={(url, asset) => {
              onSelect(url, asset);
              onClose();
            }}
            onCloseModal={onClose}
          />
        </div>
      </div>
    </div>
  );
}
