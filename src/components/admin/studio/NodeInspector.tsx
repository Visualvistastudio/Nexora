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
  FolderOpen,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DEFAULT_SERVICES, DEFAULT_PROJECTS } from "@/lib/default-data";
import { resolveEffectiveStyle } from "@/lib/studio/style-resolver";
import { isContainerNodeType } from "@/lib/studio/tree";
import { FlexLayoutControls } from "@/components/admin/studio/FlexLayoutControls";
import { DynamicBindingSelect } from "@/components/admin/studio/DynamicBindingSelect";
import type { StructuralFlexPresetId } from "@/lib/studio/layout-presets";
import type { BuilderComponentRecord } from "@/lib/studio/theme-types";
import type { RegisteredRuntimeWidget } from "@/lib/plugins-sdk/types";
import type {
  StudioAdvancedProps,
  StudioBreakpoint,
  StudioCustomBreakpoint,
  StudioInspectorTab,
  StudioNode,
  StudioStyleProps,
  StudioTextAnimationType,
  StudioTextSegment,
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
  onOpenMediaPicker?: (opts: {
    title?: string;
    allowedKinds?: Array<"IMAGE" | "VIDEO" | "ICON" | "MODEL_3D" | "DOCUMENT">;
    onSelect: (url: string) => void;
  }) => void;
  onConvertGridToCards?: (node: StudioNode) => void;
  componentsList?: BuilderComponentRecord[];
  onSaveAsComponent?: (node: StudioNode) => void;
  onEditMasterComponent?: (componentId: string) => void;
  onDetachComponent?: (
    instanceNode: StudioNode,
    componentDef: BuilderComponentRecord
  ) => void;
  dynamicTypes?: Array<{ key: string; pluralName: string }>;
  allDocumentIds?: string[];
  registeredWidgets?: RegisteredRuntimeWidget[];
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
  onOpenMediaPicker,
  onConvertGridToCards,
  componentsList = [],
  onSaveAsComponent,
  onEditMasterComponent,
  onDetachComponent,
  dynamicTypes = [],
  allDocumentIds = [],
  registeredWidgets = [],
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
            <div className="space-y-2.5">
              <div>
                <label className={labelCls}>Card Content Alignment</label>
                <div className="grid grid-cols-3 gap-1">
                  {(["left", "center", "right"] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      disabled={Boolean(node.locked)}
                      onClick={() => setContentField("contentAlign", dir)}
                      className={cn(
                        "py-1.5 rounded-lg text-[11px] font-bold uppercase border cursor-pointer",
                        String(c.contentAlign || "left") === dir
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white text-[#252525] border-[#252525]/15 hover:border-[#000000]"
                      )}
                    >
                      {dir}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Surface Style</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.cardVariant || "auto")}
                    onChange={(e) => setContentField("cardVariant", e.target.value)}
                    className={inputCls}
                  >
                    <option value="auto">Section Auto</option>
                    <option value="minimal">Minimal</option>
                    <option value="elevated">Elevated White</option>
                    <option value="dark">Obsidian Dark</option>
                    <option value="lime">Nexora Lime</option>
                    <option value="glass">Frosted Glass</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Card Shape</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.shapePreset || ""}
                    onChange={(e) =>
                      setStyleProp(
                        "shapePreset",
                        (e.target.value || undefined) as StudioStyleProps["shapePreset"]
                      )
                    }
                    className={inputCls}
                  >
                    <option value="">Rounded Default</option>
                    <option value="sharp">Sharp Square</option>
                    <option value="squircle">Squircle</option>
                    <option value="pill">Pill</option>
                    <option value="arch">Arch</option>
                    <option value="cut-corner">Cut Corner</option>
                    <option value="hexagon">Hexagon</option>
                    <option value="blob">Organic Blob</option>
                    <option value="custom">Custom clip-path</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Badge Label (Optional)</label>
                <input
                  disabled={Boolean(node.locked)}
                  value={String(c.badge || "")}
                  onChange={(e) => setContentField("badge", e.target.value)}
                  placeholder="FEATURED"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Card Top Image (Optional)</label>
                <div className="flex gap-1.5">
                  <input
                    disabled={Boolean(node.locked)}
                    value={String(c.topImageUrl || "")}
                    onChange={(e) => setContentField("topImageUrl", e.target.value)}
                    placeholder="/api/media/..."
                    className={inputCls}
                  />
                  {onOpenMediaPicker ? (
                    <button
                      type="button"
                      disabled={Boolean(node.locked)}
                      onClick={() =>
                        onOpenMediaPicker({
                          title: "Pick Card Top Image",
                          allowedKinds: ["IMAGE", "ICON"],
                          onSelect: (url) => setContentField("topImageUrl", url),
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      Media
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Card Icon</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.icon || "")}
                    onChange={(e) => setContentField("icon", e.target.value)}
                    className={inputCls}
                  >
                    <option value="">None</option>
                    <option value="sparkles">Sparkles</option>
                    <option value="zap">Zap</option>
                    <option value="shield">Shield</option>
                    <option value="target">Target</option>
                    <option value="layers">Layers</option>
                    <option value="chart">Analytics</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Custom Icon / SVG</label>
                  <div className="flex gap-1">
                    <input
                      disabled={Boolean(node.locked)}
                      value={String(c.iconCustomUrl || "")}
                      onChange={(e) => setContentField("iconCustomUrl", e.target.value)}
                      placeholder="/api/media/..."
                      className={inputCls}
                    />
                    {onOpenMediaPicker ? (
                      <button
                        type="button"
                        disabled={Boolean(node.locked)}
                        onClick={() =>
                          onOpenMediaPicker({
                            title: "Pick Card Icon",
                            allowedKinds: ["ICON", "IMAGE"],
                            onSelect: (url) => setContentField("iconCustomUrl", url),
                          })
                        }
                        className="px-2 py-1 rounded bg-[#000000] text-[#D5F36A] text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Pick
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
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
                  Click any child text, icon, or button inside this card to customize its content and styles individually.
                </p>
              </div>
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
              <RichTextAndAnimationControls
                c={c}
                plainText={String(c.text || "")}
                locked={Boolean(node.locked)}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
              />
            </>
          ) : null}

          {node.type === "text" ? (
            <div className="space-y-3">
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
              <RichTextAndAnimationControls
                c={c}
                plainText={String(c.text || "")}
                locked={Boolean(node.locked)}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
              />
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
              <div className="grid grid-cols-2 gap-2">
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
                <div>
                  <label className={labelCls}>Icon Side</label>
                  <select
                    disabled={Boolean(node.locked)}
                    value={String(c.iconPosition || "right")}
                    onChange={(e) => setContentField("iconPosition", e.target.value)}
                    className={inputCls}
                  >
                    <option value="right">Right Arrow</option>
                    <option value="left">Left Arrow</option>
                    <option value="none">No Icon</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <label className={labelCls}>Button Fill</label>
                  <input
                    type="color"
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.backgroundColor || "#D5F36A"}
                    onChange={(e) => setStyleProp("backgroundColor", e.target.value)}
                    className="w-full h-8 rounded border border-black/15 cursor-pointer"
                  />
                </div>
                <div>
                  <label className={labelCls}>Label Color</label>
                  <input
                    type="color"
                    disabled={Boolean(node.locked)}
                    value={effectiveStyle.textColor || "#000000"}
                    onChange={(e) => setStyleProp("textColor", e.target.value)}
                    className="w-full h-8 rounded border border-black/15 cursor-pointer"
                  />
                </div>
                <div>
                  <label className={labelCls}>Border Color</label>
                  <input
                    type="color"
                    disabled={Boolean(node.locked)}
                    value={String(c.borderColor || effectiveStyle.borderColor || "#000000")}
                    onChange={(e) => {
                      setContentField("borderColor", e.target.value);
                      setStyleProp("borderColor", e.target.value);
                    }}
                    className="w-full h-8 rounded border border-black/15 cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 text-xs text-[#252525]">
                  <input
                    type="checkbox"
                    disabled={Boolean(node.locked)}
                    checked={Boolean(c.fullWidth)}
                    onChange={(e) => setContentField("fullWidth", e.target.checked)}
                  />
                  <span>Full Width</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs text-[#252525]">
                  <input
                    type="checkbox"
                    disabled={Boolean(node.locked)}
                    checked={Boolean(c.openInNewTab)}
                    onChange={(e) => setContentField("openInNewTab", e.target.checked)}
                  />
                  <span>New Tab</span>
                </label>
              </div>
            </>
          ) : null}

          {node.type === "image" ? (
            <>
              <div>
                <label className={labelCls}>Image URL or Media Library</label>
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
                {onOpenMediaPicker ? (
                  <button
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() =>
                      onOpenMediaPicker({
                        title: "Select Image or Icon from Media Library",
                        allowedKinds: ["IMAGE", "ICON"],
                        onSelect: (url) => setContentField("url", url),
                      })
                    }
                    className="mt-1.5 w-full py-1.5 px-2.5 rounded-lg border border-[#252525]/25 bg-[#F7F5EF] hover:border-[#000000] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Browse Website Media Library</span>
                  </button>
                ) : null}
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
                <div className="flex gap-1.5">
                  <input
                    disabled={Boolean(node.locked)}
                    value={String(c.url || "")}
                    onChange={(e) => setContentField("url", e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or /api/media/..."
                    className={inputCls}
                  />
                  <label className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3 h-3" />
                    <span>{uploading ? "..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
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
                {onOpenMediaPicker ? (
                  <button
                    type="button"
                    disabled={Boolean(node.locked)}
                    onClick={() =>
                      onOpenMediaPicker({
                        title: "Choose or Upload Video",
                        allowedKinds: ["VIDEO"],
                        onSelect: (url) => setContentField("url", url),
                      })
                    }
                    className="mt-1.5 w-full py-1.5 px-2.5 rounded-lg border border-[#252525]/25 bg-[#F7F5EF] hover:border-[#000000] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Browse Video Library</span>
                  </button>
                ) : null}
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
              {onOpenMediaPicker ? (
                <div>
                  <label className={labelCls}>Custom Icon / SVG (Optional)</label>
                  <div className="flex gap-1.5">
                    <input
                      value={String(c.iconCustomUrl || "")}
                      onChange={(e) => setContentField("iconCustomUrl", e.target.value)}
                      placeholder="/api/media/... or /logo.svg"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMediaPicker({
                          title: "Pick Custom Icon / SVG",
                          allowedKinds: ["ICON", "IMAGE"],
                          onSelect: (url) => setContentField("iconCustomUrl", url),
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Pick
                    </button>
                  </div>
                </div>
              ) : null}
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
              <div>
                <label className={labelCls}>Content Alignment</label>
                <div className="grid grid-cols-3 gap-1">
                  {(["left", "center", "right"] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      disabled={Boolean(node.locked)}
                      onClick={() => setContentField("contentAlign", dir)}
                      className={cn(
                        "py-1.5 rounded-lg text-[11px] font-bold uppercase border cursor-pointer",
                        String(c.contentAlign || "left") === dir
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-white text-[#252525] border-[#252525]/15"
                      )}
                    >
                      {dir}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className={labelCls}>Btn Bg</label>
                  <input
                    type="color"
                    disabled={Boolean(node.locked)}
                    value={String(c.buttonBgColor || "#D5F36A")}
                    onChange={(e) => setContentField("buttonBgColor", e.target.value)}
                    className="w-full h-7 rounded border border-black/15 cursor-pointer"
                  />
                </div>
                <div>
                  <label className={labelCls}>Btn Text</label>
                  <input
                    type="color"
                    disabled={Boolean(node.locked)}
                    value={String(c.buttonTextColor || "#000000")}
                    onChange={(e) => setContentField("buttonTextColor", e.target.value)}
                    className="w-full h-7 rounded border border-black/15 cursor-pointer"
                  />
                </div>
                <div>
                  <label className={labelCls}>Radius (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={String(c.buttonRadius ?? "9999")}
                    onChange={(e) => setContentField("buttonRadius", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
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
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Grid Columns</label>
                <select
                  value={Number(c.columns || 3)}
                  onChange={(e) => setContentField("columns", Number(e.target.value))}
                  className={inputCls}
                >
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                </select>
              </div>
              {((c.items as Array<{ value?: string; label?: string; detail?: string }>) || []).map(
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
                    <input
                      value={item.detail || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], detail: e.target.value };
                        setContentField("items", next);
                      }}
                      placeholder="Sub-detail (optional)"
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
              <CardAndButtonStyleControls
                c={{ ...c, contentAlign: c.contentAlign || "center" }}
                locked={Boolean(node.locked)}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
              />
            </div>
          ) : null}

          {node.type === "card-grid" ? (
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Columns</label>
                <select
                  value={Number(c.columns || 3)}
                  onChange={(e) => setContentField("columns", Number(e.target.value))}
                  className={inputCls}
                >
                  <option value={1}>1 Column</option>
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                </select>
              </div>
              {(
                (c.cards as Array<{
                  badge?: string;
                  title?: string;
                  description?: string;
                  imageUrl?: string;
                  icon?: string;
                  iconCustomUrl?: string;
                  buttonLabel?: string;
                  buttonHref?: string;
                  buttonBgColor?: string;
                  buttonTextColor?: string;
                }>) || []
              ).map((card, idx, arr) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-[#252525]/15 bg-[#F7F5EF] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase text-[#000000]">
                      Card #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setContentField(
                          "cards",
                          arr.filter((_, i) => i !== idx)
                        )
                      }
                      className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <input
                    value={card.badge || ""}
                    onChange={(e) => {
                      const next = [...arr];
                      next[idx] = { ...next[idx], badge: e.target.value };
                      setContentField("cards", next);
                    }}
                    placeholder="Badge (optional)"
                    className={inputCls}
                  />
                  <input
                    value={card.title || ""}
                    onChange={(e) => {
                      const next = [...arr];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setContentField("cards", next);
                    }}
                    placeholder="Card Heading"
                    className={inputCls}
                  />
                  <textarea
                    rows={2}
                    value={card.description || ""}
                    onChange={(e) => {
                      const next = [...arr];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setContentField("cards", next);
                    }}
                    placeholder="Card Body Text"
                    className={inputCls}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={card.buttonLabel || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], buttonLabel: e.target.value };
                        setContentField("cards", next);
                      }}
                      placeholder="Button Text"
                      className={inputCls}
                    />
                    <input
                      value={card.buttonHref || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], buttonHref: e.target.value };
                        setContentField("cards", next);
                      }}
                      placeholder="/link"
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className={labelCls}>Btn Bg</label>
                      <input
                        type="color"
                        value={card.buttonBgColor || String(c.buttonBgColor || "#D5F36A")}
                        onChange={(e) => {
                          const next = [...arr];
                          next[idx] = { ...next[idx], buttonBgColor: e.target.value };
                          setContentField("cards", next);
                        }}
                        className="w-full h-7 rounded border border-black/15 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Btn Text</label>
                      <input
                        type="color"
                        value={card.buttonTextColor || String(c.buttonTextColor || "#000000")}
                        onChange={(e) => {
                          const next = [...arr];
                          next[idx] = { ...next[idx], buttonTextColor: e.target.value };
                          setContentField("cards", next);
                        }}
                        className="w-full h-7 rounded border border-black/15 cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={card.imageUrl || ""}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...next[idx], imageUrl: e.target.value };
                        setContentField("cards", next);
                      }}
                      placeholder="Card Image URL (optional)"
                      className={inputCls}
                    />
                    {onOpenMediaPicker ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMediaPicker({
                            title: `Select Image for Card #${idx + 1}`,
                            allowedKinds: ["IMAGE", "ICON"],
                            onSelect: (url) => {
                              const next = [...arr];
                              next[idx] = { ...next[idx], imageUrl: url };
                              setContentField("cards", next);
                            },
                          })
                        }
                        className="px-2.5 py-1 rounded bg-[#000000] text-[#D5F36A] text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Media
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setContentField("cards", [
                    ...((c.cards as Array<Record<string, string>>) || []),
                    {
                      badge: "Feature",
                      title: "New Card Title",
                      description: "Describe the key benefit here.",
                      buttonLabel: "Learn More",
                      buttonHref: "/start-a-project",
                    },
                  ])
                }
                className="w-full py-1.5 rounded-lg border border-dashed border-[#252525]/30 text-xs font-semibold hover:border-[#000000] cursor-pointer"
              >
                + Add Card Item
              </button>
              <CardAndButtonStyleControls
                c={c}
                locked={Boolean(node.locked)}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
                onOpenMediaPicker={onOpenMediaPicker}
              />
              {onConvertGridToCards ? (
                <button
                  type="button"
                  disabled={Boolean(node.locked)}
                  onClick={() => onConvertGridToCards(node)}
                  className="w-full py-2 px-3 rounded-xl border border-[#000000] bg-[#F7F5EF] hover:bg-[#D5F36A] text-[#000000] text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Detach Into Individual Editable Cards
                </button>
              ) : null}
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
              <CardAndButtonStyleControls
                c={c}
                locked={Boolean(node.locked)}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
                onOpenMediaPicker={onOpenMediaPicker}
                showIconToggle
              />
            </div>
          ) : null}

          {node.type === "services-grid" || node.type === "projects-grid" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Max Items</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={Number(c.limit || (node.type === "projects-grid" ? 3 : 6))}
                    onChange={(e) => setContentField("limit", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Columns</label>
                  <select
                    value={Number(c.columns || 3)}
                    onChange={(e) => setContentField("columns", Number(e.target.value))}
                    className={inputCls}
                  >
                    <option value={1}>1 Column</option>
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                    <option value={4}>4 Columns</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Default Button Text</label>
                <input
                  value={String(
                    c.ctaLabel ||
                      (node.type === "projects-grid"
                        ? "View Case Study"
                        : "Explore Service")
                  )}
                  onChange={(e) => setContentField("ctaLabel", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={c.showBadge !== false}
                    onChange={(e) => setContentField("showBadge", e.target.checked)}
                  />
                  <span>Badge</span>
                </label>
                {node.type === "projects-grid" ? (
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={c.showImage !== false}
                      onChange={(e) => setContentField("showImage", e.target.checked)}
                    />
                    <span>Cover Image</span>
                  </label>
                ) : (
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(c.showIcon)}
                      onChange={(e) => setContentField("showIcon", e.target.checked)}
                    />
                    <span>Card Icon</span>
                  </label>
                )}
              </div>

              <CardAndButtonStyleControls
                c={c}
                locked={Boolean(node.locked)}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
                onOpenMediaPicker={onOpenMediaPicker}
                showIconToggle={node.type === "services-grid"}
              />

              <GridItemOverridesEditor
                kind={node.type === "projects-grid" ? "projects" : "services"}
                c={c}
                labelCls={labelCls}
                inputCls={inputCls}
                setContentField={setContentField}
                onOpenMediaPicker={onOpenMediaPicker}
              />

              {onConvertGridToCards ? (
                <button
                  type="button"
                  disabled={Boolean(node.locked)}
                  onClick={() => onConvertGridToCards(node)}
                  className="w-full py-2 px-3 rounded-xl border border-[#000000] bg-[#F7F5EF] hover:bg-[#D5F36A] text-[#000000] text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Detach Into Individual Editable Cards
                </button>
              ) : null}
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

          {node.type === "css" ? (
            <div className="space-y-2">
              <label className={labelCls}>Custom CSS Rules</label>
              <textarea
                rows={8}
                disabled={Boolean(node.locked)}
                value={String(c.css || "")}
                onChange={(e) => setContentField("css", e.target.value)}
                placeholder=".my-selector { color: #000; }"
                className={cn(inputCls, "font-mono")}
              />
              <p className="text-[10px] text-[#252525]/60">
                Sanitized against javascript:/@import rules automatically.
              </p>
            </div>
          ) : null}

          {node.type === "js" ? (
            <div className="space-y-2.5">
              <label className={labelCls}>Isolated Client JS Block</label>
              <textarea
                rows={8}
                disabled={Boolean(node.locked)}
                value={String(c.js || "")}
                onChange={(e) => setContentField("js", e.target.value)}
                placeholder="// Executed safely on live pages in try/catch"
                className={cn(inputCls, "font-mono")}
              />
              <label className="flex items-center gap-2 text-xs text-[#252525]">
                <input
                  type="checkbox"
                  checked={Boolean(c.runInPreview)}
                  onChange={(e) => setContentField("runInPreview", e.target.checked)}
                />
                <span>Also execute inside Editor Preview</span>
              </label>
              <p className="text-[10px] text-[#252525]/60">
                Wrapped inside an isolated try/catch runtime so exceptions cannot break the visual editor.
              </p>
            </div>
          ) : null}

          {node.type === "3d-scroll-experience" ? (
            <div className="space-y-2.5">
              <div>
                <label className={labelCls}>Badge</label>
                <input
                  value={String(c.badge || "")}
                  onChange={(e) => setContentField("badge", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Headline</label>
                <input
                  value={String(c.headline || "")}
                  onChange={(e) => setContentField("headline", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Subtitle</label>
                <textarea
                  rows={2}
                  value={String(c.subtitle || "")}
                  onChange={(e) => setContentField("subtitle", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Max Tilt Deg</label>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    value={Number(c.maxRotateDeg ?? 18)}
                    onChange={(e) => setContentField("maxRotateDeg", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Z Depth (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={Number(c.depthPx ?? 65)}
                    onChange={(e) => setContentField("depthPx", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Stage Image URL (Optional)</label>
                <input
                  value={String(c.imageUrl || "")}
                  onChange={(e) => setContentField("imageUrl", e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            </div>
          ) : null}

          {node.type === "3d-card" ? (
            <div className="space-y-2.5">
              <div>
                <label className={labelCls}>Eyebrow</label>
                <input
                  value={String(c.eyebrow || "")}
                  onChange={(e) => setContentField("eyebrow", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Title</label>
                <input
                  value={String(c.title || "")}
                  onChange={(e) => setContentField("title", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={2}
                  value={String(c.body || "")}
                  onChange={(e) => setContentField("body", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Badge</label>
                  <input
                    value={String(c.badge || "")}
                    onChange={(e) => setContentField("badge", e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Max Tilt (deg)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={Number(c.maxTiltDeg ?? 14)}
                    onChange={(e) => setContentField("maxTiltDeg", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Card Bg</label>
                  <input
                    type="color"
                    value={String(c.bgColor || "#000000")}
                    onChange={(e) => setContentField("bgColor", e.target.value)}
                    className="w-full h-8 rounded border border-black/15 cursor-pointer"
                  />
                </div>
                <div>
                  <label className={labelCls}>Accent Glow</label>
                  <input
                    type="color"
                    value={String(c.accentColor || "#D5F36A")}
                    onChange={(e) => setContentField("accentColor", e.target.value)}
                    className="w-full h-8 rounded border border-black/15 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          ) : null}

          {node.type === "3d-object-viewer" ? (
            <div className="space-y-2.5">
              <div>
                <label className={labelCls}>3D Model URL (.glb / .gltf)</label>
                <div className="flex gap-1.5">
                  <input
                    value={String(c.modelUrl || "")}
                    onChange={(e) => setContentField("modelUrl", e.target.value)}
                    placeholder="/api/media/... (blank uses shape preset)"
                    className={inputCls}
                  />
                  <label className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3 h-3" />
                    <span>{uploading ? "..." : "Upload"}</span>
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      disabled={Boolean(node.locked)}
                      className="hidden"
                      onChange={(e) =>
                        handleUpload(e.target.files?.[0], (url) =>
                          setContentField("modelUrl", url)
                        )
                      }
                    />
                  </label>
                </div>
                {onOpenMediaPicker ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker({
                        title: "Select 3D Model (.GLB / .GLTF)",
                        allowedKinds: ["MODEL_3D"],
                        onSelect: (url) => setContentField("modelUrl", url),
                      })
                    }
                    className="mt-1.5 w-full py-1.5 px-2.5 rounded-lg border border-[#252525]/25 bg-[#F7F5EF] hover:border-[#000000] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Browse 3D Assets</span>
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Fallback Geometry</label>
                  <select
                    value={String(c.shapePreset || "torusKnot")}
                    onChange={(e) => setContentField("shapePreset", e.target.value)}
                    className={inputCls}
                  >
                    <option value="torusKnot">Torus Knot</option>
                    <option value="icosahedron">Icosahedron</option>
                    <option value="torus">Torus Ring</option>
                    <option value="cube">Cube</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Height (px)</label>
                  <input
                    type="number"
                    min={220}
                    max={720}
                    value={Number(c.heightPx ?? 340)}
                    onChange={(e) => setContentField("heightPx", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs pt-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={c.autoRotate !== false}
                    onChange={(e) => setContentField("autoRotate", e.target.checked)}
                  />
                  <span>Auto Rotate</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(c.wireframe)}
                    onChange={(e) => setContentField("wireframe", e.target.checked)}
                  />
                  <span>Wireframe</span>
                </label>
              </div>
              <div>
                <label className={labelCls}>Caption</label>
                <input
                  value={String(c.caption || "")}
                  onChange={(e) => setContentField("caption", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          ) : null}

          {node.type === "3d-text" ? (
            <div className="space-y-2.5">
              <div>
                <label className={labelCls}>3D Extruded Headline</label>
                <input
                  value={String(c.text || "")}
                  onChange={(e) => setContentField("text", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Face Color</label>
                  <input
                    type="color"
                    value={String(c.color || "#000000")}
                    onChange={(e) => setContentField("color", e.target.value)}
                    className="w-full h-8 rounded border border-black/15"
                  />
                </div>
                <div>
                  <label className={labelCls}>Extrude Color</label>
                  <input
                    type="color"
                    value={String(c.depthColor || "#D5F36A")}
                    onChange={(e) => setContentField("depthColor", e.target.value)}
                    className="w-full h-8 rounded border border-black/15"
                  />
                </div>
                <div>
                  <label className={labelCls}>Depth Layers</label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={Number(c.extrudeDepth ?? 7)}
                    onChange={(e) => setContentField("extrudeDepth", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {node.type === "3d-scene" ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>WebGL Preset</label>
                  <select
                    value={String(c.scenePreset || "orbital-rings")}
                    onChange={(e) => setContentField("scenePreset", e.target.value)}
                    className={inputCls}
                  >
                    <option value="orbital-rings">Orbital Rings</option>
                    <option value="particle-field">Particle Field</option>
                    <option value="glass-cubes">Glass Cubes</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Height (px)</label>
                  <input
                    type="number"
                    min={240}
                    max={760}
                    value={Number(c.heightPx ?? 400)}
                    onChange={(e) => setContentField("heightPx", Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Overlay Headline</label>
                <input
                  value={String(c.headline || "")}
                  onChange={(e) => setContentField("headline", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Overlay Subtitle</label>
                <textarea
                  rows={2}
                  value={String(c.subtitle || "")}
                  onChange={(e) => setContentField("subtitle", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={String(c.ctaLabel || "")}
                  onChange={(e) => setContentField("ctaLabel", e.target.value)}
                  placeholder="CTA Label"
                  className={inputCls}
                />
                <input
                  value={String(c.ctaHref || "")}
                  onChange={(e) => setContentField("ctaHref", e.target.value)}
                  placeholder="#contact"
                  className={inputCls}
                />
              </div>
            </div>
          ) : null}

          {node.type === "3d-carousel" ||
          node.type === "3d-gallery" ||
          node.type === "accordion" ||
          node.type === "tabs" ||
          node.type === "marquee" ? (
            <div>
              <label className={labelCls}>Structured Items JSON</label>
              <textarea
                rows={7}
                defaultValue={JSON.stringify(c.items || [], null, 2)}
                onBlur={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    if (Array.isArray(parsed)) setContentField("items", parsed);
                  } catch {
                    // ignore invalid intermediate JSON
                  }
                }}
                className={cn(inputCls, "font-mono")}
              />
              <p className="text-[10px] text-[#252525]/60 mt-1">
                Edit valid JSON array items and blur/click outside to apply live.
              </p>
            </div>
          ) : null}

          {node.type === "progress-bar" ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className={labelCls}>Label</label>
                <input
                  value={String(c.label || "")}
                  onChange={(e) => setContentField("label", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Percentage</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={Number(c.percentage ?? 95)}
                  onChange={(e) => setContentField("percentage", Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Bar Color</label>
                <input
                  type="color"
                  value={String(c.barColor || "#D5F36A")}
                  onChange={(e) => setContentField("barColor", e.target.value)}
                  className="w-full h-8 rounded border border-black/15"
                />
              </div>
            </div>
          ) : null}

          {node.type === "counter" ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Target Value</label>
                <input
                  type="number"
                  value={Number(c.targetValue ?? 120)}
                  onChange={(e) => setContentField("targetValue", Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Suffix</label>
                <input
                  value={String(c.suffix || "+")}
                  onChange={(e) => setContentField("suffix", e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>Label</label>
                <input
                  value={String(c.label || "")}
                  onChange={(e) => setContentField("label", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          ) : null}

          {node.type === "rating" ? (
            <div className="space-y-2">
              <label className={labelCls}>Rating (0–5)</label>
              <input
                type="number"
                min={0}
                max={5}
                step={0.5}
                value={Number(c.rating ?? 5)}
                onChange={(e) => setContentField("rating", Number(e.target.value))}
                className={inputCls}
              />
              <label className={labelCls}>Caption</label>
              <input
                value={String(c.label || "")}
                onChange={(e) => setContentField("label", e.target.value)}
                className={inputCls}
              />
            </div>
          ) : null}

          {node.type === "pricing-table" ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={String(c.tierName || "")}
                  onChange={(e) => setContentField("tierName", e.target.value)}
                  placeholder="Tier Name"
                  className={inputCls}
                />
                <input
                  value={String(c.price || "")}
                  onChange={(e) => setContentField("price", e.target.value)}
                  placeholder="$4,500"
                  className={inputCls}
                />
                <input
                  value={String(c.period || "")}
                  onChange={(e) => setContentField("period", e.target.value)}
                  placeholder="/ month"
                  className={inputCls}
                />
                <input
                  value={String(c.badge || "")}
                  onChange={(e) => setContentField("badge", e.target.value)}
                  placeholder="Popular"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={String(c.ctaLabel || "")}
                  onChange={(e) => setContentField("ctaLabel", e.target.value)}
                  placeholder="CTA Label"
                  className={inputCls}
                />
                <input
                  value={String(c.ctaHref || "")}
                  onChange={(e) => setContentField("ctaHref", e.target.value)}
                  placeholder="#contact"
                  className={inputCls}
                />
              </div>
            </div>
          ) : null}

          {node.type === "countdown" || node.type === "breadcrumbs" || node.type === "search-bar" || node.type === "popup-trigger" ? (
            <div className="space-y-2">
              {node.type === "countdown" ? (
                <>
                  <label className={labelCls}>Heading</label>
                  <input
                    value={String(c.heading || "")}
                    onChange={(e) => setContentField("heading", e.target.value)}
                    className={inputCls}
                  />
                  <label className={labelCls}>Target ISO Timestamp</label>
                  <input
                    value={String(c.targetIso || "")}
                    onChange={(e) => setContentField("targetIso", e.target.value)}
                    placeholder="2027-01-01T00:00:00Z"
                    className={inputCls}
                  />
                </>
              ) : node.type === "breadcrumbs" ? (
                <>
                  <label className={labelCls}>Current Page Label</label>
                  <input
                    value={String(c.currentLabel || "")}
                    onChange={(e) => setContentField("currentLabel", e.target.value)}
                    className={inputCls}
                  />
                </>
              ) : node.type === "search-bar" ? (
                <>
                  <label className={labelCls}>Search Placeholder</label>
                  <input
                    value={String(c.placeholder || "")}
                    onChange={(e) => setContentField("placeholder", e.target.value)}
                    className={inputCls}
                  />
                  <label className={labelCls}>Target Route Path</label>
                  <input
                    value={String(c.targetPath || "/insights")}
                    onChange={(e) => setContentField("targetPath", e.target.value)}
                    className={inputCls}
                  />
                </>
              ) : (
                <>
                  <label className={labelCls}>Trigger Button Label</label>
                  <input
                    value={String(c.label || "")}
                    onChange={(e) => setContentField("label", e.target.value)}
                    className={inputCls}
                  />
                  <label className={labelCls}>Popup Slug (blank = first published)</label>
                  <input
                    value={String(c.popupSlug || "")}
                    onChange={(e) => setContentField("popupSlug", e.target.value)}
                    placeholder="promo-popup"
                    className={inputCls}
                  />
                </>
              )}
            </div>
          ) : null}

          {node.type.startsWith("plugin:") ? (
            <div className="space-y-3 pt-2 border-t border-black/10">
              {(() => {
                const pw = registeredWidgets.find((w) => w.fullType === node.type);
                if (!pw) {
                  return (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                      <strong>Plugin Inactive:</strong> This widget belongs to a deactivated plugin. Your configuration is preserved in page JSON; re-activate the plugin in the Plugins tab to edit and render live.
                    </div>
                  );
                }
                return pw.controls.map((ctrl) => {
                  const val = c[ctrl.key] ?? ctrl.defaultValue;
                  return (
                    <div key={ctrl.key}>
                      <label className={labelCls}>{ctrl.label}</label>
                      {ctrl.type === "textarea" ? (
                        <textarea
                          rows={3}
                          value={String(val ?? "")}
                          onChange={(e) => setContentField(ctrl.key, e.target.value)}
                          className={inputCls}
                        />
                      ) : ctrl.type === "toggle" ? (
                        <label className="inline-flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => setContentField(ctrl.key, e.target.checked)}
                          />
                          <span>{ctrl.helpText || "Enabled"}</span>
                        </label>
                      ) : ctrl.type === "select" ? (
                        <select
                          value={String(val ?? "")}
                          onChange={(e) => setContentField(ctrl.key, e.target.value)}
                          className={inputCls}
                        >
                          {(ctrl.options || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : ctrl.type === "color" ? (
                        <input
                          type="color"
                          value={String(val ?? "#000000")}
                          onChange={(e) => setContentField(ctrl.key, e.target.value)}
                          className="w-full h-8 rounded border border-black/15"
                        />
                      ) : (
                        <input
                          type={ctrl.type === "number" || ctrl.type === "range" ? "number" : "text"}
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.step}
                          value={String(val ?? "")}
                          onChange={(e) =>
                            setContentField(
                              ctrl.key,
                              ctrl.type === "number" || ctrl.type === "range"
                                ? Number(e.target.value)
                                : e.target.value
                            )
                          }
                          className={inputCls}
                        />
                      )}
                      {ctrl.helpText ? (
                        <p className="text-[10px] text-[#252525]/60 mt-0.5">{ctrl.helpText}</p>
                      ) : null}
                    </div>
                  );
                });
              })()}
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
                  <option value="display">Display (Syne Bold)</option>
                  <option value="sans">Body (Jakarta Sans)</option>
                  <option value="accent">Accent (Instrument Serif Italic)</option>
                  <option value="mono">Monospace Technical</option>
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
                    placeholder="/api/media/... or /images/..."
                    className={inputCls}
                  />
                  <label className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Upload className="w-3 h-3" />
                    <span>{uploading ? "..." : "Upload"}</span>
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
                {onOpenMediaPicker ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker({
                        title: "Select Background Image from Media Library",
                        allowedKinds: ["IMAGE", "ICON"],
                        onSelect: (url) => setStyleProp("backgroundImageUrl", url),
                      })
                    }
                    className="w-full py-1.5 px-2.5 rounded-lg border border-[#252525]/25 bg-[#F7F5EF] hover:border-[#000000] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Choose Background From Media Library</span>
                  </button>
                ) : null}
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className={labelCls}>Size</label>
                    <select
                      value={effectiveStyle.backgroundSize || "cover"}
                      onChange={(e) =>
                        setStyleProp(
                          "backgroundSize",
                          e.target.value as StudioStyleProps["backgroundSize"]
                        )
                      }
                      className={inputCls}
                    >
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                      <option value="auto">Original</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Position</label>
                    <select
                      value={effectiveStyle.backgroundPosition || "center"}
                      onChange={(e) =>
                        setStyleProp("backgroundPosition", e.target.value)
                      }
                      className={inputCls}
                    >
                      <option value="center">Center</option>
                      <option value="top center">Top</option>
                      <option value="bottom center">Bottom</option>
                      <option value="left center">Left</option>
                      <option value="right center">Right</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Scroll</label>
                    <select
                      value={effectiveStyle.backgroundAttachment || "scroll"}
                      onChange={(e) =>
                        setStyleProp(
                          "backgroundAttachment",
                          e.target.value === "fixed" ? "fixed" : "scroll"
                        )
                      }
                      className={inputCls}
                    >
                      <option value="scroll">Normal</option>
                      <option value="fixed">Fixed Parallax</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>Overlay Color</label>
                    <div className="flex gap-1">
                      <input
                        type="color"
                        value={effectiveStyle.overlayColor || "#000000"}
                        onChange={(e) => setStyleProp("overlayColor", e.target.value)}
                        className="w-8 h-8 rounded border border-black/15 cursor-pointer shrink-0"
                      />
                      <input
                        value={effectiveStyle.overlayColor || ""}
                        onChange={(e) => setStyleProp("overlayColor", e.target.value)}
                        placeholder="#000000"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>
                      Overlay Opacity ({Math.round((effectiveStyle.overlayOpacity ?? 0.4) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={0.95}
                      step={0.05}
                      value={effectiveStyle.overlayOpacity ?? 0.4}
                      onChange={(e) =>
                        setStyleProp("overlayOpacity", Number(e.target.value))
                      }
                      className="w-full mt-2"
                    />
                  </div>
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
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#252525]/10">
              <div>
                <label className={labelCls}>Component Style Preset</label>
                <select
                  value={effectiveStyle.componentPreset || ""}
                  onChange={(e) => {
                    const v = e.target.value as StudioStyleProps["componentPreset"];
                    if (!v || v === "default") {
                      applyStyleUpdates({ componentPreset: undefined });
                    } else if (v === "dark-card") {
                      applyStyleUpdates({
                        componentPreset: v,
                        backgroundColor: "#000000",
                        textColor: "#FFFFFF",
                        borderColor: "rgba(255,255,255,0.18)",
                        borderWidth: 1,
                      });
                    } else if (v === "lime-highlight") {
                      applyStyleUpdates({
                        componentPreset: v,
                        backgroundColor: "#D5F36A",
                        textColor: "#000000",
                        borderColor: "#000000",
                        borderWidth: 1,
                      });
                    } else if (v === "glass") {
                      applyStyleUpdates({
                        componentPreset: v,
                        backgroundColor: "rgba(255,255,255,0.12)",
                        textColor: "#FFFFFF",
                        borderColor: "rgba(255,255,255,0.28)",
                        borderWidth: 1,
                      });
                    } else if (v === "elevated") {
                      applyStyleUpdates({
                        componentPreset: v,
                        backgroundColor: "#FFFFFF",
                        textColor: "#252525",
                        boxShadow: "lg",
                      });
                    } else {
                      setStyleProp("componentPreset", v);
                    }
                  }}
                  className={inputCls}
                >
                  <option value="">Default Surface</option>
                  <option value="minimal">Minimal Flat</option>
                  <option value="elevated">Elevated White</option>
                  <option value="dark-card">Obsidian Dark</option>
                  <option value="lime-highlight">Nexora Lime</option>
                  <option value="glass">Frosted Glass</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Element Shape</label>
                <select
                  value={effectiveStyle.shapePreset || ""}
                  onChange={(e) =>
                    setStyleProp(
                      "shapePreset",
                      (e.target.value || undefined) as StudioStyleProps["shapePreset"]
                    )
                  }
                  className={inputCls}
                >
                  <option value="">Default Corners</option>
                  <option value="sharp">Sharp Square (0px)</option>
                  <option value="rounded">Rounded (16px)</option>
                  <option value="squircle">Squircle (28px)</option>
                  <option value="pill">Pill / Capsule</option>
                  <option value="arch">Architectural Arch</option>
                  <option value="cut-corner">Cut Corner Chamfer</option>
                  <option value="hexagon">Hexagon Badge</option>
                  <option value="blob">Organic Blob</option>
                  <option value="custom">Custom CSS clip-path</option>
                </select>
              </div>
            </div>
            {effectiveStyle.shapePreset === "custom" ? (
              <div>
                <label className={labelCls}>Custom CSS clip-path</label>
                <input
                  value={effectiveStyle.customClipPath || ""}
                  onChange={(e) =>
                    setStyleProp("customClipPath", e.target.value || undefined)
                  }
                  placeholder="polygon(0 0, 100% 0, 92% 100%, 0 100%)"
                  className={cn(inputCls, "font-mono")}
                />
              </div>
            ) : null}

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

            <div className="pt-2 border-t border-[#252525]/10 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-black">
                3D Transform Controls
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Perspective (px)</label>
                  <input
                    type="number"
                    min={200}
                    max={3000}
                    value={effectiveStyle.perspective ?? ""}
                    onChange={(e) =>
                      setStyleProp(
                        "perspective",
                        e.target.value === "" ? undefined : Number(e.target.value)
                      )
                    }
                    placeholder="1000"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Transform Style</label>
                  <select
                    value={effectiveStyle.transformStyle || "flat"}
                    onChange={(e) =>
                      setStyleProp(
                        "transformStyle",
                        e.target.value === "preserve-3d" ? "preserve-3d" : "flat"
                      )
                    }
                    className={inputCls}
                  >
                    <option value="flat">Flat</option>
                    <option value="preserve-3d">Preserve 3D</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <div>
                  <label className={labelCls}>Rot X°</label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={effectiveStyle.rotateX ?? ""}
                    onChange={(e) =>
                      setStyleProp(
                        "rotateX",
                        e.target.value === "" ? undefined : Number(e.target.value)
                      )
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Rot Y°</label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={effectiveStyle.rotateY ?? ""}
                    onChange={(e) =>
                      setStyleProp(
                        "rotateY",
                        e.target.value === "" ? undefined : Number(e.target.value)
                      )
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Rot Z°</label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={effectiveStyle.rotateZ ?? ""}
                    onChange={(e) =>
                      setStyleProp(
                        "rotateZ",
                        e.target.value === "" ? undefined : Number(e.target.value)
                      )
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Depth Z</label>
                  <input
                    type="number"
                    min={-400}
                    max={400}
                    value={effectiveStyle.translateZ ?? ""}
                    onChange={(e) =>
                      setStyleProp(
                        "translateZ",
                        e.target.value === "" ? undefined : Number(e.target.value)
                      )
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ADVANCED TAB */}
      {subTab === "advanced" ? (
        <div className="space-y-3.5">
          {(isContainerNodeType(node.type) ||
            node.type === "card-grid" ||
            node.type === "metric-row" ||
            node.type === "services-grid" ||
            node.type === "projects-grid") ? (
            <div className="p-3 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000] flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#000000]" />
                  <span>Container Ticker &amp; Carousel Effects</span>
                </p>
                {adv.containerEffect && adv.containerEffect !== "none" ? (
                  <span className="px-2 py-0.5 rounded-full bg-[#D5F36A] text-[#000000] text-[9px] font-extrabold uppercase">
                    Active
                  </span>
                ) : null}
              </div>
              <div>
                <label className={labelCls}>Motion Display Effect</label>
                <select
                  value={adv.containerEffect || "none"}
                  onChange={(e) =>
                    setAdvField(
                      "containerEffect",
                      e.target.value as StudioAdvancedProps["containerEffect"]
                    )
                  }
                  className={inputCls}
                >
                  <option value="none">Static Layout (Off)</option>
                  <option value="ticker">Continuous Scrolling Ticker (Marquee)</option>
                  <option value="carousel">Interactive Snap Carousel</option>
                  <option value="peek-slider">Peek Edge Slider</option>
                </select>
              </div>
              {adv.containerEffect && adv.containerEffect !== "none" ? (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Gap (px)</label>
                      <input
                        type="number"
                        min={8}
                        max={80}
                        value={adv.effectGapPx ?? 24}
                        onChange={(e) =>
                          setAdvField("effectGapPx", Number(e.target.value || 24))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>
                        {adv.containerEffect === "ticker"
                          ? "Loop Duration (s)"
                          : "Items Per View"}
                      </label>
                      {adv.containerEffect === "ticker" ? (
                        <input
                          type="number"
                          min={6}
                          max={120}
                          value={adv.effectSpeedSeconds ?? 26}
                          onChange={(e) =>
                            setAdvField(
                              "effectSpeedSeconds",
                              Number(e.target.value || 26)
                            )
                          }
                          className={inputCls}
                        />
                      ) : (
                        <select
                          value={adv.effectItemsPerView ?? 3}
                          onChange={(e) =>
                            setAdvField("effectItemsPerView", Number(e.target.value))
                          }
                          className={inputCls}
                        >
                          <option value={1}>1 per slide</option>
                          <option value={2}>2 per slide</option>
                          <option value={3}>3 per slide</option>
                          <option value={4}>4 per slide</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {adv.containerEffect === "ticker" ? (
                    <div className="grid grid-cols-2 gap-2 items-end">
                      <div>
                        <label className={labelCls}>Scroll Direction</label>
                        <select
                          value={adv.effectDirection || "left"}
                          onChange={(e) =>
                            setAdvField(
                              "effectDirection",
                              e.target.value === "right" ? "right" : "left"
                            )
                          }
                          className={inputCls}
                        >
                          <option value="left">Right → Left</option>
                          <option value="right">Left → Right</option>
                        </select>
                      </div>
                      <label className="flex items-center gap-1.5 text-[11px] pb-1.5">
                        <input
                          type="checkbox"
                          checked={adv.effectPauseOnHover !== false}
                          onChange={(e) =>
                            setAdvField("effectPauseOnHover", e.target.checked)
                          }
                        />
                        <span>Pause on Hover</span>
                      </label>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3 text-[11px] pt-1">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={Boolean(adv.effectAutoPlay)}
                          onChange={(e) =>
                            setAdvField("effectAutoPlay", e.target.checked)
                          }
                        />
                        <span>Auto-Play</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={adv.effectShowArrows !== false}
                          onChange={(e) =>
                            setAdvField("effectShowArrows", e.target.checked)
                          }
                        />
                        <span>Arrows</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={adv.effectShowDots !== false}
                          onChange={(e) =>
                            setAdvField("effectShowDots", e.target.checked)
                          }
                        />
                        <span>Dots</span>
                      </label>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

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

          <div className="space-y-2 pt-2 border-t border-[#252525]/10">
            <div className="grid grid-cols-2 gap-2">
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
            {(() => {
              const cid = (adv.cssId || "").trim();
              if (cid && allDocumentIds.filter((x) => x.trim() === cid).length > 1) {
                return (
                  <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-lg">
                    Duplicate CSS ID &ldquo;#{cid}&rdquo; detected on this page. IDs should be unique.
                  </p>
                );
              }
              return null;
            })()}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#252525]/10">
            <div className="flex items-center justify-between">
              <label className={labelCls}>Custom HTML Attributes</label>
              <button
                type="button"
                onClick={() =>
                  setAdvField("attributes", [
                    ...(adv.attributes || []),
                    { key: "data-track", value: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-[10px] font-bold text-black hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Attribute</span>
              </button>
            </div>
            {(adv.attributes || []).map((attr, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  value={attr.key}
                  onChange={(e) => {
                    const next = [...(adv.attributes || [])];
                    next[idx] = { ...next[idx], key: e.target.value };
                    setAdvField("attributes", next);
                  }}
                  placeholder="data-section"
                  className={cn(inputCls, "font-mono")}
                />
                <input
                  value={attr.value}
                  onChange={(e) => {
                    const next = [...(adv.attributes || [])];
                    next[idx] = { ...next[idx], value: e.target.value };
                    setAdvField("attributes", next);
                  }}
                  placeholder="value"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() =>
                    setAdvField(
                      "attributes",
                      (adv.attributes || []).filter((_, i) => i !== idx)
                    )
                  }
                  className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            <p className="text-[10px] text-[#252525]/60">
              Supports <code className="font-mono">data-*</code>, <code className="font-mono">aria-*</code>, <code className="font-mono">role</code>, <code className="font-mono">title</code>, <code className="font-mono">tabindex</code>. Inline <code className="font-mono">on*</code> attributes are blocked.
            </p>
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

function RichTextAndAnimationControls({
  c,
  plainText,
  locked,
  labelCls,
  inputCls,
  setContentField,
}: {
  c: Record<string, unknown>;
  plainText: string;
  locked: boolean;
  labelCls: string;
  inputCls: string;
  setContentField: (key: string, value: unknown) => void;
}) {
  const segments = Array.isArray(c.segments)
    ? (c.segments as StudioTextSegment[])
    : [];
  const textAnim = String(c.textAnimation || "none") as StudioTextAnimationType;

  return (
    <div className="p-2.5 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 space-y-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
        Word Animations &amp; Mixed Fonts
      </p>
      <div>
        <label className={labelCls}>Text / Partial Animation</label>
        <select
          disabled={locked}
          value={textAnim}
          onChange={(e) => setContentField("textAnimation", e.target.value)}
          className={inputCls}
        >
          <option value="none">None (Static)</option>
          <option value="fade-up-words">Words Fade Up</option>
          <option value="typewriter">Typewriter Typing</option>
          <option value="word-rotate">Rotating Highlight Word</option>
          <option value="gradient-sweep">Gradient Color Sweep</option>
          <option value="letter-wave">Letter Bounce Wave</option>
          <option value="highlight-draw">Underline Highlight Draw</option>
          <option value="blur-reveal">Blur-to-Crisp Reveal</option>
        </select>
      </div>

      {textAnim === "word-rotate" ? (
        <div>
          <label className={labelCls}>Rotating Words (comma-separated)</label>
          <input
            disabled={locked}
            value={String(c.rotateWords || "")}
            onChange={(e) => setContentField("rotateWords", e.target.value)}
            placeholder="faster, profitably, at scale"
            className={inputCls}
          />
        </div>
      ) : null}

      <label className="flex items-center gap-2 text-xs text-[#252525]">
        <input
          type="checkbox"
          disabled={locked}
          checked={Boolean(c.useRichSegments)}
          onChange={(e) => {
            const on = e.target.checked;
            setContentField("useRichSegments", on);
            if (on && segments.length === 0) {
              setContentField("segments", [
                {
                  text: plainText || "First part ",
                  fontFamily: "display",
                },
                {
                  text: "highlighted",
                  fontFamily: "accent",
                  highlightBg: "#D5F36A",
                  color: "#000000",
                  animate: true,
                },
              ]);
            }
          }}
        />
        <span>Use Mixed Fonts / Colored Segments</span>
      </label>

      {Boolean(c.useRichSegments) ? (
        <div className="space-y-2 pt-1">
          {segments.map((seg, idx) => (
            <div
              key={idx}
              className="p-2 rounded-lg bg-white border border-black/10 space-y-1.5"
            >
              <div className="flex items-center gap-1.5">
                <input
                  disabled={locked}
                  value={seg.text}
                  onChange={(e) => {
                    const next = [...segments];
                    next[idx] = { ...next[idx], text: e.target.value };
                    setContentField("segments", next);
                  }}
                  placeholder="Segment text (include trailing space)"
                  className={inputCls}
                />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() =>
                    setContentField(
                      "segments",
                      segments.filter((_, i) => i !== idx)
                    )
                  }
                  className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <select
                  disabled={locked}
                  value={seg.fontFamily || "inherit"}
                  onChange={(e) => {
                    const next = [...segments];
                    next[idx] = {
                      ...next[idx],
                      fontFamily: e.target.value as StudioTextSegment["fontFamily"],
                    };
                    setContentField("segments", next);
                  }}
                  className={inputCls}
                >
                  <option value="inherit">Inherit Font</option>
                  <option value="display">Syne Display</option>
                  <option value="sans">Jakarta Sans</option>
                  <option value="accent">Instrument Serif</option>
                  <option value="mono">Monospace</option>
                </select>
                <input
                  type="color"
                  title="Text Color"
                  disabled={locked}
                  value={seg.color || "#000000"}
                  onChange={(e) => {
                    const next = [...segments];
                    next[idx] = { ...next[idx], color: e.target.value };
                    setContentField("segments", next);
                  }}
                  className="w-full h-7 rounded border border-black/15 cursor-pointer"
                />
                <input
                  type="color"
                  title="Highlight Bg"
                  disabled={locked}
                  value={seg.highlightBg || "#FFFFFF"}
                  onChange={(e) => {
                    const next = [...segments];
                    next[idx] = {
                      ...next[idx],
                      highlightBg: e.target.value === "#FFFFFF" ? undefined : e.target.value,
                    };
                    setContentField("segments", next);
                  }}
                  className="w-full h-7 rounded border border-black/15 cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-2.5 text-[10px]">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={Boolean(seg.bold)}
                    onChange={(e) => {
                      const next = [...segments];
                      next[idx] = { ...next[idx], bold: e.target.checked };
                      setContentField("segments", next);
                    }}
                  />
                  <span>Bold</span>
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={Boolean(seg.italic)}
                    onChange={(e) => {
                      const next = [...segments];
                      next[idx] = { ...next[idx], italic: e.target.checked };
                      setContentField("segments", next);
                    }}
                  />
                  <span>Italic</span>
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={Boolean(seg.underline)}
                    onChange={(e) => {
                      const next = [...segments];
                      next[idx] = { ...next[idx], underline: e.target.checked };
                      setContentField("segments", next);
                    }}
                  />
                  <span>Underline</span>
                </label>
                <label className="flex items-center gap-1 font-bold text-[#000000]">
                  <input
                    type="checkbox"
                    checked={Boolean(seg.animate)}
                    onChange={(e) => {
                      const next = [...segments];
                      next[idx] = { ...next[idx], animate: e.target.checked };
                      setContentField("segments", next);
                    }}
                  />
                  <span>Animate</span>
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            disabled={locked}
            onClick={() =>
              setContentField("segments", [
                ...segments,
                { text: " new word", fontFamily: "accent" },
              ])
            }
            className="w-full py-1.5 rounded-lg border border-dashed border-[#252525]/30 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
          >
            + Add Font / Style Segment
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CardAndButtonStyleControls({
  c,
  locked,
  labelCls,
  inputCls,
  setContentField,
  onOpenMediaPicker,
  showIconToggle = false,
}: {
  c: Record<string, unknown>;
  locked: boolean;
  labelCls: string;
  inputCls: string;
  setContentField: (key: string, value: unknown) => void;
  onOpenMediaPicker?: NodeInspectorProps["onOpenMediaPicker"];
  showIconToggle?: boolean;
}) {
  const align = String(c.contentAlign || "left");

  return (
    <div className="p-2.5 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 space-y-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
        Card Alignment, Shape &amp; Button Colors
      </p>

      <div>
        <label className={labelCls}>Card Content Alignment</label>
        <div className="grid grid-cols-3 gap-1">
          {(["left", "center", "right"] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              disabled={locked}
              onClick={() => setContentField("contentAlign", dir)}
              className={cn(
                "py-1.5 rounded-lg text-[11px] font-bold uppercase border cursor-pointer",
                align === dir
                  ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                  : "bg-white text-[#252525] border-[#252525]/15 hover:border-[#000000]"
              )}
            >
              {dir}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Card Style Variant</label>
          <select
            disabled={locked}
            value={String(c.cardVariant || "auto")}
            onChange={(e) => setContentField("cardVariant", e.target.value)}
            className={inputCls}
          >
            <option value="auto">Section Auto</option>
            <option value="minimal">Minimal Flat</option>
            <option value="elevated">Elevated White</option>
            <option value="dark">Obsidian Dark</option>
            <option value="lime">Nexora Lime</option>
            <option value="glass">Frosted Glass</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Card Shape</label>
          <select
            disabled={locked}
            value={String(c.cardShape || "rounded")}
            onChange={(e) => setContentField("cardShape", e.target.value)}
            className={inputCls}
          >
            <option value="rounded">Rounded</option>
            <option value="sharp">Sharp Square</option>
            <option value="squircle">Squircle</option>
            <option value="pill">Pill Capsule</option>
            <option value="arch">Arch Top</option>
            <option value="cut-corner">Cut Corner</option>
            <option value="hexagon">Hexagon</option>
            <option value="blob">Organic Blob</option>
            <option value="custom">Custom clip-path</option>
          </select>
        </div>
      </div>

      {c.cardShape === "custom" ? (
        <input
          disabled={locked}
          value={String(c.cardCustomClipPath || "")}
          onChange={(e) => setContentField("cardCustomClipPath", e.target.value)}
          placeholder="polygon(0 0, 100% 0, 94% 100%, 0 100%)"
          className={cn(inputCls, "font-mono")}
        />
      ) : null}

      <div className="grid grid-cols-3 gap-1.5">
        <div>
          <label className={labelCls}>Card Fill</label>
          <input
            type="color"
            disabled={locked}
            value={String(c.cardBgColor || "#FFFFFF")}
            onChange={(e) => setContentField("cardBgColor", e.target.value)}
            className="w-full h-7 rounded border border-black/15 cursor-pointer"
          />
        </div>
        <div>
          <label className={labelCls}>Text Color</label>
          <input
            type="color"
            disabled={locked}
            value={String(c.cardTextColor || "#000000")}
            onChange={(e) => setContentField("cardTextColor", e.target.value)}
            className="w-full h-7 rounded border border-black/15 cursor-pointer"
          />
        </div>
        <div>
          <label className={labelCls}>Border</label>
          <input
            type="color"
            disabled={locked}
            value={String(c.cardBorderColor || "#252525")}
            onChange={(e) => setContentField("cardBorderColor", e.target.value)}
            className="w-full h-7 rounded border border-black/15 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Card Button Style</label>
          <select
            disabled={locked}
            value={String(c.buttonStyle || "link")}
            onChange={(e) => setContentField("buttonStyle", e.target.value)}
            className={inputCls}
          >
            <option value="link">Inline Link + Arrow</option>
            <option value="solid">Solid Filled Button</option>
            <option value="pill">Dark Pill Button</option>
            <option value="outline">Outlined Button</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Button Radius (px)</label>
          <input
            type="number"
            min={0}
            max={999}
            disabled={locked}
            value={String(c.buttonRadius ?? "9999")}
            onChange={(e) => setContentField("buttonRadius", Number(e.target.value))}
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <div>
          <label className={labelCls}>Btn Bg</label>
          <input
            type="color"
            disabled={locked}
            value={String(c.buttonBgColor || "#D5F36A")}
            onChange={(e) => setContentField("buttonBgColor", e.target.value)}
            className="w-full h-7 rounded border border-black/15 cursor-pointer"
          />
        </div>
        <div>
          <label className={labelCls}>Btn Text</label>
          <input
            type="color"
            disabled={locked}
            value={String(c.buttonTextColor || "#000000")}
            onChange={(e) => setContentField("buttonTextColor", e.target.value)}
            className="w-full h-7 rounded border border-black/15 cursor-pointer"
          />
        </div>
        <div>
          <label className={labelCls}>Btn Border</label>
          <input
            type="color"
            disabled={locked}
            value={String(c.buttonBorderColor || "#000000")}
            onChange={(e) => setContentField("buttonBorderColor", e.target.value)}
            className="w-full h-7 rounded border border-black/15 cursor-pointer"
          />
        </div>
      </div>

      {showIconToggle ? (
        <div>
          <label className={labelCls}>Shared Card Icon / SVG (Optional)</label>
          <div className="flex gap-1.5">
            <input
              disabled={locked}
              value={String(c.iconCustomUrl || "")}
              onChange={(e) => setContentField("iconCustomUrl", e.target.value)}
              placeholder="/api/media/..."
              className={inputCls}
            />
            {onOpenMediaPicker ? (
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  onOpenMediaPicker({
                    title: "Pick Card Icon / Image",
                    allowedKinds: ["ICON", "IMAGE"],
                    onSelect: (url) => {
                      setContentField("iconCustomUrl", url);
                      setContentField("showIcon", true);
                    },
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[10px] font-bold shrink-0 cursor-pointer"
              >
                Pick
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function GridItemOverridesEditor({
  kind,
  c,
  labelCls,
  inputCls,
  setContentField,
  onOpenMediaPicker,
}: {
  kind: "services" | "projects";
  c: Record<string, unknown>;
  labelCls: string;
  inputCls: string;
  setContentField: (key: string, value: unknown) => void;
  onOpenMediaPicker?: NodeInspectorProps["onOpenMediaPicker"];
}) {
  const [selectedSlug, setSelectedSlug] = useState<string>(() =>
    kind === "services" ? DEFAULT_SERVICES[0]?.slug || "" : DEFAULT_PROJECTS[0]?.slug || ""
  );
  const baseList =
    kind === "services"
      ? DEFAULT_SERVICES.map((s) => ({ slug: s.slug, label: s.name }))
      : DEFAULT_PROJECTS.map((p) => ({ slug: p.slug, label: p.name }));
  const overrides = (
    c.itemOverrides && typeof c.itemOverrides === "object"
      ? c.itemOverrides
      : {}
  ) as Record<
    string,
    {
      badge?: string;
      title?: string;
      description?: string;
      ctaLabel?: string;
      ctaHref?: string;
      imageUrl?: string;
      buttonBgColor?: string;
      buttonTextColor?: string;
    }
  >;
  const current = overrides[selectedSlug] || {};

  const updateItemField = (field: string, value: string) => {
    setContentField("itemOverrides", {
      ...overrides,
      [selectedSlug]: {
        ...current,
        [field]: value || undefined,
      },
    });
  };

  return (
    <div className="p-2.5 rounded-xl bg-white border border-[#252525]/15 space-y-2">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
        Edit Individual Card Text, Image &amp; Button
      </p>
      <select
        value={selectedSlug}
        onChange={(e) => setSelectedSlug(e.target.value)}
        className={inputCls}
      >
        {baseList.map((item) => (
          <option key={item.slug} value={item.slug}>
            {item.label} {overrides[item.slug] ? "✦ Edited" : ""}
          </option>
        ))}
      </select>
      <div className="space-y-1.5">
        <input
          value={current.badge || ""}
          onChange={(e) => updateItemField("badge", e.target.value)}
          placeholder="Override Badge text"
          className={inputCls}
        />
        <input
          value={current.title || ""}
          onChange={(e) => updateItemField("title", e.target.value)}
          placeholder="Override Card Heading"
          className={inputCls}
        />
        <textarea
          rows={2}
          value={current.description || ""}
          onChange={(e) => updateItemField("description", e.target.value)}
          placeholder="Override Card Body Copy"
          className={inputCls}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <input
            value={current.ctaLabel || ""}
            onChange={(e) => updateItemField("ctaLabel", e.target.value)}
            placeholder="Override Button Label"
            className={inputCls}
          />
          <input
            value={current.ctaHref || ""}
            onChange={(e) => updateItemField("ctaHref", e.target.value)}
            placeholder="/custom-link"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className={labelCls}>Item Btn Bg</label>
            <input
              type="color"
              value={current.buttonBgColor || "#D5F36A"}
              onChange={(e) => updateItemField("buttonBgColor", e.target.value)}
              className="w-full h-7 rounded border border-black/15 cursor-pointer"
            />
          </div>
          <div>
            <label className={labelCls}>Item Btn Text</label>
            <input
              type="color"
              value={current.buttonTextColor || "#000000"}
              onChange={(e) => updateItemField("buttonTextColor", e.target.value)}
              className="w-full h-7 rounded border border-black/15 cursor-pointer"
            />
          </div>
        </div>
        <div className="flex gap-1.5">
          <input
            value={current.imageUrl || ""}
            onChange={(e) => updateItemField("imageUrl", e.target.value)}
            placeholder="Card Image URL (optional)"
            className={inputCls}
          />
          {onOpenMediaPicker ? (
            <button
              type="button"
              onClick={() =>
                onOpenMediaPicker({
                  title: "Select Card Image",
                  allowedKinds: ["IMAGE", "ICON"],
                  onSelect: (url) => updateItemField("imageUrl", url),
                })
              }
              className="px-2.5 py-1.5 rounded-lg bg-[#000000] text-[#D5F36A] text-[10px] font-bold shrink-0 cursor-pointer"
            >
              Media
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
