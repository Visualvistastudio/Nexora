"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { parseJson } from "@/lib/json";
import type { StudioDocument } from "@/lib/studio/types";

export interface DesignTokensPayload {
  id?: string;
  colors: Record<string, string>;
  typography: {
    displayFont?: string;
    bodyFont?: string;
    accentFont?: string;
    baseSizePx?: number;
    headingWeight?: string;
  };
  buttons: {
    borderRadiusPx?: number;
    paddingX?: number;
    paddingY?: number;
  };
  radii: {
    cardRadiusPx?: number;
    inputRadiusPx?: number;
  };
  spacing: {
    containerMaxWidthPx?: number;
    sectionPaddingYPx?: number;
  };
  customCss?: string;
  customJs?: string;
}

export interface BuilderPopupRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  triggerJson: string;
  conditionsJson: string;
  documentJson: string;
  pageCss?: string;
  updatedAt?: string;
}

export const DEFAULT_DESIGN_TOKENS_CLIENT: DesignTokensPayload = {
  colors: {
    brandBlack: "#000000",
    brandCharcoal: "#252525",
    brandLime: "#D5F36A",
    brandPeach: "#E7A17B",
    brandIvory: "#F7F5EF",
    surfaceWhite: "#FFFFFF",
  },
  typography: {
    displayFont: "Archivo",
    bodyFont: "Instrument Sans",
    accentFont: "Caveat",
    baseSizePx: 16,
    headingWeight: "700",
  },
  buttons: {
    borderRadiusPx: 9999,
    paddingX: 24,
    paddingY: 12,
  },
  radii: {
    cardRadiusPx: 20,
    inputRadiusPx: 12,
  },
  spacing: {
    containerMaxWidthPx: 1280,
    sectionPaddingYPx: 80,
  },
  customCss: "",
  customJs: "",
};

