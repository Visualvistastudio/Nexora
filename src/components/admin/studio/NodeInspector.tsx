"use client";

import React, { useState } from "react";
import {
  Upload,
  Paintbrush,
  ClipboardPaste,
  RotateCcw,
  Plus,
  Trash2,
  Lock,
  Unlock,
  Monitor,
  Tablet,
  Smartphone,
  PackagePlus,
  Unlink,
  ExternalLink,
  LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { resolveEffectiveStyle } from "@/lib/studio/style-resolver";
import { isContainerNodeType } from "@/lib/studio/tree";
import { FlexLayoutControls } from "@/components/admin/studio/FlexLayoutControls";
import { DynamicBindingSelect } from "@/components/admin/studio/DynamicBindingSelect";
import type { StructuralFlexPresetId } from "@/lib/studio/layout-presets";
import type { BuilderComponentRecord } from "@/lib/studio/theme-types";
import type {
  StudioAdvancedProps,
  StudioBreakpoint,
  StudioCustomBreakpoint,
  StudioInspectorTab,
  StudioNode,
  StudioStyleProps,
} from "@/lib/studio/types";

const COLOR_SWATCHES = [
  "#000000",
  "#252525",
  "#FFFFFF",
  "#F7F5EF",
  "#D5F36A",
  "#E7A17B",
];

const GRADIENT_PRESETS = [
  { label: "Obsidian Glow", css: "linear-gradient(135deg, #000000 0%, #1F2937 100%)" },
  { label: "Lime Punch", css: "linear-gradient(135deg, #D5F36A 0%, #9EE34D 100%)" },
  { label: "Warm Ivory Mist", css: "linear-gradient(180deg, #F7F5EF 0%, #FFFFFF 100%)" },
  { label: "Radial Spotlight", css: "radial-gradient(circle at 50% 20%, rgba(213,243,106,0.28), #000000 70%)" },
];

interface NodeInspectorProps {
  node: StudioNode;
  parentNode?: StudioNode | null;
  breadcrumb: StudioNode[];
  viewport: StudioBreakpoint;
  activeCustomMaxWidthPx?: number | null;
  subTab: StudioInspectorTab;
  onChangeSubTab: (tab: StudioInspectorTab) => void;
  onSelectNode: (nodeId: string) => void;
  onUpdateNode: (updater: (prev: StudioNode) => StudioNode) => void;
  onCopyStyle: () => void;
  onPasteStyle: () => void;
  hasCopiedStyle: boolean;
  onRequestAddChild?: () => void;
  onInsertPresetContainer?: (preset: StructuralFlexPresetId) => void;
  onSelectCustomBreakpointWidth?: (maxWidthPx: number | null) => void;
  onUploadFile: (file: File) => Promise<string | null>;
  componentsList?: BuilderComponentRecord[];
  onSaveAsComponent?: (node: StudioNode) => void;
  onEditMasterComponent?: (componentId: string) => void;
  onDetachComponent?: (
    instanceNode: StudioNode,
    componentDef: BuilderComponentRecord
  ) => void;
  dynamicTypes?: Array<{ key: string; pluralName: string }>;
}

export function NodeInspector({
  node,
  parentNode = null,
  breadcrumb,
  viewport,
  activeCustomMaxWidthPx = null,
  subTab,
  onChangeSubTab,
  onSelectNode,
  onUpdateNode,
  onCopyStyle,
  onPasteStyle,
  hasCopiedStyle,
  onRequestAddChild,
  onInsertPresetContainer,
  onSelectCustomBreakpointWidth,
  onUploadFile,
  componentsList = [],
  onSaveAsComponent,
  onEditMasterComponent,
  onDetachComponent,
  dynamicTypes = [],
}: NodeInspectorProps) {
  const [uploading, setUploading] = useState(false);

  const c = node.content || {};
  const effectiveStyle = resolveEffectiveStyle(
    node,
    viewport,
    activeCustomMaxWidthPx
  );
  const breakpointOverrides =
    activeCustomMaxWidthPx && node.responsive?.custom?.length
      ? node.responsive.custom.find(
          (bp) => bp.maxWidthPx === activeCustomMaxWidthPx
        )?.styles || {}
      : viewport === "desktop"
      ? node.styles
      : node.responsive?.[viewport] || {};
  const adv: StudioAdvancedProps = node.advanced || {};

  const setContentField = (key: string, value: unknown) => {
    if (node.locked) return;
    onUpdateNode((prev) => ({
      ...prev,
      content: { ...(prev.content || {}), [key]: value },
    }));
  };

  const applyStyleUpdates = (
    updates: Partial<StudioStyleProps>,
    extraResponsive?: {
      tablet?: Partial<StudioStyleProps>;
      mobile?: Partial<StudioStyleProps>;
    }
  ) => {
    if (node.locked) return;
    onUpdateNode((prev) => {
      if (activeCustomMaxWidthPx && prev.responsive?.custom?.length) {
        return {
          ...prev,
          responsive: {
            ...(prev.responsive || {}),
            custom: prev.responsive.custom.map((bp) =>
              bp.maxWidthPx === activeCustomMaxWidthPx
                ? { ...bp, styles: { ...(bp.styles || {}), ...updates } }
                : bp
            ),
          },
        };
      }

      if (viewport === "desktop") {
        return {
          ...prev,
          styles: { ...(prev.styles || {}), ...updates },
          ...(extraResponsive
            ? {
                responsive: {
                  ...(prev.responsive || {}),
                  ...(extraResponsive.tablet
                    ? {
                        tablet: {
                          ...(prev.responsive?.tablet || {}),
                          ...extraResponsive.tablet,
                        },
                      }
                    : {}),
                  ...(extraResponsive.mobile
                    ? {
                        mobile: {
                          ...(prev.responsive?.mobile || {}),
                          ...extraResponsive.mobile,
                        },
                      }
                    : {}),
                },
              }
            : {}),
        };
      }

      return {
        ...prev,
        responsive: {
          ...(prev.responsive || {}),
          [viewport]: {
            ...(prev.responsive?.[viewport] || {}),
            ...updates,
          },
        },
      };
    });
  };

  const setStyleProp = <K extends keyof StudioStyleProps>(
    key: K,
    value: StudioStyleProps[K]
  ) => {
    applyStyleUpdates({ [key]: value } as Partial<StudioStyleProps>);
  };

  const resetResponsiveOverrides = () => {
    if (node.locked) return;
    if (activeCustomMaxWidthPx) {
      onUpdateNode((prev) => ({
        ...prev,
        responsive: {
          ...(prev.responsive || {}),
          custom: (prev.responsive?.custom || []).map((bp) =>
            bp.maxWidthPx === activeCustomMaxWidthPx ? { ...bp, styles: {} } : bp
          ),
        },
      }));
      return;
    }
    if (viewport === "desktop") return;
    onUpdateNode((prev) => ({
      ...prev,
      responsive: {
        ...(prev.responsive || {}),
        [viewport]: {},
      },
    }));
  };

  const updateCustomBreakpoints = (custom: StudioCustomBreakpoint[]) => {
    if (node.locked) return;
    onUpdateNode((prev) => ({
      ...prev,
      responsive: {
        ...(prev.responsive || {}),
        custom,
      },
    }));
  };

  const setAdvField = <K extends keyof StudioAdvancedProps>(
    key: K,
    value: StudioAdvancedProps[K]
  ) => {
    onUpdateNode((prev) => ({
      ...prev,
      advanced: { ...(prev.advanced || {}), [key]: value },
    }));
  };

  const labelCls =
    "block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1";
  const inputCls =
    "w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 text-xs bg-white text-[#252525] focus:outline-none focus:border-[#000000] disabled:opacity-50";

  const handleUpload = async (
    file: File | undefined,
    onDone: (url: string) => void
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await onUploadFile(file);
      if (url) onDone(url);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Ancestry Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1 text-[10px] text-[#252525]/65 bg-[#F7F5EF] px-2.5 py-1.5 rounded-lg border border-[#252525]/10">
        {breadcrumb.map((ancestor, idx) => (
          <React.Fragment key={ancestor.id}>
            {idx > 0 ? <span>/</span> : null}
            <button
              type="button"
              onClick={() => onSelectNode(ancestor.id)}
              className={cn(
                "hover:underline cursor-pointer truncate max-w-[100px]",
                ancestor.id === node.id && "font-bold text-[#000000]"
              )}
            >
              {ancestor.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Node Header + Lock + Save Component Indicator */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#252525]/10">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#252525]/55">
            {node.type}
          </p>
          <p className="font-display font-bold text-sm text-[#000000] truncate">
            {node.name}
          </p>
        </div>
        {onSaveAsComponent && node.type !== "component-instance" ? (
          <button
            type="button"
            title="Save as Reusable Master Component"
            onClick={() => onSaveAsComponent(node)}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#252525]/15 text-[10px] font-bold text-[#000000] hover:border-[#000000] hover:bg-[#F7F5EF] cursor-pointer"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>Save Component</span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={() =>
            onUpdateNode((prev) => ({ ...prev, locked: !prev.locked }))
          }
          title={node.locked ? "Unlock element" : "Lock element"}
          className={cn(
            "p-1.5 rounded-lg border text-xs cursor-pointer",
            node.locked
              ? "bg-amber-50 border-amber-300 text-amber-800"
              : "border-[#252525]/15 text-[#252525]/70 hover:border-[#000000]"
          )}
        >
          {node.locked ? (
            <Lock className="w-3.5 h-3.5" />
          ) : (
            <Unlock className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {node.locked ? (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
          This element is locked. Unlock it above to edit content or styles.
        </div>
      ) : null}

      {/* Content / Layout / Style / Advanced Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F7F5EF] border border-[#252525]/10">
        {(["content", "layout", "style", "advanced"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onChangeSubTab(t)}
            className={cn(
              "py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors",
              subTab === t
                ? "bg-[#000000] text-[#D5F36A]"
                : "text-[#252525]/70 hover:text-[#000000]"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* CONTENT TAB */}
      {subTab === "content" ? (
        <div className="space-y-3.5">
          {isContainerNodeType(node.type) ? (
            <button
              type="button"
              onClick={() => onChangeSubTab("layout")}
              className="w-full py-2 px-3 rounded-xl border border-[#252525]/20 bg-[#F7F5EF] text-[#000000] text-xs font-bold inline-flex items-center justify-between hover:border-[#000000] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Container Settings → Layout (Flexbox)</span>
              </span>
              <span className="text-[10px] opacity-70">Open →</span>
            </button>
          ) : null}
          {isContainerNodeType(node.type) && onRequestAddChild && !node.locked ? (
            <button
              type="button"
              onClick={onRequestAddChild}
              className="w-full py-2 px-3 rounded-xl bg-[#D5F36A] text-[#000000] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#000000] hover:text-[#D5F36A] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Widget Inside {node.name}</span>
            </button>
          ) : null}

          {node.type === "section" ? (
            <>
              <div>
                <label className={labelCls}>Content Width</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.maxWidth || "boxed")}
                  onChange={(e) => setContentField("maxWidth", e.target.value)}
                  className={inputCls}
                >
                  <option value="boxed">Boxed (max-w-7xl)</option>
                  <option value="narrow">Narrow Centered (max-w-4xl)</option>
                  <option value="full">Full Width</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Vertical Padding Preset</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.paddingY || "normal")}
                  onChange={(e) => setContentField("paddingY", e.target.value)}
                  className={inputCls}
                >
                  <option value="compact">Compact</option>
                  <option value="normal">Standard</option>
                  <option value="spacious">Spacious (Hero)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#252525]">
                <input
                  type="checkbox"
                  disabled={Boolean(node.locked)}
                  checked={Boolean(c.borderBottom)}
                  onChange={(e) => setContentField("borderBottom", e.target.checked)}
                />
                <span>Show bottom divider border</span>
              </label>
            </>
          ) : null}

          {node.type === "grid" ? (
            <>
              <div>
                <label className={labelCls}>Grid Layout Preset</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.preset || "2-col")}
                  onChange={(e) => {
                    const preset = e.target.value;
                    const cols =
                      preset === "4-col"
                        ? 4
                        : preset === "3-col"
                        ? 3
                        : preset === "1-col"
                        ? 1
                        : 2;
                    setContentField("preset", preset);
                    setContentField("columns", cols);
                    setStyleProp("gridColumns", cols);
                  }}
                  className={inputCls}
                >
                  <option value="1-col">1 Column</option>
                  <option value="2-col">2 Equal Columns (50 / 50)</option>
                  <option value="1-2-col">Sidebar Left (33 / 67)</option>
                  <option value="2-1-col">Sidebar Right (67 / 33)</option>
                  <option value="3-col">3 Columns</option>
                  <option value="4-col">4 Columns</option>
                </select>
              </div>
            </>
          ) : null}

          {node.type === "card" ? (
            <div>
              <label className={labelCls}>Whole-Card Link URL (optional)</label>
              <input
                disabled={Boolean(node.locked)}
                value={String(c.linkUrl || "")}
                onChange={(e) => setContentField("linkUrl", e.target.value)}
                placeholder="/services or https://..."
                className={inputCls}
              />
              <p className="text-[10px] text-[#252525]/60 mt-1">
                Tip: Click any child element inside the card (or in Structure Navigator) to edit its individual text, icon, or button.
              </p>
            </div>
          ) : null}

          {node.type === "heading" ? (
            <>
              <div>
                <label className={labelCls}>Eyebrow Label</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.eyebrow || "")}
                  onChange={(e) => setContentField("eyebrow", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="eyebrow" kind="text" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>Heading Text</label>
                <textarea
                  rows={3}
                  disabled={Boolean(node.locked)}
                  value={String(c.text || "")}
                  onChange={(e) => setContentField("text", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="text" kind="text" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>HTML Tag</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.tag || "h2")}
                  onChange={(e) => setContentField("tag", e.target.value)}
                  className={inputCls}
                >
                  <option value="h1">H1 (Page Title)</option>
                  <option value="h2">H2 (Section)</option>
                  <option value="h3">H3 (Subsection)</option>
                  <option value="h4">H4 (Card)</option>
                </select>
              </div>
            </>
          ) : null}

          {node.type === "text" ? (
            <div>
              <label className={labelCls}>Body Copy</label>
              <textarea
                rows={6}
                disabled={Boolean(node.locked)}
                value={String(c.text || "")}
                onChange={(e) => setContentField("text", e.target.value)}
                className={inputCls}
              />
              <DynamicBindingSelect node={node} targetProp="text" kind="text" onUpdateNode={onUpdateNode} />
            </div>
          ) : null}

          {node.type === "button" ? (
            <>
              <div>
                <label className={labelCls}>Button Label</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.label || "")}
                  onChange={(e) => setContentField("label", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="label" kind="text" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>Destination URL</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.href || "")}
                  onChange={(e) => setContentField("href", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="href" kind="url" onUpdateNode={onUpdateNode} />
                <select
                  disabled={Boolean(node.locked)}
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setContentField("href", e.target.value);
                  }}
                  className={cn(inputCls, "mt-1.5")}
                >
                  <option value="">Quick pick internal page...</option>
                  <option value="/">Home (/)</option>
                  <option value="/services">Services (/services)</option>
                  <option value="/solutions">Solutions (/solutions)</option>
                  <option value="/work">Our Work (/work)</option>
                  <option value="/about">About (/about)</option>
                  <option value="/contact">Contact (/contact)</option>
                  <option value="/start-a-project">Start a Project (/start-a-project)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Preset Variant</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.variant || "lime")}
                  onChange={(e) => setContentField("variant", e.target.value)}
                  className={inputCls}
                >
                  <option value="lime">Lime Primary (#D5F36A)</option>
                  <option value="black">Obsidian Solid (#000000)</option>
                  <option value="outline-dark">Outline Dark</option>
                  <option value="outline-light">Outline Light</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#252525]">
                <input
                  type="checkbox"
                  disabled={Boolean(node.locked)}
                  checked={Boolean(c.openInNewTab)}
                  onChange={(e) => setContentField("openInNewTab", e.target.checked)}
                />
                <span>Open link in new tab</span>
              </label>
            </>
          ) : null}

          {node.type === "image" ? (
            <>
              <div>
                <label className={labelCls}>Image URL or Upload</label>
                <div className="flex gap-1.5">
                  <input
                    disabled={Boolean(node.locked)}
                    value={String(c.url || "")}
                    onChange={(e) => setContentField("url", e.target.value)}
                    className={inputCls}
                  />
                  <label className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3 h-3" />
                    <span>{uploading ? "..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(node.locked)}
                      className="hidden"
                      onChange={(e) =>
                        handleUpload(e.target.files?.[0], (url) =>
                          setContentField("url", url)
                        )
                      }
                    />
                  </label>
                </div>
                <DynamicBindingSelect node={node} targetProp="url" kind="image" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>Alt Text (Accessibility)</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.alt || "")}
                  onChange={(e) => setContentField("alt", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="alt" kind="text" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>Caption</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.caption || "")}
                  onChange={(e) => setContentField("caption", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Aspect</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.aspect || "16:9")}
                    onChange={(e) => setContentField("aspect", e.target.value)}
                    className={inputCls}
                  >
                    <option value="16:9">16:9</option>
                    <option value="4:3">4:3</option>
                    <option value="1:1">1:1</option>
                    <option value="auto">Auto</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Object Fit</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.objectFit || "cover")}
                    onChange={(e) => setContentField("objectFit", e.target.value)}
                    className={inputCls}
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#252525]">
                <input
                  type="checkbox"
                  disabled={Boolean(node.locked)}
                  checked={Boolean(c.hoverZoom)}
                  onChange={(e) => setContentField("hoverZoom", e.target.checked)}
                />
                <span>Smooth Image Hover Zoom</span>
              </label>
            </>
          ) : null}

          {node.type === "video" ? (
            <>
              <div>
                <label className={labelCls}>Video URL (YouTube, Vimeo, MP4)</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.url || "")}
                  onChange={(e) => setContentField("url", e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Title</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.title || "")}
                  onChange={(e) => setContentField("title", e.target.value)}
                  className={inputCls}
                />
              </div>
            </>
          ) : null}

          {node.type === "icon-box" ? (
            <>
              <div>
                <label className={labelCls}>Icon</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.icon || "sparkles")}
                  onChange={(e) => setContentField("icon", e.target.value)}
                  className={inputCls}
                >
                  <option value="sparkles">Sparkles</option>
                  <option value="zap">Speed / Zap</option>
                  <option value="shield">Shield</option>
                  <option value="target">Target</option>
                  <option value="layers">Layers</option>
                  <option value="chart">Analytics</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Title</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.title || "")}
                  onChange={(e) => setContentField("title", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={3}
                  disabled={Boolean(node.locked)}
                  value={String(c.description || "")}
                  onChange={(e) => setContentField("description", e.target.value)}
                  className={inputCls}
                />
              </div>
            </>
          ) : null}

          {node.type === "spacer" ? (
            <div>
              <label className={labelCls}>
                Height ({Number(c.height || 32)}px)
              </label>
              <input
                type="range"
                min={8}
                max={240}
                disabled={Boolean(node.locked)}
                value={Number(c.height || 32)}
                onChange={(e) => setContentField("height", Number(e.target.value))}
                className="w-full"
              />
            </div>
          ) : null}

          {node.type === "divider" ? (
            <div>
              <label className={labelCls}>
                Line Width ({Number(c.widthPercent || 100)}%)
              </label>
              <input
                type="range"
                min={10}
                max={100}
                disabled={Boolean(node.locked)}
                value={Number(c.widthPercent || 100)}
                onChange={(e) =>
                  setContentField("widthPercent", Number(e.target.value))
                }
                className="w-full"
              />
            </div>
          ) : null}

          {node.type === "cta-banner" ? (
            <>
              <div>
                <label className={labelCls}>Eyebrow</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.eyebrow || "")}
                  onChange={(e) => setContentField("eyebrow", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Heading</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.heading || "")}
                  onChange={(e) => setContentField("heading", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="heading" kind="text" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={3}
                  disabled={Boolean(node.locked)}
                  value={String(c.description || "")}
                  onChange={(e) => setContentField("description", e.target.value)}
                  className={inputCls}
                />
                <DynamicBindingSelect node={node} targetProp="description" kind="text" onUpdateNode={onUpdateNode} />
              </div>
              <div>
                <label className={labelCls}>Button Label</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.buttonLabel || "")}
                  onChange={(e) => setContentField("buttonLabel", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Button URL</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.buttonHref || "")}
                  onChange={(e) => setContentField("buttonHref", e.target.value)}
                  className={inputCls}
                />
              </div>
            </>
          ) : null}

          {node.type === "testimonial" ? (
            <>
              <div>
                <label className={labelCls}>Quote</label>
                <textarea
                  rows={3}
                  disabled={Boolean(node.locked)}
                  value={String(c.quote || "")}
                  onChange={(e) => setContentField("quote", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Author Name</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.author || "")}
                  onChange={(e) => setContentField("author", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Role / Company</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.role || "")}
                  onChange={(e) => setContentField("role", e.target.value)}
                  className={inputCls}
                />
              </div>
            </>
          ) : null}

          {node.type === "metric-row" ? (
            <div className="space-y-2">
              {((c.items as Array<{ value?: string; label?: string }>) || []).map(
                (item, idx, arr) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-[#252525]/15 bg-[#F7F5EF] space-y-1.5"
                  >
                    <input
                      value={item.value || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setContentField("items", next);
                      }}
                      placeholder="Value (e.g. 30%+)"
                      className={inputCls}
                    />
                    <div className="flex gap-1.5">
                      <input
                        value={item.label || ""}
                        onChange={(e) => {
                          const next = [...arr];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setContentField("items", next);
                        }}
                        placeholder="Label"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setContentField(
                            "items",
                            arr.filter((_, i) => i !== idx)
                          )
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              )}
              <button
                type="button"
                onClick={() =>
                  setContentField("items", [
                    ...((c.items as Array<Record<string, string>>) || []),
                    { value: "+25%", label: "New Benchmark" },
                  ])
                }
                className="w-full py-1.5 rounded-lg border border-dashed border-[#252525]/30 text-xs font-semibold hover:border-[#000000] cursor-pointer"
              >
                + Add Metric Item
              </button>
            </div>
          ) : null}

          {node.type === "faq-list" ? (
            <div className="space-y-2">
              {((c.items as Array<{ question?: string; answer?: string }>) || []).map(
                (item, idx, arr) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-[#252525]/15 bg-[#F7F5EF] space-y-1.5"
                  >
                    <input
                      value={item.question || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setContentField("items", next);
                      }}
                      placeholder="Question"
                      className={inputCls}
                    />
                    <textarea
                      rows={2}
                      value={item.answer || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], answer: e.target.value };
                        setContentField("items", next);
                      }}
                      placeholder="Answer"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContentField(
                          "items",
                          arr.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-[11px] text-red-600 hover:underline cursor-pointer"
                    >
                      Remove item
                    </button>
                  </div>
                )
              )}
              <button
                type="button"
                onClick={() =>
                  setContentField("items", [
                    ...((c.items as Array<Record<string, string>>) || []),
                    { question: "New question?", answer: "Clear concise answer." },
                  ])
                }
                className="w-full py-1.5 rounded-lg border border-dashed border-[#252525]/30 text-xs font-semibold hover:border-[#000000] cursor-pointer"
              >
                + Add FAQ Item
              </button>
            </div>
          ) : null}

          {node.type === "dynamic-collection" ? (
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Content Source</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.contentType || "projects")}
                  onChange={(e) => setContentField("contentType", e.target.value)}
                  className={inputCls}
                >
                  <option value="projects">Portfolio Projects</option>
                  <option value="services">Agency Services</option>
                  <option value="articles">Insights & Blog Articles</option>
                  <option value="solutions">Growth Solutions</option>
                  <option value="testimonials">Client Testimonials</option>
                  <option value="team">Team Members</option>
                  {dynamicTypes.map((dt) => (
                    <option key={dt.key} value={dt.key}>
                      Custom: {dt.pluralName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Layout Mode</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.layout || "grid")}
                    onChange={(e) => setContentField("layout", e.target.value)}
                    className={inputCls}
                  >
                    <option value="grid">Grid</option>
                    <option value="masonry">Masonry</option>
                    <option value="carousel">Carousel</option>
                    <option value="list">List Rows</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Sort Order</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.sortBy || "default")}
                    onChange={(e) => setContentField("sortBy", e.target.value)}
                    className={inputCls}
                  >
                    <option value="default">Display Order</option>
                    <option value="title-asc">Title (A → Z)</option>
                    <option value="title-desc">Title (Z → A)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Desktop Cols</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    disabled={Boolean(node.locked)}
                    value={Number(c.columnsDesktop || 3)}
                    onChange={(e) => setContentField("columnsDesktop", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tablet Cols</label>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    disabled={Boolean(node.locked)}
                    value={Number(c.columnsTablet || 2)}
                    onChange={(e) => setContentField("columnsTablet", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Items Limit</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    disabled={Boolean(node.locked)}
                    value={Number(c.limit || 6)}
                    onChange={(e) => setContentField("limit", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex items-center gap-1.5 text-[11px] text-[#252525]">
                  <input
                    type="checkbox"
                    checked={Boolean(c.showSearch)}
                    onChange={(e) => setContentField("showSearch", e.target.checked)}
                  />
                  <span>Search Box</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#252525]">
                  <input
                    type="checkbox"
                    checked={Boolean(c.showFilters)}
                    onChange={(e) => setContentField("showFilters", e.target.checked)}
                  />
                  <span>Filter Pills</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#252525]">
                  <input
                    type="checkbox"
                    checked={Boolean(c.showLoadMore)}
                    onChange={(e) => setContentField("showLoadMore", e.target.checked)}
                  />
                  <span>Load More Btn</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#252525]">
                  <input
                    type="checkbox"
                    checked={c.showImage !== false}
                    onChange={(e) => setContentField("showImage", e.target.checked)}
                  />
                  <span>Show Image</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#252525]">
                  <input
                    type="checkbox"
                    checked={c.showBadge !== false}
                    onChange={(e) => setContentField("showBadge", e.target.checked)}
                  />
                  <span>Show Badge</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#252525]">
                  <input
                    type="checkbox"
                    checked={c.showExcerpt !== false}
                    onChange={(e) => setContentField("showExcerpt", e.target.checked)}
                  />
                  <span>Show Excerpt</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Card Hover Style</label>
                  <select
                    value={String(c.cardHoverEffect || "lift")}
                    onChange={(e) => setContentField("cardHoverEffect", e.target.value)}
                    className={inputCls}
                  >
                    <option value="lift">Subtle Lift</option>
                    <option value="border-lime">Lime Border Glow</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>CTA Label</label>
                  <input
                    value={String(c.ctaText || "Explore Details")}
                    onChange={(e) => setContentField("ctaText", e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {node.type === "services-grid" || node.type === "projects-grid" ? (
            <div>
              <label className={labelCls}>Max Items to Show</label>
              <input
                type="number"
                min={1}
                max={12}
                value={Number(c.limit || 6)}
                onChange={(e) => setContentField("limit", Number(e.target.value))}
                className={inputCls}
              />
            </div>
          ) : null}

          {node.type === "html" ? (
            <div>
              <label className={labelCls}>Custom HTML Snippet</label>
              <textarea
                rows={7}
                disabled={Boolean(node.locked)}
                value={String(c.html || "")}
                onChange={(e) => setContentField("html", e.target.value)}
                className={cn(inputCls, "font-mono")}
              />
            </div>
          ) : null}

          {node.type === "component-instance" ? (
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Linked Master Component</label>
                <select
                  disabled={Boolean(node.locked)}
                  value={String(c.componentId || "")}
                  onChange={(e) => {
                    const selected = componentsList.find(
                      (cmp) => cmp.id === e.target.value
                    );
                    if (!selected) return;
                    onUpdateNode((prev) => ({
                      ...prev,
                      name: selected.name,
                      content: {
                        ...(prev.content || {}),
                        componentId: selected.id,
                        componentName: selected.name,
                        variantId: "",
                        propValues: {},
                      },
                    }));
                  }}
                  className={inputCls}
                >
                  <option value="">Choose Reusable Component...</option>
                  {componentsList.map((cmp) => (
                    <option key={cmp.id} value={cmp.id}>
                      {cmp.name} ({cmp.category})
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const activeComp = componentsList.find(
                  (cmp) => cmp.id === String(c.componentId || "")
                );
                if (!activeComp) return null;
                const propValues = (c.propValues || {}) as Record<string, string>;

                return (
                  <div className="space-y-3 pt-2 border-t border-[#252525]/10">
                    {activeComp.variants.length > 0 ? (
                      <div>
                        <label className={labelCls}>Component Variant</label>
                        <select
                          value={String(c.variantId || "")}
                          onChange={(e) =>
                            setContentField("variantId", e.target.value)
                          }
                          className={inputCls}
                        >
                          <option value="">Default Master Styling</option>
                          {activeComp.variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}

                    {activeComp.exposedProps.length > 0 ? (
                      <div className="space-y-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
                          Instance Content Overrides
                        </p>
                        {activeComp.exposedProps.map((prop) => {
                          const val =
                            propValues[prop.key] ?? prop.defaultValue ?? "";
                          return (
                            <div key={prop.id}>
                              <label className={labelCls}>{prop.label}</label>
                              {prop.fieldType === "textarea" ? (
                                <textarea
                                  rows={2}
                                  value={val}
                                  onChange={(e) =>
                                    setContentField("propValues", {
                                      ...propValues,
                                      [prop.key]: e.target.value,
                                    })
                                  }
                                  className={inputCls}
                                />
                              ) : (
                                <input
                                  value={val}
                                  onChange={(e) =>
                                    setContentField("propValues", {
                                      ...propValues,
                                      [prop.key]: e.target.value,
                                    })
                                  }
                                  className={inputCls}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-2 pt-2">
                      {onEditMasterComponent ? (
                        <button
                          type="button"
                          onClick={() => onEditMasterComponent(activeComp.id)}
                          className="w-full py-2 px-3 rounded-xl bg-[#000000] text-[#D5F36A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#1A1A1A] cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Edit Master Component</span>
                        </button>
                      ) : null}
                      {onDetachComponent ? (
                        <button
                          type="button"
                          onClick={() => onDetachComponent(node, activeComp)}
                          className="w-full py-1.5 px-3 rounded-xl border border-[#252525]/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#000000] cursor-pointer"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          <span>Detach Instance</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* LAYOUT TAB (Flexbox Container & Flex Item System) */}
      {subTab === "layout" ? (
        <FlexLayoutControls
          node={node}
          parentNode={parentNode}
          viewport={viewport}
          activeCustomMaxWidthPx={activeCustomMaxWidthPx}
          effectiveStyle={effectiveStyle}
          onSetStyleProp={setStyleProp}
          onBatchStyleUpdate={applyStyleUpdates}
          onSetContentField={setContentField}
          onInsertPresetContainer={onInsertPresetContainer}
          onResetViewportOverrides={resetResponsiveOverrides}
          onUpdateCustomBreakpoints={updateCustomBreakpoints}
          onSelectCustomBreakpointWidth={onSelectCustomBreakpointWidth}
        />
      ) : null}

      {/* STYLE TAB (Unified & Responsive-Aware) */}
      {subTab === "style" ? (
        <div className="space-y-4">
          {/* Responsive Status Banner */}
          <div className="p-2.5 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#000000]">
              {viewport === "desktop" ? (
                <Monitor className="w-3.5 h-3.5" />
              ) : viewport === "tablet" ? (
                <Tablet className="w-3.5 h-3.5" />
              ) : (
                <Smartphone className="w-3.5 h-3.5" />
              )}
              Editing: {viewport.toUpperCase()}
            </span>
            {viewport !== "desktop" ? (
              <button
                type="button"
                onClick={resetResponsiveOverrides}
                className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
              >
                Reset {viewport}
              </button>
            ) : null}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onCopyStyle}
              className="flex-1 py-1.5 px-2 rounded-lg border border-[#252525]/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:border-[#000000] cursor-pointer"
            >
              <Paintbrush className="w-3 h-3" /> Copy Styles
            </button>
            <button
              type="button"
              disabled={!hasCopiedStyle || Boolean(node.locked)}
              onClick={onPasteStyle}
              className="flex-1 py-1.5 px-2 rounded-lg border border-[#252525]/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:border-[#000000] cursor-pointer disabled:opacity-40"
            >
              <ClipboardPaste className="w-3 h-3" /> Paste Styles
            </button>
            <button
              type="button"
              disabled={Boolean(node.locked)}
              onClick={() =>
                onUpdateNode((prev) => ({
                  ...prev,
                  styles: {},
                  responsive: undefined,
                }))
              }
              title="Reset all styles"
              className="p-1.5 rounded-lg border border-[#252525]/20 text-[#252525]/70 hover:text-red-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Typography */}
          <div className="space-y-2 pt-2 border-t border-[#252525]/10">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
              Typography &amp; Alignment
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Font Family</label>
                <select
                  value={effectiveStyle.fontFamily || ""}
                  onChange={(e) =>
                    setStyleProp(
                      "fontFamily",
                      (e.target.value || undefined) as StudioStyleProps["fontFamily"]
                    )
                  }
                  className={inputCls}
                >
                  <option value="">Default</option>
                  <option value="display">Display (Archivo)</option>
                  <option value="sans">Body (Instrument)</option>
                  <option value="accent">Accent (Caveat)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Text Size</label>
                <select
                  value={effectiveStyle.fontSize || ""}
                  onChange={(e) =>
                    setStyleProp("fontSize", e.target.value || undefined)
                  }
                  className={inputCls}
                >
                  <option value="">Default</option>
                  <option value="xs">XS</option>
                  <option value="sm">Small</option>
                  <option value="base">Base</option>
                  <option value="lg">Large</option>
                  <option value="xl">XL</option>
                  <option value="2xl">2XL</option>
                  <option value="3xl">3XL</option>
                  <option value="4xl">4XL Hero</option>
                  <option value="5xl">5XL Display</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Weight</label>
                <select
                  value={effectiveStyle.fontWeight || ""}
                  onChange={(e) =>
                    setStyleProp("fontWeight", e.target.value || undefined)
                  }
                  className={inputCls}
                >
                  <option value="">Default</option>
                  <option value="normal">Regular</option>
                  <option value="medium">Medium</option>
                  <option value="semibold">Semibold</option>
                  <option value="bold">Bold</option>
                  <option value="extrabold">Extra Bold</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Align</label>
                <div className="grid grid-cols-4 gap-1">
                  {(["left", "center", "right", "justify"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setStyleProp("textAlign", a)}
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
            </div>
            <div>
              <label className={labelCls}>
                Text Color{" "}
                {viewport !== "desktop" && breakpointOverrides.textColor
                  ? `(Overridden)`
                  : ""}
              </label>
              <div className="flex flex-wrap gap-1.5 items-center">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setStyleProp("textColor", hex)}
                    className={cn(
                      "w-6 h-6 rounded-full border cursor-pointer",
                      effectiveStyle.textColor === hex
                        ? "ring-2 ring-offset-1 ring-[#000000]"
                        : "border-[#252525]/25"
                    )}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  value={effectiveStyle.textColor || ""}
                  onChange={(e) =>
                    setStyleProp("textColor", e.target.value || undefined)
                  }
                  placeholder="#HEX"
                  className="w-20 px-2 py-1 rounded border border-[#252525]/20 text-[11px] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Background Engine */}
          <div className="space-y-2 pt-2 border-t border-[#252525]/10">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
              Background, Gradient &amp; Blend
            </p>
            <div>
              <label className={labelCls}>Background Type</label>
              <select
                value={effectiveStyle.backgroundMode || "none"}
                onChange={(e) =>
                  setStyleProp(
                    "backgroundMode",
                    e.target.value as StudioStyleProps["backgroundMode"]
                  )
                }
                className={inputCls}
              >
                <option value="none">None / Inherit</option>
                <option value="solid">Solid Color</option>
                <option value="linear-gradient">Linear Gradient</option>
                <option value="radial-gradient">Radial Gradient</option>
                <option value="conic-gradient">Conic Gradient</option>
                <option value="image">Image + Overlay</option>
              </select>
            </div>

            {effectiveStyle.backgroundMode === "solid" ? (
              <div className="flex flex-wrap gap-1.5 items-center">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setStyleProp("backgroundColor", hex)}
                    className={cn(
                      "w-6 h-6 rounded-full border cursor-pointer",
                      effectiveStyle.backgroundColor === hex
                        ? "ring-2 ring-offset-1 ring-[#000000]"
                        : "border-[#252525]/25"
                    )}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  value={effectiveStyle.backgroundColor || ""}
                  onChange={(e) =>
                    setStyleProp("backgroundColor", e.target.value || undefined)
                  }
                  placeholder="#HEX"
                  className="w-24 px-2 py-1 rounded border border-[#252525]/20 text-[11px] font-mono"
                />
              </div>
            ) : null}

            {effectiveStyle.backgroundMode === "linear-gradient" ||
            effectiveStyle.backgroundMode === "radial-gradient" ||
            effectiveStyle.backgroundMode === "conic-gradient" ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {GRADIENT_PRESETS.map((g) => (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => setStyleProp("gradientCss", g.css)}
                      className="px-2 py-1 rounded border border-[#252525]/15 text-[10px] hover:border-[#000000] cursor-pointer"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={effectiveStyle.gradientCss || ""}
                  onChange={(e) => setStyleProp("gradientCss", e.target.value)}
                  placeholder="linear-gradient(135deg, #000000 0%, #D5F36A 100%)"
                  className={cn(inputCls, "font-mono")}
                />
              </div>
            ) : null}

            {effectiveStyle.backgroundMode === "image" ? (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <input
                    value={effectiveStyle.backgroundImageUrl || ""}
                    onChange={(e) =>
                      setStyleProp("backgroundImageUrl", e.target.value)
                    }
                    placeholder="/images/..."
                    className={inputCls}
                  />
                  <label className="px-2 py-1 rounded bg-[#000000] text-[#D5F36A] text-[10px] font-bold cursor-pointer">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUpload(e.target.files?.[0], (url) =>
                          setStyleProp("backgroundImageUrl", url)
                        )
                      }
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={effectiveStyle.overlayColor || ""}
                    onChange={(e) => setStyleProp("overlayColor", e.target.value)}
                    placeholder="Overlay #000000"
                    className={inputCls}
                  />
                  <input
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={effectiveStyle.overlayOpacity ?? 0.4}
                    onChange={(e) =>
                      setStyleProp("overlayOpacity", Number(e.target.value))
                    }
                    placeholder="Opacity 0-1"
                    className={inputCls}
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label className={labelCls}>Blend Mode</label>
              <select
                value={effectiveStyle.blendMode || "normal"}
                onChange={(e) =>
                  setStyleProp(
                    "blendMode",
                    e.target.value as StudioStyleProps["blendMode"]
                  )
                }
                className={inputCls}
              >
                <option value="normal">Normal</option>
                <option value="multiply">Multiply</option>
                <option value="screen">Screen</option>
                <option value="overlay">Overlay</option>
                <option value="darken">Darken</option>
                <option value="lighten">Lighten</option>
                <option value="soft-light">Soft Light</option>
              </select>
            </div>
          </div>

          {/* Layout & Spacing */}
          <div className="space-y-2 pt-2 border-t border-[#252525]/10">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
              Spacing, Layout &amp; Border
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {(["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"] as const).map(
                (prop) => (
                  <div key={prop}>
                    <label className={labelCls}>
                      P-{prop.replace("padding", "")[0]}
                    </label>
                    <input
                      type="number"
                      value={effectiveStyle[prop] ?? ""}
                      onChange={(e) =>
                        setStyleProp(
                          prop,
                          e.target.value === "" ? undefined : Number(e.target.value)
                        )
                      }
                      className={inputCls}
                    />
                  </div>
                )
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Margin Top (px)</label>
                <input
                  type="number"
                  value={effectiveStyle.marginTop ?? ""}
                  onChange={(e) =>
                    setStyleProp(
                      "marginTop",
                      e.target.value === "" ? undefined : Number(e.target.value)
                    )
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Margin Bottom (px)</label>
                <input
                  type="number"
                  value={effectiveStyle.marginBottom ?? ""}
                  onChange={(e) =>
                    setStyleProp(
                      "marginBottom",
                      e.target.value === "" ? undefined : Number(e.target.value)
                    )
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={labelCls}>Border px</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={effectiveStyle.borderWidth ?? ""}
                  onChange={(e) =>
                    setStyleProp(
                      "borderWidth",
                      e.target.value === "" ? undefined : Number(e.target.value)
                    )
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Radius</label>
                <input
                  value={effectiveStyle.borderRadius || ""}
                  onChange={(e) =>
                    setStyleProp("borderRadius", e.target.value || undefined)
                  }
                  placeholder="16px"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Shadow</label>
                <select
                  value={effectiveStyle.boxShadow || "none"}
                  onChange={(e) =>
                    setStyleProp(
                      "boxShadow",
                      e.target.value as StudioStyleProps["boxShadow"]
                    )
                  }
                  className={inputCls}
                >
                  <option value="none">None</option>
                  <option value="sm">Soft</option>
                  <option value="md">Medium</option>
                  <option value="lg">Deep</option>
                  <option value="glow">Lime Glow</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Border Color</label>
                <input
                  value={effectiveStyle.borderColor || ""}
                  onChange={(e) =>
                    setStyleProp("borderColor", e.target.value || undefined)
                  }
                  placeholder="rgba(0,0,0,0.15)"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Hover Effect</label>
                <select
                  value={effectiveStyle.hoverEffect || "none"}
                  onChange={(e) =>
                    setStyleProp(
                      "hoverEffect",
                      e.target.value as StudioStyleProps["hoverEffect"]
                    )
                  }
                  className={inputCls}
                >
                  <option value="none">None</option>
                  <option value="lift">Card Lift</option>
                  <option value="scale">Subtle Scale</option>
                  <option value="glow">Lime Glow</option>
                  <option value="tilt">3D Hover Tilt</option>
                  <option value="border-accent">Accent Border</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#252525]/10">
              <div>
                <label className={labelCls}>Entrance</label>
                <select
                  value={effectiveStyle.entranceAnimation || "none"}
                  onChange={(e) =>
                    setStyleProp(
                      "entranceAnimation",
                      e.target.value as StudioStyleProps["entranceAnimation"]
                    )
                  }
                  className={inputCls}
                >
                  <option value="none">None</option>
                  <option value="fade-in">Fade In</option>
                  <option value="fade-up">Fade Up</option>
                  <option value="fade-down">Fade Down</option>
                  <option value="zoom-in">Zoom In</option>
                  <option value="slide-left">Slide Left</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Duration ms</label>
                <input
                  type="number"
                  min={150}
                  max={2500}
                  step={50}
                  value={effectiveStyle.animationDurationMs ?? 550}
                  onChange={(e) =>
                    setStyleProp(
                      "animationDurationMs",
                      Number(e.target.value || 550)
                    )
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Delay ms</label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  step={50}
                  value={effectiveStyle.animationDelayMs ?? 0}
                  onChange={(e) =>
                    setStyleProp(
                      "animationDelayMs",
                      Number(e.target.value || 0)
                    )
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ADVANCED TAB */}
      {subTab === "advanced" ? (
        <div className="space-y-3.5">
          <div>
            <label className={labelCls}>Element Name (in Navigator)</label>
            <input
              value={node.name}
              onChange={(e) =>
                onUpdateNode((prev) => ({
                  ...prev,
                  name: e.target.value || prev.name,
                }))
              }
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#252525]/10">
            <label className={labelCls}>Responsive Visibility</label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(adv.hideOnDesktop)}
                onChange={(e) => setAdvField("hideOnDesktop", e.target.checked)}
              />
              <span>Hide on Desktop</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(adv.hideOnTablet)}
                onChange={(e) => setAdvField("hideOnTablet", e.target.checked)}
              />
              <span>Hide on Tablet</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(adv.hideOnMobile)}
                onChange={(e) => setAdvField("hideOnMobile", e.target.checked)}
              />
              <span>Hide on Mobile</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#252525]/10">
            <div>
              <label className={labelCls}>CSS ID</label>
              <input
                value={adv.cssId || ""}
                onChange={(e) => setAdvField("cssId", e.target.value)}
                placeholder="pricing-anchor"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>CSS Classes</label>
              <input
                value={adv.cssClasses || ""}
                onChange={(e) => setAdvField("cssClasses", e.target.value)}
                placeholder="custom-card"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Z-Index</label>
              <input
                type="number"
                value={effectiveStyle.zIndex ?? ""}
                onChange={(e) =>
                  setStyleProp(
                    "zIndex",
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Overflow</label>
              <select
                value={effectiveStyle.overflow || "visible"}
                onChange={(e) =>
                  setStyleProp(
                    "overflow",
                    e.target.value as StudioStyleProps["overflow"]
                  )
                }
                className={inputCls}
              >
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
                <option value="auto">Auto Scroll</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Element Scoped Custom CSS</label>
            <textarea
              rows={4}
              value={adv.customCss || ""}
              onChange={(e) => setAdvField("customCss", e.target.value)}
              placeholder="selector { box-shadow: 0 20px 40px rgba(0,0,0,0.12); }"
              className={cn(inputCls, "font-mono")}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
