"use client";

import React, { useCallback, useEffect, useState } from "react";
import { History, RotateCcw, RefreshCw, AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import type { StudioDocument } from "@/lib/studio/types";

interface RevisionRecord {
  id: string;
  versionNumber: number;
  label: string;
  snapshotJson: string;
  createdByEmail: string;
  createdAt: string;
}

export function RevisionHistoryPanel({
  pageId,
  onRestored,
}: {
  pageId: string;
  onRestored: (doc: StudioDocument, message: string) => void;
}) {
  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadRevisions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/revisions?entityType=PAGE&entityId=${encodeURIComponent(pageId)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed loading revisions.");
        return;
      }
      setRevisions(Array.isArray(data.revisions) ? data.revisions : []);
    } catch {
      setError("Network error while loading revisions.");
    } finally {
      setLoading(false);
    }
  }, [pageId]);

  useEffect(() => {
    loadRevisions();
  }, [loadRevisions]);

  const handleRestore = async (rev: RevisionRecord) => {
    setRestoringId(rev.id);
    setError("");
    try {
      const res = await fetch("/api/admin/revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", revisionId: rev.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not restore revision.");
        return;
      }
      const parsed = JSON.parse(rev.snapshotJson) as StudioDocument;
      await loadRevisions();
      onRestored(
        parsed,
        `Restored v${rev.versionNumber} into draft canvas (preview or publish when ready).`
      );
    } catch {
      setError("Failed parsing or restoring snapshot.");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#000000]">
          <History className="w-3.5 h-3.5" /> Revisions &amp; Backups
        </span>
        <button
          type="button"
          onClick={loadRevisions}
          className="p-1.5 rounded-lg border border-[#252525]/15 hover:border-[#000000] cursor-pointer"
          title="Refresh revisions"
        >
          <RefreshCw className={cn("w-3 h-3", loading && "animate-spin")} />
        </button>
      </div>

      {error ? (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-[#252525]/60">Loading snapshots...</p>
      ) : revisions.length === 0 ? (
        <p className="text-xs text-[#252525]/60 p-3 rounded-xl bg-[#F7F5EF] border border-[#252525]/10">
          No saved snapshots yet. Click Publish Live or save a named snapshot to record a revision.
        </p>
      ) : (
        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
          {revisions.map((rev) => (
            <div
              key={rev.id}
              className="p-3 rounded-xl border border-[#252525]/15 bg-white space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#000000]">
                  v{rev.versionNumber} · {rev.label || "Snapshot"}
                </span>
                <button
                  type="button"
                  disabled={restoringId === rev.id}
                  onClick={() => handleRestore(rev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-[10px] font-bold hover:bg-[#1A1A1A] cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>{restoringId === rev.id ? "Restoring..." : "Restore Draft"}</span>
                </button>
              </div>
              <p className="text-[10px] text-[#252525]/65">
                {rev.createdByEmail || "Admin"} ·{" "}
                {new Date(rev.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
