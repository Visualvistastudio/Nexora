"use client";

import React, { useState } from "react";
import {
  Link2,
  Unlink2,
  AlertTriangle,
  Info,
  Monitor,
  Tablet,
  Smartphone,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  detectLayoutWarnings,
  formatCssLength,
  hasResponsiveOverride,
  parseCssLength,
} from "@/lib/studio/style-resolver";
import {
  FLEXBOX_STYLE_PRESETS,
  STRUCTURAL_FLEX_PRESETS,
  type StructuralFlexPresetId,
} from "@/lib/studio/layout-presets";
import { isContainerNodeType } from "@/lib/studio/tree";
import type {
  StudioAlignContent,
  StudioAlignItems,
  StudioAlignSelf,
  StudioBreakpoint,
  StudioCustomBreakpoint,
  StudioFlexDirection,
  StudioFlexWrap,
  StudioJustifyContent,
  StudioNode,
  StudioStyleProps,
} from "@/lib/studio/types";

interface FlexLayoutControlsProps {
  node: StudioNode;
  parentNode: StudioNode | null;
  viewport: StudioBreakpoint;
  activeCustomMaxWidthPx?: number | null;
  effectiveStyle: StudioStyleProps;
  onSetStyleProp: <K extends keyof StudioStyleProps>(
    key: K,
    value: StudioStyleProps[K]
  ) => void;
  onBatchStyleUpdate: (
    updates: Partial<StudioStyleProps>,
    responsiveUpdates?: {
      tablet?: Partial<StudioStyleProps>;
      mobile?: Partial<StudioStyleProps>;
    }
  ) => void;
  onSetContentField: (key: string, value: unknown) => void;
  onInsertPresetContainer?: (preset: StructuralFlexPresetId) => void;
  onResetViewportOverrides: () => void;
  onUpdateCustomBreakpoints: (custom: StudioCustomBreakpoint[]) => void;
  onSelectCustomBreakpointWidth?: (maxWidthPx: number | null) => void;
}

const GAP_UNITS = ["px", "rem", "em", "%"] as const;
const DIM_UNITS = ["px", "rem", "em", "%", "vw", "vh"] as const;