export function GlobalDesignTokensPanel({
  initialTokens,
  canEditCode = true,
  onRefresh,
}: {
  initialTokens?: Partial<DesignTokensPayload>;
  canEditCode?: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<DesignTokensPayload>(() => ({
    colors: { ...DEFAULT_DESIGN_TOKENS_CLIENT.colors, ...(initialTokens?.colors || {}) },
    typography: {
      ...DEFAULT_DESIGN_TOKENS_CLIENT.typography,
      ...(initialTokens?.typography || {}),
    },
    buttons: { ...DEFAULT_DESIGN_TOKENS_CLIENT.buttons, ...(initialTokens?.buttons || {}) },
    radii: { ...DEFAULT_DESIGN_TOKENS_CLIENT.radii, ...(initialTokens?.radii || {}) },
    spacing: { ...DEFAULT_DESIGN_TOKENS_CLIENT.spacing, ...(initialTokens?.spacing || {}) },
    customCss: initialTokens?.customCss || "",
    customJs: initialTokens?.customJs || "",
  }));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload: Record<string, unknown> = {
        colors: draft.colors,
        typography: draft.typography,
        buttons: draft.buttons,
        radii: draft.radii,
        spacing: draft.spacing,
      };
      if (canEditCode) {
        payload.customCss = draft.customCss || "";
        payload.customJs = draft.customJs || "";
      }
      const res = await fetch("/api/admin/design-tokens", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not save global design tokens.");
        return;
      }
      setNotice("Global design tokens synced across CSS custom properties and live pages.");
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {error ? (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      {notice ? (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="rounded-2xl border border-black/15 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-black flex items-center gap-2">
              <Palette className="w-5 h-5" />
              <span>Global Design System Tokens</span>
            </h3>
            <p className="text-xs text-[#252525]/70 mt-0.5">
              Changes update <code className="font-mono">--nx-*</code> CSS variables globally across Studio widgets and custom stylesheets.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Publish Design Tokens"}
          </button>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-black mb-3">
            Brand Palette
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(draft.colors).map(([key, hex]) => (
              <div
                key={key}
                className="p-3 rounded-xl border border-black/10 bg-[#F7F5EF] flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-bold text-black">{key}</p>
                  <p className="text-[10px] font-mono text-[#252525]/60">
                    --nx-{key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        colors: { ...prev.colors, [key]: e.target.value },
                      }))
                    }
                    className="w-8 h-8 rounded cursor-pointer border-0"
                  />
                  <input
                    value={hex}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        colors: { ...prev.colors, [key]: e.target.value },
                      }))
                    }
                    className="w-20 px-2 py-1 rounded border border-black/15 bg-white text-xs font-mono"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-3 border-t border-black/10">
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Display Font</label>
            <input
              value={draft.typography.displayFont || "Archivo"}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  typography: { ...p.typography, displayFont: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-black/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Base Size (px)</label>
            <input
              type="number"
              min={12}
              max={24}
              value={Number(draft.typography.baseSizePx ?? 16)}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  typography: { ...p.typography, baseSizePx: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-black/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Button Radius (px)</label>
            <input
              type="number"
              min={0}
              max={9999}
              value={Number(draft.buttons.borderRadiusPx ?? 9999)}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  buttons: { ...p.buttons, borderRadiusPx: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-black/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Card Radius (px)</label>
            <input
              type="number"
              min={0}
              max={64}
              value={Number(draft.radii.cardRadiusPx ?? 20)}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  radii: { ...p.radii, cardRadiusPx: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-black/20 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-black/15 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-display text-base font-bold text-black flex items-center gap-2">
              <Code2 className="w-4 h-4" />
              <span>Site-Wide Global Custom CSS & Custom JS</span>
            </h4>
            <p className="text-xs text-[#252525]/70">
              Runs strictly on live front-end routes (automatically skipped inside <code className="font-mono">/admin</code>).
            </p>
          </div>
          {!canEditCode ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
              Admin Role Required
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Global Custom CSS</label>
            <textarea
              rows={7}
              disabled={!canEditCode}
              value={draft.customCss || ""}
              onChange={(e) => setDraft((p) => ({ ...p, customCss: e.target.value }))}
              placeholder="/* Example: .nx-hero { letter-spacing: -0.02em; } */"
              className="w-full px-3 py-2.5 rounded-xl border border-black/20 text-xs font-mono disabled:bg-[#F7F5EF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">
              Global Custom JavaScript (Wrapped in Safe Try/Catch)
            </label>
            <textarea
              rows={7}
              disabled={!canEditCode}
              value={draft.customJs || ""}
              onChange={(e) => setDraft((p) => ({ ...p, customJs: e.target.value }))}
              placeholder="// Executed cleanly on public website routes"
              className="w-full px-3 py-2.5 rounded-xl border border-black/20 text-xs font-mono disabled:bg-[#F7F5EF]"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

export function PopupsManagerPanel({
  popups,
  onEditPopupVisual,
  onRefresh,
}: {
  popups: BuilderPopupRow[];
  onEditPopupVisual: (popup: BuilderPopupRow, doc: StudioDocument) => void;
  onRefresh: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [triggerType, setTriggerType] = useState<"delay" | "scroll" | "exit-intent" | "click">(
    "delay"
  );
  const [delaySeconds, setDelaySeconds] = useState(5);
  const [scrollPercent, setScrollPercent] = useState(50);
  const [clickSelector, setClickSelector] = useState(".open-promo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/popups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          status: "PUBLISHED",
          trigger: {
            type: triggerType,
            delaySeconds,
            scrollPercent,
            clickSelector,
            showOncePerSession: true,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Failed creating popup.");
        return;
      }
      setName("");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (p: BuilderPopupRow) => {
    setBusy(true);
    await fetch("/api/admin/popups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: p.id,
        status: p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
      }),
    });
    setBusy(false);
    await onRefresh();
  };

  const handleDelete = async (p: BuilderPopupRow) => {
    if (!confirm(`Delete popup "${p.name}"?`)) return;
    setBusy(true);
    await fetch(`/api/admin/popups?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
    setBusy(false);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {error ? (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-black/15 bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-black flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              <span>Create Popup Overlay</span>
            </h3>
            <p className="text-xs text-[#252525]/70 mt-0.5">
              Design conversion modals visually in Studio Builder and attach time, scroll, exit-intent, or click triggers.
            </p>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Popup</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Popup Name (e.g. Growth Audit Offer)"
            className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm"
          />
          <select
            value={triggerType}
            onChange={(e) =>
              setTriggerType(e.target.value as "delay" | "scroll" | "exit-intent" | "click")
            }
            className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm bg-white"
          >
            <option value="delay">Time Delay (seconds)</option>
            <option value="scroll">Scroll Depth (%)</option>
            <option value="exit-intent">Exit Intent (mouse leave top)</option>
            <option value="click">CSS Click Selector / Trigger Widget</option>
          </select>

          {triggerType === "delay" ? (
            <input
              type="number"
              min={0}
              max={120}
              value={delaySeconds}
              onChange={(e) => setDelaySeconds(Number(e.target.value))}
              placeholder="Delay seconds"
              className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm"
            />
          ) : triggerType === "scroll" ? (
            <input
              type="number"
              min={5}
              max={100}
              value={scrollPercent}
              onChange={(e) => setScrollPercent(Number(e.target.value))}
              placeholder="Scroll %"
              className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm"
            />
          ) : triggerType === "click" ? (
            <input
              value={clickSelector}
              onChange={(e) => setClickSelector(e.target.value)}
              placeholder="CSS selector e.g. .open-promo"
              className="px-3.5 py-2.5 rounded-xl border border-black/20 text-sm font-mono"
            />
          ) : (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F7F5EF] text-xs font-semibold flex items-center">
              Triggers when cursor leaves top viewport
            </div>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-black/15 bg-white overflow-hidden">
        <div className="p-4 border-b border-black/10 font-bold text-sm text-black">
          Popups & Overlays ({popups.length})
        </div>
        {popups.length === 0 ? (
          <p className="p-6 text-sm text-[#252525]/65">
            No popups created yet. Create one above to start designing overlays.
          </p>
        ) : (
          <div className="divide-y divide-black/10">
            {popups.map((p) => {
              const trigger = parseJson<{
                type?: string;
                delaySeconds?: number;
                scrollPercent?: number;
                clickSelector?: string;
              }>(p.triggerJson, {});
              const doc = parseJson<StudioDocument>(p.documentJson, { version: 2, root: [] });
              return (
                <div
                  key={p.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-black">{p.name}</span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                          p.status === "PUBLISHED"
                            ? "bg-[#D5F36A] text-black"
                            : "bg-neutral-200 text-neutral-700"
                        )}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#252525]/65 mt-0.5">
                      slug: {p.slug} · trigger: {trigger.type || "delay"}
                      {trigger.type === "delay" ? ` (${trigger.delaySeconds ?? 5}s)` : ""}
                      {trigger.type === "scroll" ? ` (${trigger.scrollPercent ?? 50}%)` : ""}
                      {trigger.type === "click" && trigger.clickSelector
                        ? ` (${trigger.clickSelector})`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditPopupVisual(p, doc)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black text-[#D5F36A] text-xs font-bold cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Edit in Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(p)}
                      disabled={busy}
                      className="px-3 py-2 rounded-xl border border-black/20 text-xs font-bold cursor-pointer"
                    >
                      {p.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      disabled={busy}
                      className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