function IconGlyph({
  kind,
}: {
  kind:
    | "row"
    | "row-reverse"
    | "column"
    | "column-reverse"
    | "justify-start"
    | "justify-center"
    | "justify-end"
    | "justify-between"
    | "justify-around"
    | "justify-evenly"
    | "align-start"
    | "align-center"
    | "align-end"
    | "align-stretch"
    | "align-baseline"
    | "nowrap"
    | "wrap"
    | "wrap-reverse";
}) {
  switch (kind) {
    case "row":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M3 9h11M11 5.5 14.5 9 11 12.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "row-reverse":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M15 9H4M7 5.5 3.5 9 7 12.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "column":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M9 3v11M5.5 11 9 14.5 12.5 11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "column-reverse":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M9 15V4M5.5 7 9 3.5 12.5 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "justify-start":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2.5" y="2.5" width="1.5" height="13" fill="currentColor" opacity="0.5" />
          <rect x="5.5" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
          <rect x="10.5" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "justify-center":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="8.25" y="2" width="1.5" height="14" fill="currentColor" opacity="0.35" />
          <rect x="4" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
          <rect x="10.5" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "justify-end":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="14" y="2.5" width="1.5" height="13" fill="currentColor" opacity="0.5" />
          <rect x="4" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
          <rect x="9" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "justify-between":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2" y="2.5" width="1.5" height="13" fill="currentColor" opacity="0.45" />
          <rect x="14.5" y="2.5" width="1.5" height="13" fill="currentColor" opacity="0.45" />
          <rect x="4" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
          <rect x="10.5" y="4.5" width="3.5" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "justify-around":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2" y="2.5" width="1.2" height="13" fill="currentColor" opacity="0.35" />
          <rect x="14.8" y="2.5" width="1.2" height="13" fill="currentColor" opacity="0.35" />
          <rect x="4.8" y="4.5" width="3" height="9" rx="1" fill="currentColor" />
          <rect x="10.2" y="4.5" width="3" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "justify-evenly":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2" y="2.5" width="1.2" height="13" fill="currentColor" opacity="0.35" />
          <rect x="14.8" y="2.5" width="1.2" height="13" fill="currentColor" opacity="0.35" />
          <rect x="5" y="5" width="2.8" height="8" rx="1" fill="currentColor" />
          <rect x="10.2" y="5" width="2.8" height="8" rx="1" fill="currentColor" />
        </svg>
      );
    case "align-start":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2.5" y="2.5" width="13" height="1.5" fill="currentColor" opacity="0.5" />
          <rect x="4" y="5.5" width="4" height="6" rx="1" fill="currentColor" />
          <rect x="10" y="5.5" width="4" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "align-center":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2" y="8.25" width="14" height="1.5" fill="currentColor" opacity="0.35" />
          <rect x="4" y="5" width="4" height="8" rx="1" fill="currentColor" />
          <rect x="10" y="3.5" width="4" height="11" rx="1" fill="currentColor" />
        </svg>
      );
    case "align-end":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2.5" y="14" width="13" height="1.5" fill="currentColor" opacity="0.5" />
          <rect x="4" y="6.5" width="4" height="6" rx="1" fill="currentColor" />
          <rect x="10" y="3.5" width="4" height="9" rx="1" fill="currentColor" />
        </svg>
      );
    case "align-stretch":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4">
          <rect x="2.5" y="2.5" width="13" height="1.5" fill="currentColor" opacity="0.45" />
          <rect x="2.5" y="14" width="13" height="1.5" fill="currentColor" opacity="0.45" />
          <rect x="4.2" y="5" width="3.8" height="8" rx="1" fill="currentColor" />
          <rect x="10" y="5" width="3.8" height="8" rx="1" fill="currentColor" />
        </svg>
      );
    case "align-baseline":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current">
          <path d="M2.5 13h13" strokeWidth="1.4" strokeDasharray="2 1.5" opacity="0.65" />
          <text x="3.5" y="12.5" fontSize="9" fontWeight="700" fill="currentColor" stroke="none">
            A
          </text>
          <text x="10.5" y="12.5" fontSize="6" fontWeight="700" fill="currentColor" stroke="none">
            a
          </text>
        </svg>
      );
    case "nowrap":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M3 9h12M12.5 6.5 15 9l-2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "wrap":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M3 6h9a3 3 0 0 1 0 6H6M8 10 6 12l2 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "wrap-reverse":
      return (
        <svg viewBox="0 0 18 18" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.6">
          <path d="M3 12h9a3 3 0 0 0 0-6H6M8 8 6 6l2-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

function LengthStepperInput({
  label,
  value,
  units = DIM_UNITS,
  onChange,
  disabled,
  placeholder = "Auto",
  overridden,
}: {
  label: string;
  value?: string | number;
  units?: readonly string[];
  onChange: (next: string | undefined) => void;
  disabled?: boolean;
  placeholder?: string;
  overridden?: boolean;
}) {
  const { num, unit } = parseCssLength(value, units[0] || "px");
  const validNum = num !== "" && /^-?\d*\.?\d+$/.test(num);
  const stepDelta = unit === "rem" || unit === "em" ? 0.25 : 4;

  const commit = (nextNum: string, nextUnit: string) => {
    onChange(formatCssLength(nextNum, nextUnit));
  };

  return (
    <div>
      <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#252525]/70 mb-1">
        <span>{label}</span>
        {overridden ? (
          <span
            title="Overridden at this breakpoint"
            className="w-1.5 h-1.5 rounded-full bg-[#D5F36A] ring-1 ring-[#000000]"
          />
        ) : null}
      </label>
      <div className="flex items-center rounded-lg border border-[#252525]/20 bg-white overflow-hidden">
        <button
          type="button"
          disabled={disabled}
          title={`Decrease ${label}`}
          onClick={() => {
            const cur = validNum ? parseFloat(num) : 0;
            const next = Math.max(0, Number((cur - stepDelta).toFixed(2)));
            commit(String(next), unit);
          }}
          className="px-1.5 py-1 text-[11px] font-bold hover:bg-[#F7F5EF] border-r border-[#252525]/10 cursor-pointer disabled:opacity-40"
        >
          -
        </button>
        <input
          disabled={disabled}
          value={num}
          onChange={(e) => commit(e.target.value, unit)}
          placeholder={placeholder}
          aria-label={label}
          className="w-full min-w-0 px-1.5 py-1 text-xs bg-white text-[#252525] focus:outline-none text-center font-mono"
        />
        <button
          type="button"
          disabled={disabled}
          title={`Increase ${label}`}
          onClick={() => {
            const cur = validNum ? parseFloat(num) : 0;
            const next = Number((cur + stepDelta).toFixed(2));
            commit(String(next), unit);
          }}
          className="px-1.5 py-1 text-[11px] font-bold hover:bg-[#F7F5EF] border-l border-[#252525]/10 cursor-pointer disabled:opacity-40"
        >
          +
        </button>
        <select
          disabled={disabled}
          aria-label={`${label} unit`}
          value={units.includes(unit) ? unit : units[0]}
          onChange={(e) => {
            if (num) commit(num, e.target.value);
          }}
          className="px-1 py-1 text-[10px] font-bold bg-[#F7F5EF] border-l border-[#252525]/15 focus:outline-none cursor-pointer"
        >
          {units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function FlexLayoutControls({
  node,
  parentNode,
  viewport,
  activeCustomMaxWidthPx,
  effectiveStyle,
  onSetStyleProp,
  onBatchStyleUpdate,
  onSetContentField,
  onInsertPresetContainer,
  onResetViewportOverrides,
  onUpdateCustomBreakpoints,
  onSelectCustomBreakpointWidth,
}: FlexLayoutControlsProps) {
  const isContainer = isContainerNodeType(node.type);
  const parentIsContainer = parentNode
    ? isContainerNodeType(parentNode.type) &&
      (parentNode.styles?.display === "flex" ||
        parentNode.type !== "grid")
    : false;
  const isFlexContainer =
    isContainer &&
    (effectiveStyle.display === "flex" ||
      (!effectiveStyle.display &&
        (node.type === "container" ||
          node.type === "column" ||
          node.type === "card")));

  const [gapUnlinked, setGapUnlinked] = useState(() =>
    Boolean(effectiveStyle.rowGapCss || effectiveStyle.columnGapCss)
  );
  const [newBpLabel, setNewBpLabel] = useState("");
  const [newBpWidth, setNewBpWidth] = useState("480");

  const activeDir: StudioFlexDirection =
    effectiveStyle.flexDirection || "column";
  const isRowAxis = activeDir === "row" || activeDir === "row-reverse";
  const isReversedAxis =
    activeDir === "row-reverse" || activeDir === "column-reverse";
  const activeWrap: StudioFlexWrap = effectiveStyle.flexWrap || "nowrap";

  const warnings = detectLayoutWarnings(node, effectiveStyle);
  const customBreakpoints = node.responsive?.custom || [];
  const labelCls =
    "flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1";
  const inputCls =
    "w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 text-xs bg-white text-[#252525] focus:outline-none focus:border-[#000000] disabled:opacity-50";

  const overrideDot = (key: keyof StudioStyleProps) =>
    hasResponsiveOverride(node, viewport, key, activeCustomMaxWidthPx) ? (
      <span
        title="Custom responsive override active"
        className="w-1.5 h-1.5 rounded-full bg-[#D5F36A] ring-1 ring-[#000000]"
      />
    ) : null;

  const unifiedGapValue =
    effectiveStyle.gapCss ??
    (typeof effectiveStyle.gap === "number" ? `${effectiveStyle.gap}px` : "");

  return (
    <div className="space-y-4">
      {/* Active Responsive Breakpoint Banner */}
      <div className="p-2.5 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#000000]">
            {viewport === "desktop" ? (
              <Monitor className="w-3.5 h-3.5" />
            ) : viewport === "tablet" ? (
              <Tablet className="w-3.5 h-3.5" />
            ) : (
              <Smartphone className="w-3.5 h-3.5" />
            )}
            <span>
              {activeCustomMaxWidthPx
                ? `Custom <=${activeCustomMaxWidthPx}px`
                : `Layout: ${viewport.toUpperCase()}`}
            </span>
          </span>
          {viewport !== "desktop" || activeCustomMaxWidthPx ? (
            <button
              type="button"
              onClick={onResetViewportOverrides}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          ) : null}
        </div>

        {/* Custom Breakpoints Bar */}
        <div className="pt-1 border-t border-[#252525]/10 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#252525]/70 font-semibold">
            <span>Custom Breakpoints ({customBreakpoints.length})</span>
            {activeCustomMaxWidthPx && onSelectCustomBreakpointWidth ? (
              <button
                type="button"
                onClick={() => onSelectCustomBreakpointWidth(null)}
                className="text-[10px] text-[#000000] underline cursor-pointer"
              >
                Exit custom preview
              </button>
            ) : null}
          </div>
          {customBreakpoints.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {customBreakpoints.map((bp) => (
                <div
                  key={bp.id}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
                    activeCustomMaxWidthPx === bp.maxWidthPx
                      ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                      : "bg-white text-[#252525] border-[#252525]/20"
                  )}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onSelectCustomBreakpointWidth?.(
                        activeCustomMaxWidthPx === bp.maxWidthPx
                          ? null
                          : bp.maxWidthPx
                      )
                    }
                    className="cursor-pointer"
                  >
                    {bp.label} ({bp.maxWidthPx}px)
                  </button>
                  <button
                    type="button"
                    title="Delete custom breakpoint"
                    onClick={() => {
                      if (activeCustomMaxWidthPx === bp.maxWidthPx) {
                        onSelectCustomBreakpointWidth?.(null);
                      }
                      onUpdateCustomBreakpoints(
                        customBreakpoints.filter((x) => x.id !== bp.id)
                      );
                    }}
                    className="hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          <div className="flex gap-1">
            <input
              value={newBpLabel}
              onChange={(e) => setNewBpLabel(e.target.value)}
              placeholder="Label (e.g. Small)"
              className="flex-1 min-w-0 px-2 py-1 rounded border border-[#252525]/20 bg-white text-[10px]"
            />
            <input
              type="number"
              min={280}
              max={1920}
              value={newBpWidth}
              onChange={(e) => setNewBpWidth(e.target.value)}
              placeholder="px"
              className="w-16 px-2 py-1 rounded border border-[#252525]/20 bg-white text-[10px] font-mono"
            />
            <button
              type="button"
              disabled={Boolean(node.locked)}
              onClick={() => {
                const maxW = Math.max(280, Math.min(2560, Number(newBpWidth) || 480));
                const label = newBpLabel.trim() || `${maxW}px`;
                const next: StudioCustomBreakpoint = {
                  id: `bp-${Date.now().toString(36)}`,
                  label,
                  maxWidthPx: maxW,
                  styles: {},
                };
                onUpdateCustomBreakpoints([...customBreakpoints, next]);
                onSelectCustomBreakpointWidth?.(maxW);
                setNewBpLabel("");
              }}
              className="px-2 py-1 rounded bg-[#000000] text-[#D5F36A] text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
        </div>
      </div>

      {/* SECTION / CONTAINER FLEXBOX SETTINGS */}
      {isContainer ? (
        <div className="space-y-4">
          {/* Layout Mode & Quick Style Presets */}
          <div className="space-y-2">
            <label className={labelCls}>
              <span>Container Layout Mode</span>
              {overrideDot("display")}
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: "flex", label: "Flexbox" },
                  { id: "grid", label: "CSS Grid" },
                  { id: "block", label: "Block Flow" },
                ] as const
              ).map((m) => {
                const isSelectedMode =
                  (effectiveStyle.display ||
                    (node.type === "grid"
                      ? "grid"
                      : node.type === "section"
                      ? "block"
                      : "flex")) === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() => {
                      if (m.id === "flex" && !effectiveStyle.flexDirection) {
                        onBatchStyleUpdate({
                          display: "flex",
                          flexDirection: "column",
                          gapCss: effectiveStyle.gapCss || "16px",
                        });
                      } else {
                        onSetStyleProp("display", m.id);
                      }
                    }}
                    className={cn(
                      "py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-40",
                      isSelectedMode
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-white border-[#252525]/20 text-[#252525] hover:border-[#000000]"
                    )}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {isFlexContainer ? (
            <>
              {/* Editable Flexbox Presets */}
              <div className="space-y-1.5 pt-2 border-t border-[#252525]/10">
                <label className={labelCls}>Apply Quick Flexbox Preset</label>
                <select
                  disabled={Boolean(node.locked)}
                  value=""
                  onChange={(e) => {
                    const preset = FLEXBOX_STYLE_PRESETS.find(
                      (p) => p.id === e.target.value
                    );
                    if (!preset) return;
                    if (viewport === "desktop" && !activeCustomMaxWidthPx) {
                      onBatchStyleUpdate(preset.desktop, {
                        ...(preset.tablet ? { tablet: preset.tablet } : {}),
                        ...(preset.mobile ? { mobile: preset.mobile } : {}),
                      });
                    } else {
                      onBatchStyleUpdate(preset.desktop);
                    }
                  }}
                  className={inputCls}
                >
                  <option value="">Choose an editable Flex preset...</option>
                  {FLEXBOX_STYLE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} — {p.description}
                    </option>
                  ))}
                </select>

                {onInsertPresetContainer ? (
                  <select
                    disabled={Boolean(node.locked)}
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        onInsertPresetContainer(
                          e.target.value as StructuralFlexPresetId
                        );
                      }
                    }}
                    className={inputCls}
                  >
                    <option value="">+ Insert Nested Flex Structure inside...</option>
                    {STRUCTURAL_FLEX_PRESETS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.description}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>

              {/* Flex Direction */}
              <div className="space-y-1.5 pt-2 border-t border-[#252525]/10">
                <label className={labelCls}>
                  <span>Direction ({activeDir})</span>
                  {overrideDot("flexDirection")}
                </label>
                <div
                  role="radiogroup"
                  aria-label="Flex Direction"
                  className="grid grid-cols-4 gap-1.5"
                >
                  {(
                    [
                      { id: "row", title: "Row Horizontal (Left → Right)" },
                      { id: "row-reverse", title: "Row Reverse (Right → Left)" },
                      { id: "column", title: "Column Vertical (Top ↓ Bottom)" },
                      { id: "column-reverse", title: "Column Reverse (Bottom ↑ Top)" },
                    ] as const
                  ).map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      disabled={Boolean(node.locked)}
                      role="radio"
                      aria-checked={activeDir === dir.id}
                      aria-label={dir.title}
                      title={dir.title}
                      onClick={() =>
                        onSetStyleProp(
                          "flexDirection",
                          dir.id as StudioFlexDirection
                        )
                      }
                      className={cn(
                        "py-2 rounded-lg border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors disabled:opacity-40",
                        activeDir === dir.id
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20 text-[#252525] hover:border-[#000000]"
                      )}
                    >
                      <IconGlyph kind={dir.id} />
                      <span className="text-[9px] font-bold">
                        {dir.id === "row"
                          ? "Row"
                          : dir.id === "row-reverse"
                          ? "Rev →"
                          : dir.id === "column"
                          ? "Col"
                          : "Rev ↑"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Justify Content (Main Axis) */}
              <div className="space-y-1.5">
                <label className={labelCls}>
                  <span>
                    Justify Content ({isRowAxis ? "Horizontal" : "Vertical"}
                    {isReversedAxis ? ", Reversed Start" : ""})
                  </span>
                  {overrideDot("justifyContent")}
                </label>
                <div
                  role="radiogroup"
                  aria-label="Justify Content"
                  className="grid grid-cols-6 gap-1"
                >
                  {(
                    [
                      { id: "flex-start", glyph: "justify-start", title: "Start" },
                      { id: "center", glyph: "justify-center", title: "Center" },
                      { id: "flex-end", glyph: "justify-end", title: "End" },
                      { id: "space-between", glyph: "justify-between", title: "Space Between" },
                      { id: "space-around", glyph: "justify-around", title: "Space Around" },
                      { id: "space-evenly", glyph: "justify-evenly", title: "Space Evenly" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(node.locked)}
                      role="radio"
                      aria-checked={effectiveStyle.justifyContent === opt.id}
                      aria-label={`Justify ${opt.title}`}
                      title={opt.title}
                      onClick={() =>
                        onSetStyleProp(
                          "justifyContent",
                          opt.id as StudioJustifyContent
                        )
                      }
                      className={cn(
                        "py-2 rounded-lg border flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40",
                        effectiveStyle.justifyContent === opt.id
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20 text-[#252525] hover:border-[#000000]"
                      )}
                    >
                      <IconGlyph kind={opt.glyph} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Align Items (Cross Axis) */}
              <div className="space-y-1.5">
                <label className={labelCls}>
                  <span>
                    Align Items ({isRowAxis ? "Vertical Cross-Axis" : "Horizontal Cross-Axis"})
                  </span>
                  {overrideDot("alignItems")}
                </label>
                <div
                  role="radiogroup"
                  aria-label="Align Items"
                  className="grid grid-cols-5 gap-1"
                >
                  {(
                    [
                      { id: "flex-start", glyph: "align-start", title: "Start" },
                      { id: "center", glyph: "align-center", title: "Center" },
                      { id: "flex-end", glyph: "align-end", title: "End" },
                      { id: "stretch", glyph: "align-stretch", title: "Stretch" },
                      { id: "baseline", glyph: "align-baseline", title: "Baseline" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(node.locked)}
                      role="radio"
                      aria-checked={effectiveStyle.alignItems === opt.id}
                      aria-label={`Align Items ${opt.title}`}
                      title={opt.title}
                      onClick={() =>
                        onSetStyleProp(
                          "alignItems",
                          opt.id as StudioAlignItems
                        )
                      }
                      className={cn(
                        "py-2 rounded-lg border flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40",
                        effectiveStyle.alignItems === opt.id
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20 text-[#252525] hover:border-[#000000]"
                      )}
                    >
                      <IconGlyph kind={opt.glyph} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Flex Wrap */}
              <div className="space-y-1.5">
                <label className={labelCls}>
                  <span>Flex Wrap</span>
                  {overrideDot("flexWrap")}
                </label>
                <div
                  role="radiogroup"
                  aria-label="Flex Wrap"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {(
                    [
                      { id: "nowrap", title: "No Wrap (Single Line)" },
                      { id: "wrap", title: "Wrap Multiple Lines" },
                      { id: "wrap-reverse", title: "Wrap Reverse" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(node.locked)}
                      role="radio"
                      aria-checked={activeWrap === opt.id}
                      aria-label={opt.title}
                      title={opt.title}
                      onClick={() =>
                        onSetStyleProp("flexWrap", opt.id as StudioFlexWrap)
                      }
                      className={cn(
                        "py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1 text-[10px] font-bold cursor-pointer transition-colors disabled:opacity-40",
                        activeWrap === opt.id
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20 text-[#252525] hover:border-[#000000]"
                      )}
                    >
                      <IconGlyph kind={opt.id} />
                      <span>
                        {opt.id === "nowrap"
                          ? "No Wrap"
                          : opt.id === "wrap"
                          ? "Wrap"
                          : "Reverse"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Align Content (Multi-Line Alignment) */}
              <div className="space-y-1.5 p-2.5 rounded-xl bg-[#F7F5EF] border border-[#252525]/10">
                <label className={labelCls}>
                  <span>Align Content (Multi-Line Wrap)</span>
                  {overrideDot("alignContent")}
                </label>
                <p className="text-[10px] text-[#252525]/65 leading-snug">
                  Distributes space between wrapped flex lines (only visible when Wrap or Wrap Reverse produces 2+ lines).
                </p>
                <select
                  disabled={Boolean(node.locked)}
                  value={effectiveStyle.alignContent || "normal"}
                  onChange={(e) =>
                    onSetStyleProp(
                      "alignContent",
                      e.target.value as StudioAlignContent
                    )
                  }
                  className={inputCls}
                >
                  <option value="normal">Default (Normal)</option>
                  <option value="flex-start">Start</option>
                  <option value="center">Center</option>
                  <option value="flex-end">End</option>
                  <option value="stretch">Stretch Lines</option>
                  <option value="space-between">Space Between</option>
                  <option value="space-around">Space Around</option>
                  <option value="space-evenly">Space Evenly</option>
                </select>
              </div>
            </>
          ) : null}

          {/* Gap & Spacing Controls */}
          <div className="space-y-2 pt-2 border-t border-[#252525]/10">
            <div className="flex items-center justify-between">
              <span className={labelCls}>
                Container Gaps {overrideDot("gapCss")}
              </span>
              <button
                type="button"
                disabled={Boolean(node.locked)}
                onClick={() => {
                  const nextUnlinked = !gapUnlinked;
                  setGapUnlinked(nextUnlinked);
                  if (!nextUnlinked) {
                    const unified =
                      effectiveStyle.columnGapCss ||
                      effectiveStyle.rowGapCss ||
                      unifiedGapValue ||
                      "16px";
                    onBatchStyleUpdate({
                      gapCss: unified,
                      rowGapCss: undefined,
                      columnGapCss: undefined,
                      gap: undefined,
                    });
                  } else {
                    const cur = unifiedGapValue || "16px";
                    onBatchStyleUpdate({
                      rowGapCss: effectiveStyle.rowGapCss || cur,
                      columnGapCss: effectiveStyle.columnGapCss || cur,
                      gapCss: undefined,
                      gap: undefined,
                    });
                  }
                }}
                title={
                  gapUnlinked
                    ? "Link Row & Column gap"
                    : "Unlink Row & Column gap"
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#252525]/20 bg-white text-[10px] font-bold hover:border-[#000000] cursor-pointer"
              >
                {gapUnlinked ? (
                  <>
                    <Unlink2 className="w-3 h-3" /> Split Axis
                  </>
                ) : (
                  <>
                    <Link2 className="w-3 h-3" /> Linked Gap
                  </>
                )}
              </button>
            </div>

            {!gapUnlinked ? (
              <LengthStepperInput
                label="Unified Gap (Row & Column)"
                value={unifiedGapValue}
                units={GAP_UNITS}
                disabled={Boolean(node.locked)}
                overridden={hasResponsiveOverride(
                  node,
                  viewport,
                  "gapCss",
                  activeCustomMaxWidthPx
                )}
                onChange={(val) =>
                  onBatchStyleUpdate({
                    gapCss: val,
                    rowGapCss: undefined,
                    columnGapCss: undefined,
                    gap: undefined,
                  })
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <LengthStepperInput
                  label="Row Gap (Vertical)"
                  value={effectiveStyle.rowGapCss ?? unifiedGapValue}
                  units={GAP_UNITS}
                  disabled={Boolean(node.locked)}
                  overridden={hasResponsiveOverride(
                    node,
                    viewport,
                    "rowGapCss",
                    activeCustomMaxWidthPx
                  )}
                  onChange={(val) =>
                    onBatchStyleUpdate({
                      rowGapCss: val,
                      gapCss: undefined,
                      gap: undefined,
                    })
                  }
                />
                <LengthStepperInput
                  label="Column Gap (Horiz.)"
                  value={effectiveStyle.columnGapCss ?? unifiedGapValue}
                  units={GAP_UNITS}
                  disabled={Boolean(node.locked)}
                  overridden={hasResponsiveOverride(
                    node,
                    viewport,
                    "columnGapCss",
                    activeCustomMaxWidthPx
                  )}
                  onChange={(val) =>
                    onBatchStyleUpdate({
                      columnGapCss: val,
                      gapCss: undefined,
                      gap: undefined,
                    })
                  }
                />
              </div>
            )}
          </div>

          {/* Container Dimensions */}
          <div className="space-y-2.5 pt-2 border-t border-[#252525]/10">
            <p className={labelCls}>Container Dimensions</p>
            {node.type === "section" ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Content Width Mode</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.contentWidthMode || "boxed"}
                    onChange={(e) =>
                      onSetStyleProp(
                        "contentWidthMode",
                        e.target.value as StudioStyleProps["contentWidthMode"]
                      )
                    }
                    className={inputCls}
                  >
                    <option value="boxed">Boxed</option>
                    <option value="full">Full Width (100%)</option>
                    <option value="custom">Custom Max</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Boxed Max Width</label>
                  <input
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.boxedMaxWidth || ""}
                    onChange={(e) =>
                      onSetStyleProp("boxedMaxWidth", e.target.value || undefined)
                    }
                    placeholder="1280px"
                    className={inputCls}
                  />
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>
                  Width {overrideDot("width")}
                </label>
                <div className="flex gap-1 mb-1">
                  {["auto", "100%", "fit-content"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={Boolean(node.locked)}
                      onClick={() => onSetStyleProp("width", preset)}
                      className={cn(
                        "px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer",
                        effectiveStyle.width === preset
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20"
                      )}
                    >
                      {preset === "fit-content" ? "Fit" : preset}
                    </button>
                  ))}
                </div>
                <input
                  disabled={Boolean(node.locked)}
                  value={effectiveStyle.width || ""}
                  onChange={(e) =>
                    onSetStyleProp("width", e.target.value || undefined)
                  }
                  placeholder="auto / 100% / 640px"
                  className={cn(inputCls, "font-mono")}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Height {overrideDot("height")}
                </label>
                <div className="flex gap-1 mb-1">
                  {["auto", "100%", "100vh", "fit-content"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={Boolean(node.locked)}
                      onClick={() => onSetStyleProp("height", preset)}
                      className={cn(
                        "px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer",
                        effectiveStyle.height === preset
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20"
                      )}
                    >
                      {preset === "fit-content" ? "Fit" : preset}
                    </button>
                  ))}
                </div>
                <input
                  disabled={Boolean(node.locked)}
                  value={effectiveStyle.height || ""}
                  onChange={(e) =>
                    onSetStyleProp("height", e.target.value || undefined)
                  }
                  placeholder="auto / 420px / 100vh"
                  className={cn(inputCls, "font-mono")}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <LengthStepperInput
                label="Min Width"
                value={effectiveStyle.minWidth || ""}
                units={DIM_UNITS}
                disabled={Boolean(node.locked)}
                onChange={(val) => onSetStyleProp("minWidth", val)}
              />
              <LengthStepperInput
                label="Max Width"
                value={effectiveStyle.maxWidth || ""}
                units={DIM_UNITS}
                disabled={Boolean(node.locked)}
                onChange={(val) => onSetStyleProp("maxWidth", val)}
              />
              <LengthStepperInput
                label="Min Height"
                value={effectiveStyle.minHeight || ""}
                units={DIM_UNITS}
                disabled={Boolean(node.locked)}
                onChange={(val) => onSetStyleProp("minHeight", val)}
              />
              <LengthStepperInput
                label="Max Height"
                value={effectiveStyle.maxHeight || ""}
                units={DIM_UNITS}
                disabled={Boolean(node.locked)}
                onChange={(val) => onSetStyleProp("maxHeight", val)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* CHILD ELEMENT FLEX ITEM CONTROLS (when inside parent or nested container) */}
      {parentIsContainer || !isContainer ? (
        <div className="space-y-3 pt-2 border-t border-[#252525]/15">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
              Layout / Flex Item (In Parent)
            </p>
            {parentNode ? (
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#F7F5EF] border border-[#252525]/15 font-semibold text-[#252525]/70 truncate max-w-[140px]">
                in {parentNode.name}
              </span>
            ) : null}
          </div>

          {/* Align Self */}
          <div>
            <label className={labelCls}>
              <span>Align Self</span>
              {overrideDot("alignSelf")}
            </label>
            <div className="grid grid-cols-6 gap-1">
              {(
                [
                  { id: "auto", label: "Auto" },
                  { id: "flex-start", glyph: "align-start" },
                  { id: "center", glyph: "align-center" },
                  { id: "flex-end", glyph: "align-end" },
                  { id: "stretch", glyph: "align-stretch" },
                  { id: "baseline", glyph: "align-baseline" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(node.locked)}
                  title={`Align Self: ${opt.id}`}
                  onClick={() =>
                    onSetStyleProp("alignSelf", opt.id as StudioAlignSelf)
                  }
                  className={cn(
                    "py-1.5 rounded-lg border flex items-center justify-center text-[10px] font-bold cursor-pointer disabled:opacity-40",
                    (effectiveStyle.alignSelf || "auto") === opt.id
                      ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                      : "bg-white border-[#252525]/20 text-[#252525] hover:border-[#000000]"
                  )}
                >
                  {"label" in opt ? opt.label : <IconGlyph kind={opt.glyph} />}
                </button>
              ))}
            </div>
          </div>

          {/* Flex Grow / Shrink */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>
                <span>Flex Grow</span>
                {overrideDot("flexGrow")}
              </label>
              <div className="flex gap-1 mb-1">
                {[0, 1, 2].map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() => onSetStyleProp("flexGrow", v)}
                    className={cn(
                      "flex-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer",
                      effectiveStyle.flexGrow === v
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-white border-[#252525]/20"
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={0}
                max={12}
                disabled={Boolean(node.locked)}
                value={effectiveStyle.flexGrow ?? ""}
                onChange={(e) =>
                  onSetStyleProp(
                    "flexGrow",
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
                placeholder="0"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>
                <span>Flex Shrink</span>
                {overrideDot("flexShrink")}
              </label>
              <div className="flex gap-1 mb-1">
                {[0, 1, 2].map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() => onSetStyleProp("flexShrink", v)}
                    className={cn(
                      "flex-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer",
                      effectiveStyle.flexShrink === v
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-white border-[#252525]/20"
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={0}
                max={12}
                disabled={Boolean(node.locked)}
                value={effectiveStyle.flexShrink ?? ""}
                onChange={(e) =>
                  onSetStyleProp(
                    "flexShrink",
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
                placeholder="1"
                className={inputCls}
              />
            </div>
          </div>

          {/* Flex Basis & Visual Order */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>
                <span>Flex Basis</span>
                {overrideDot("flexBasis")}
              </label>
              <div className="flex gap-1 mb-1">
                {["auto", "content", "50%"].map((b) => (
                  <button
                    key={b}
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() => onSetStyleProp("flexBasis", b)}
                    className={cn(
                      "px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer",
                      effectiveStyle.flexBasis === b
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-white border-[#252525]/20"
                    )}
                  >
                    {b === "content" ? "Cnt" : b}
                  </button>
                ))}
              </div>
              <input
                disabled={Boolean(node.locked)}
                value={effectiveStyle.flexBasis || ""}
                onChange={(e) =>
                  onSetStyleProp("flexBasis", e.target.value || undefined)
                }
                placeholder="auto / 280px / 50%"
                className={cn(inputCls, "font-mono")}
              />
            </div>

            <div>
              <label className={labelCls}>
                <span>Visual Order</span>
                {overrideDot("order")}
              </label>
              <div className="flex gap-1 mb-1">
                {[-1, 0, 1, 2].map((ord) => (
                  <button
                    key={ord}
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() => onSetStyleProp("order", ord)}
                    className={cn(
                      "flex-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer",
                      (effectiveStyle.order ?? 0) === ord
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-white border-[#252525]/20"
                    )}
                  >
                    {ord}
                  </button>
                ))}
              </div>
              <input
                type="number"
                disabled={Boolean(node.locked)}
                value={effectiveStyle.order ?? ""}
                onChange={(e) =>
                  onSetStyleProp(
                    "order",
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
                placeholder="0"
                className={inputCls}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* WIDGET-SPECIFIC INTERNAL LAYOUT CONTROLS */}
      {!isContainer ? (
        <div className="space-y-3 pt-2 border-t border-[#252525]/15">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
            Widget Internal Layout
          </p>

          {(node.type === "heading" || node.type === "text") && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Text Alignment</label>
                  <div className="grid grid-cols-4 gap-1">
                    {(["left", "center", "right", "justify"] as const).map((a) => (
                      <button
                        key={a}
                        type="button"
                        disabled={Boolean(node.locked)}
                        onClick={() => onSetStyleProp("textAlign", a)}
                        className={cn(
                          "py-1.5 rounded border text-[10px] font-bold uppercase cursor-pointer",
                          effectiveStyle.textAlign === a
                            ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                            : "bg-white border-[#252525]/20"
                        )}
                      >
                        {a[0]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Text Direction</label>
                  <div className="grid grid-cols-2 gap-1">
                    {(["ltr", "rtl"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={Boolean(node.locked)}
                        onClick={() => onSetStyleProp("direction", d)}
                        className={cn(
                          "py-1.5 rounded border text-[10px] font-bold uppercase cursor-pointer",
                          (effectiveStyle.direction || "ltr") === d
                            ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                            : "bg-white border-[#252525]/20"
                        )}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Vertical Align</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.verticalAlign || ""}
                    onChange={(e) =>
                      onSetStyleProp(
                        "verticalAlign",
                        (e.target.value || undefined) as StudioStyleProps["verticalAlign"]
                      )
                    }
                    className={inputCls}
                  >
                    <option value="">Default</option>
                    <option value="flex-start">Top</option>
                    <option value="center">Middle</option>
                    <option value="flex-end">Bottom</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Max Width</label>
                  <input
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.maxWidth || ""}
                    onChange={(e) =>
                      onSetStyleProp("maxWidth", e.target.value || undefined)
                    }
                    placeholder="e.g. 640px"
                    className={inputCls}
                  />
                </div>
              </div>
            </>
          )}

          {node.type === "button" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Button Align</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["left", "center", "right"] as const).map((a) => (
                      <button
                        key={a}
                        type="button"
                        disabled={Boolean(node.locked)}
                        onClick={() => onSetStyleProp("textAlign", a)}
                        className={cn(
                          "py-1.5 rounded border text-[10px] font-bold uppercase cursor-pointer",
                          (effectiveStyle.textAlign || "left") === a
                            ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                            : "bg-white border-[#252525]/20"
                        )}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Icon Position</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(node.content?.iconPosition || "right")}
                    onChange={(e) =>
                      onSetContentField("iconPosition", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="right">Right</option>
                    <option value="left">Left</option>
                    <option value="none">No Icon</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 items-end">
                <LengthStepperInput
                  label="Icon-Text Gap"
                  value={effectiveStyle.widgetGap || "8px"}
                  units={["px", "rem", "em"]}
                  disabled={Boolean(node.locked)}
                  onChange={(val) => onSetStyleProp("widgetGap", val)}
                />
                <label className="flex items-center gap-2 text-xs pb-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={Boolean(node.locked)}
                    checked={Boolean(node.content?.fullWidth)}
                    onChange={(e) =>
                      onSetContentField("fullWidth", e.target.checked)
                    }
                  />
                  <span className="font-semibold">Full Width Button</span>
                </label>
              </div>
            </>
          )}

          {node.type === "image" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Horizontal Align</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["left", "center", "right"] as const).map((a) => (
                      <button
                        key={a}
                        type="button"
                        disabled={Boolean(node.locked)}
                        onClick={() => onSetStyleProp("textAlign", a)}
                        className={cn(
                          "py-1.5 rounded border text-[10px] font-bold uppercase cursor-pointer",
                          (effectiveStyle.textAlign || "left") === a
                            ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                            : "bg-white border-[#252525]/20"
                        )}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Object Position</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={
                      effectiveStyle.objectPosition ||
                      String(node.content?.objectPosition || "center")
                    }
                    onChange={(e) =>
                      onSetStyleProp("objectPosition", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Frame Width</label>
                  <input
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.width || ""}
                    onChange={(e) =>
                      onSetStyleProp("width", e.target.value || undefined)
                    }
                    placeholder="100% / 360px"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Frame Height</label>
                  <input
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.height || ""}
                    onChange={(e) =>
                      onSetStyleProp("height", e.target.value || undefined)
                    }
                    placeholder="auto / 260px"
                    className={inputCls}
                  />
                </div>
              </div>
            </>
          )}

          {node.type === "icon-box" && (
            <>
              <div>
                <label className={labelCls}>Icon Placement Layout</label>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { dir: "column", label: "Top" },
                      { dir: "column-reverse", label: "Bottom" },
                      { dir: "row", label: "Left" },
                      { dir: "row-reverse", label: "Right" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.dir}
                      type="button"
                      disabled={Boolean(node.locked)}
                      onClick={() =>
                        onSetStyleProp("widgetLayoutDirection", opt.dir)
                      }
                      className={cn(
                        "py-1.5 rounded border text-[10px] font-bold cursor-pointer",
                        (effectiveStyle.widgetLayoutDirection || "column") ===
                          opt.dir
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white border-[#252525]/20"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Internal Alignment</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.widgetInternalAlign || "flex-start"}
                    onChange={(e) =>
                      onSetStyleProp(
                        "widgetInternalAlign",
                        e.target.value as StudioStyleProps["widgetInternalAlign"]
                      )
                    }
                    className={inputCls}
                  >
                    <option value="flex-start">Start</option>
                    <option value="center">Center</option>
                    <option value="flex-end">End</option>
                  </select>
                </div>
                <LengthStepperInput
                  label="Icon-Content Gap"
                  value={effectiveStyle.widgetGap || "12px"}
                  units={GAP_UNITS}
                  disabled={Boolean(node.locked)}
                  onChange={(val) => onSetStyleProp("widgetGap", val)}
                />
              </div>
            </>
          )}
        </div>
      ) : null}

      {/* Card Equal Height helper */}
      {node.type === "card" ? (
        <label className="flex items-center gap-2 text-xs text-[#252525] pt-1 cursor-pointer">
          <input
            type="checkbox"
            disabled={Boolean(node.locked)}
            checked={Boolean(node.content?.equalHeight)}
            onChange={(e) => onSetContentField("equalHeight", e.target.checked)}
          />
          <span className="font-semibold">
            Equal-Height Card Stretch (when inside Row)
          </span>
        </label>
      ) : null}

      {/* Accessibility & Layout Validation Warnings */}
      {warnings.length > 0 ? (
        <div className="space-y-1.5 pt-2 border-t border-[#252525]/10">
          {warnings.map((w) => (
            <div
              key={w.id}
              className={cn(
                "p-2 rounded-lg border text-[10px] flex items-start gap-1.5 leading-snug",
                w.severity === "warning"
                  ? "bg-amber-50 border-amber-200 text-amber-900"
                  : "bg-sky-50 border-sky-200 text-sky-900"
              )}
            >
              {w.severity === "warning" ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              )}
              <span>{w.message}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
