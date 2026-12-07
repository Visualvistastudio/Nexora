"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  Sparkles,
  Zap,
  ShieldCheck,
  Target,
  Layers,
  BarChart3,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  GripVertical,
  MailCheck,
  Lock,
  EyeOff,
  CornerLeftUp,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ProjectEnquiryWizard } from "@/components/enquiry/ProjectEnquiryWizard";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_PROJECTS,
} from "@/lib/default-data";
import type { ElementorLiveContext } from "@/components/pages/ElementorPageRenderer";
import {
  buildLiveVisibilityClasses,
  buildNodeCssProperties,
  buildNodeResponsiveCssRules,
  buildSectionInnerCssProperties,
  isHiddenAtViewport,
  pickFlexItemCss,
  resolveEffectiveStyle,
  scopeCustomCss,
} from "@/lib/studio/style-resolver";
import { isContainerNodeType } from "@/lib/studio/tree";
import { resolveComponentInstanceNode } from "@/lib/studio/components-runtime";
import { resolveBoundNodeContent } from "@/lib/studio/data-binding";
import { DynamicCollectionBlock } from "@/components/pages/DynamicCollectionBlock";
import {
  renderPluginTemplateHtml,
  scopePluginCss,
} from "@/lib/plugins-sdk/registry-runtime";
import type { RegisteredRuntimeWidget } from "@/lib/plugins-sdk/types";
import {
  ContainerEffectWrapper,
  RichAnimatedTextRenderer,
} from "@/components/pages/widgets/ContainerEffectsAndText";
import {
  ThreeDCardWidget,
  ThreeDCarouselWidget,
  ThreeDGalleryWidget,
  ThreeDObjectViewerWidget,
  ThreeDSceneWidget,
  ThreeDScrollExperienceWidget,
  ThreeDTextWidget,
} from "@/components/pages/widgets/ThreeDWidgets";
import {
  AccordionWidget,
  BreadcrumbsWidget,
  CounterWidget,
  MarqueeWidget,
  PopupTriggerWidget,
  PricingTableWidget,
  ProgressBarWidget,
  RatingWidget,
  SearchBarWidget,
  TabsWidget,
  CountdownWidget,
} from "@/components/pages/widgets/ProInteractiveWidgets";
import type {
  StudioBreakpoint,
  StudioDocument,
  StudioNode,
  StudioNodeType,
  StudioStyleProps,
  StudioTextAnimationType,
  StudioTextSegment,
} from "@/lib/studio/types";

export const STUDIO_DND_MIME = "application/nexora-studio";

export interface StudioDragPayload {
  kind: "new-widget" | "existing-node";
  widgetType?: StudioNodeType;
  nodeId?: string;
}

export interface StudioEditorInteractiveProps {
  viewport: StudioBreakpoint;
  activeCustomMaxWidthPx?: number | null;
  selectedNodeId: string | null;
  parentMap: Map<string, string | null>;
  onSelectNode: (nodeId: string) => void;
  onStepMoveNode: (nodeId: string, direction: "up" | "down") => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onDropPayload: (
    targetParentId: string | null,
    targetIndex: number | null,
    payload: StudioDragPayload
  ) => void;
  onRequestAddInContainer: (parentId: string | null) => void;
  onInlineUpdateText: (nodeId: string, field: string, value: string) => void;
  onContextMenuNode: (nodeId: string, x: number, y: number) => void;
}

const ICONS = {
  sparkles: Sparkles,
  zap: Zap,
  shield: ShieldCheck,
  target: Target,
  layers: Layers,
  chart: BarChart3,
} as const;

function getYoutubeOrVimeoEmbed(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtu.be")
    ) {
      const id = parsed.hostname.includes("youtu.be")
        ? parsed.pathname.slice(1)
        : parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

function isDarkHex(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 120;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 120;
  }
  return false;
}

function sanitizeSafeAttributes(
  attrs?: Array<{ key: string; value: string }>
): Record<string, string> {
  if (!attrs?.length) return {};
  const out: Record<string, string> = {};
  for (const pair of attrs) {
    const k = pair.key?.trim();
    if (!k) continue;
    if (/^on/i.test(k) || k === "style" || k === "dangerouslySetInnerHTML") {
      continue;
    }
    if (/^(data-|aria-|role$|title$|tabindex$)/i.test(k)) {
      out[k] = String(pair.value ?? "");
    }
  }
  return out;
}

function sanitizeHtmlSnippet(html: string): string {
  return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
}

function FaqAccordionBlock({
  items,
  isDarkSection,
}: {
  items: Array<{ question: string; answer: string }>;
  isDarkSection: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div
            key={`${idx}-${item.question}`}
            className={cn(
              "rounded-2xl border overflow-hidden transition-colors",
              isDarkSection
                ? "border-white/15 bg-white/[0.04]"
                : "border-[#252525]/15 bg-white"
            )}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span
                className={cn(
                  "font-display text-base font-bold",
                  isDarkSection ? "text-white" : "text-[#000000]"
                )}
              >
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 shrink-0 transition-transform",
                  open ? "rotate-180" : "",
                  isDarkSection ? "text-[#D5F36A]" : "text-[#000000]"
                )}
              />
            </button>
            {open ? (
              <div
                className={cn(
                  "px-5 pb-4 text-sm leading-relaxed",
                  isDarkSection ? "text-white/80" : "text-[#252525]/80"
                )}
              >
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function collectScopedCss(
  nodes: StudioNode[],
  pageCss?: string,
  includeResponsiveMedia = true
): string {
  const parts: string[] = [];
  if (pageCss?.trim()) {
    parts.push(
      pageCss
        .replace(/expression\s*\(/gi, "")
        .replace(/javascript\s*:/gi, "")
        .replace(/@import\b[^;]*;?/gi, "")
    );
  }
  const walk = (list: StudioNode[]) => {
    for (const node of list) {
      const scoped = scopeCustomCss(node.id, node.advanced?.customCss);
      if (scoped) parts.push(scoped);
      if (includeResponsiveMedia) {
        const mediaRules = buildNodeResponsiveCssRules(node);
        if (mediaRules.length > 0) parts.push(...mediaRules);
      }
      if (node.children?.length) walk(node.children);
    }
  };
  walk(nodes);
  return parts.join("\n");
}

function buildParentLookup(
  nodes: StudioNode[],
  parentId: string | null = null,
  acc = new Map<string, string | null>()
): Map<string, string | null> {
  for (const node of nodes) {
    acc.set(node.id, parentId);
    if (node.children?.length) {
      buildParentLookup(node.children, node.id, acc);
    }
  }
  return acc;
}

function parseDragPayload(e: React.DragEvent): StudioDragPayload | null {
  const raw = e.dataTransfer.getData(STUDIO_DND_MIME);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StudioDragPayload;
  } catch {
    return null;
  }
}

function IsolatedJsExecutor({
  code,
  isEditor,
  runInPreview = false,
}: {
  code: string;
  isEditor: boolean;
  runInPreview?: boolean;
}) {
  useEffect(() => {
    if (!code?.trim()) return;
    if (isEditor && !runInPreview) return;
    try {
      const fn = new Function(code);
      fn();
    } catch (err) {
      console.warn("[Studio Custom JS Error]:", err);
    }
  }, [code, isEditor, runInPreview]);
  return null;
}

function PluginRuntimeWidgetRenderer({
  widget,
  nodeId,
  content,
  isEditor,
}: {
  widget: RegisteredRuntimeWidget;
  nodeId: string;
  content: Record<string, unknown>;
  isEditor: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const scopeClass = `nx-plugin-w-${nodeId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const merged = useMemo(
    () => ({ ...(widget.defaultContent || {}), ...content }),
    [widget.defaultContent, content]
  );
  const html = useMemo(
    () => renderPluginTemplateHtml(widget.templateHtml, merged),
    [widget.templateHtml, merged]
  );
  const scopedCss = useMemo(
    () => (widget.scopedCss ? scopePluginCss(widget.scopedCss, scopeClass) : ""),
    [widget.scopedCss, scopeClass]
  );

  useEffect(() => {
    if (isEditor || !widget.initScript?.trim() || !hostRef.current) return;
    try {
      const fn = new Function("rootEl", "content", widget.initScript);
      fn(hostRef.current, merged);
    } catch (err) {
      console.warn(`[Plugin ${widget.pluginSlug} Widget Error]:`, err);
    }
  }, [isEditor, widget.initScript, widget.pluginSlug, merged]);

  return (
    <div ref={hostRef} className={scopeClass}>
      {scopedCss ? <style>{scopedCss}</style> : null}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function getInlineShapeCss(
  shape?: string,
  customClip?: string,
  fallbackRadius = "16px"
): React.CSSProperties {
  switch (shape) {
    case "sharp":
      return { borderRadius: "0px" };
    case "squircle":
      return { borderRadius: "28px" };
    case "pill":
      return { borderRadius: "9999px" };
    case "arch":
      return { borderRadius: "160px 160px 18px 18px" };
    case "cut-corner":
      return {
        borderRadius: "0px",
        clipPath:
          "polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px)",
      };
    case "hexagon":
      return {
        clipPath: "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)",
      };
    case "blob":
      return { borderRadius: "42% 58% 45% 55% / 48% 44% 56% 52%" };
    case "custom":
      return customClip?.trim()
        ? { clipPath: customClip.trim() }
        : { borderRadius: fallbackRadius };
    case "rounded":
    default:
      return { borderRadius: fallbackRadius };
  }
}

function getCardAlignClasses(align?: string) {
  if (align === "center") return { box: "text-center items-center", self: "mx-auto" };
  if (align === "right") return { box: "text-right items-end", self: "ml-auto" };
  return { box: "text-left items-start", self: "" };
}

function getCardVariantClasses(variant: string, isDarkContext: boolean) {
  switch (variant) {
    case "dark":
      return { cls: "bg-[#000000] text-white border-white/15", dark: true };
    case "lime":
      return { cls: "bg-[#D5F36A] text-[#000000] border-[#000000]/20", dark: false };
    case "glass":
      return { cls: "bg-white/15 backdrop-blur-md text-white border-white/25", dark: true };
    case "elevated":
      return { cls: "bg-white text-[#252525] border-[#252525]/10 shadow-xl", dark: false };
    case "minimal":
      return { cls: "bg-transparent border-transparent shadow-none", dark: isDarkContext };
    default:
      return {
        cls: isDarkContext ? "bg-white/[0.04] border-white/15" : "bg-white border-[#252525]/15",
        dark: isDarkContext,
      };
  }
}

function resolveCardButtonPresentation(opts: {
  buttonStyle?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
  buttonBorderColor?: string;
  buttonRadius?: unknown;
  cardIsDark: boolean;
}) {
  const styleMode = opts.buttonStyle || "link";
  const renderAsPill =
    styleMode !== "link" || Boolean(opts.buttonBgColor || opts.buttonBorderColor);
  const radius =
    opts.buttonRadius !== undefined && opts.buttonRadius !== "" && Number.isFinite(Number(opts.buttonRadius))
      ? `${Number(opts.buttonRadius)}px`
      : "9999px";
  const inline: React.CSSProperties | undefined = renderAsPill
    ? {
        backgroundColor:
          opts.buttonBgColor ||
          (styleMode === "solid"
            ? "#D5F36A"
            : styleMode === "pill"
              ? "#000000"
              : "transparent"),
        color:
          opts.buttonTextColor ||
          (styleMode === "solid"
            ? "#000000"
            : styleMode === "pill"
              ? "#D5F36A"
              : opts.cardIsDark
                ? "#FFFFFF"
                : "#000000"),
        borderColor:
          opts.buttonBorderColor ||
          (styleMode === "outline"
            ? opts.cardIsDark
              ? "rgba(255,255,255,0.4)"
              : "rgba(0,0,0,0.3)"
            : "transparent"),
        borderWidth: styleMode === "outline" || opts.buttonBorderColor ? "1px" : undefined,
        borderStyle: styleMode === "outline" || opts.buttonBorderColor ? "solid" : undefined,
        borderRadius: radius,
      }
    : opts.buttonTextColor
      ? { color: opts.buttonTextColor }
      : undefined;

  return { renderAsPill, inline };
}

function StudioLeafWidget({
  node,
  effectiveStyle,
  isDarkContext,
  interactive,
  liveContext,
}: {
  node: StudioNode;
  effectiveStyle: StudioStyleProps;
  isDarkContext: boolean;
  interactive?: StudioEditorInteractiveProps;
  liveContext?: ElementorLiveContext;
}) {
  const isEditor = Boolean(interactive);
  const c = useMemo(
    () =>
      resolveBoundNodeContent(
        node,
        liveContext?.activeRecord,
        liveContext?.siteFields
      ),
    [node, liveContext?.activeRecord, liveContext?.siteFields]
  );
  const css = buildNodeCssProperties(effectiveStyle);
  const fontFamilyClass =
    effectiveStyle.fontFamily === "accent"
      ? "font-accent"
      : effectiveStyle.fontFamily === "display"
      ? "font-display"
      : effectiveStyle.fontFamily === "mono"
      ? "font-mono"
      : "font-sans";
  const alignClass =
    effectiveStyle.textAlign === "center"
      ? "text-center"
      : effectiveStyle.textAlign === "right"
      ? "text-right"
      : effectiveStyle.textAlign === "justify"
      ? "text-justify"
      : "text-left";

  const [editingField, setEditingField] = useState<string | null>(null);

  const renderEditableSpan = (
    field: string,
    value: string,
    multiline = false
  ) => {
    if (isEditor && editingField === field && !node.locked) {
      if (multiline) {
        return (
          <textarea
            autoFocus
            defaultValue={value}
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => {
              interactive?.onInlineUpdateText(node.id, field, e.target.value);
              setEditingField(null);
            }}
            className="w-full rounded-lg border border-[#D5F36A] bg-black/80 text-white px-2 py-1 text-inherit font-inherit outline-none"
            rows={3}
          />
        );
      }
      return (
        <input
          autoFocus
          defaultValue={value}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              interactive?.onInlineUpdateText(
                node.id,
                field,
                (e.target as HTMLInputElement).value
              );
              setEditingField(null);
            } else if (e.key === "Escape") {
              setEditingField(null);
            }
          }}
          onBlur={(e) => {
            interactive?.onInlineUpdateText(node.id, field, e.target.value);
            setEditingField(null);
          }}
          className="w-full rounded-lg border border-[#D5F36A] bg-black/80 text-white px-2 py-0.5 text-inherit font-inherit outline-none"
        />
      );
    }
    return value;
  };

  if (node.type.startsWith("plugin:")) {
    const pluginSlug = node.type.split(":")[1] || "";
    const activeSlugs = liveContext?.pluginRuntime?.activePluginSlugs || [];
    const registered = liveContext?.pluginRuntime?.registeredWidgets || [];
    const matchedWidget = registered.find((w) => w.fullType === node.type);
    const isPluginActive =
      Boolean(matchedWidget) && activeSlugs.includes(pluginSlug);

    if (!isPluginActive || !matchedWidget) {
      if (!isEditor) return null;
      return (
        <div
          style={css}
          className="p-5 rounded-2xl border border-dashed border-amber-400 bg-amber-50/90 text-amber-950 space-y-1.5"
        >
          <p className="text-xs font-extrabold uppercase tracking-wider">
            Plugin Inactive ({pluginSlug}) — Configuration Preserved
          </p>
          <p className="text-xs text-amber-900/80">
            This widget belongs to a deactivated or removed plugin. Page settings are preserved; re-activate the plugin to restore live rendering.
          </p>
        </div>
      );
    }

    return (
      <PluginRuntimeWidgetRenderer
        widget={matchedWidget}
        nodeId={node.id}
        content={c}
        isEditor={isEditor}
      />
    );
  }

  switch (node.type) {
    case "heading": {
      const tag = String(c.tag || "h2");
      const eyebrow = String(c.eyebrow || "").trim();
      const text = String(c.text || "");
      const sizeClasses: Record<string, string> = {
        sm: "text-base sm:text-lg",
        base: "text-lg sm:text-xl",
        lg: "text-xl sm:text-2xl",
        xl: "text-2xl sm:text-3xl",
        "2xl": "text-3xl sm:text-4xl",
        "3xl": "text-3xl sm:text-5xl",
        "4xl": "text-4xl sm:text-5xl lg:text-[3.5rem]",
      };
      const weightClass =
        effectiveStyle.fontWeight === "normal"
          ? "font-normal"
          : effectiveStyle.fontWeight === "medium"
          ? "font-medium"
          : effectiveStyle.fontWeight === "semibold"
          ? "font-semibold"
          : "font-bold";

      const classes = cn(
        fontFamilyClass,
        effectiveStyle.fontSize && sizeClasses[effectiveStyle.fontSize]
          ? sizeClasses[effectiveStyle.fontSize]
          : !effectiveStyle.fontSize
          ? "text-2xl sm:text-3xl"
          : "",
        weightClass,
        "tracking-tight leading-[1.12] [overflow-wrap:anywhere]",
        !effectiveStyle.textColor &&
          !effectiveStyle.gradientText &&
          (isDarkContext ? "text-white" : "text-[#000000]")
      );

      // Avoid double-applying fontSize token class + raw rem when token key matches
      const cleanCss = { ...css };
      if (effectiveStyle.fontSize && sizeClasses[effectiveStyle.fontSize]) {
        delete cleanCss.fontSize;
      }

      const segments = Array.isArray(c.segments)
        ? (c.segments as StudioTextSegment[])
        : undefined;
      const useRichSegments = Boolean(c.useRichSegments && segments?.length);
      const textAnim = String(c.textAnimation || "none") as StudioTextAnimationType;
      const rotateWordsRaw = String(c.rotateWords || "");
      const hasAnimatedOrRich =
        useRichSegments || (textAnim !== "none" && textAnim !== undefined);
      const contentEl =
        isEditor && editingField === "text" && !node.locked
          ? renderEditableSpan("text", text, false)
          : hasAnimatedOrRich
            ? (
                <RichAnimatedTextRenderer
                  plainText={text}
                  segments={segments}
                  useRichSegments={useRichSegments}
                  animation={textAnim}
                  rotateWordsRaw={rotateWordsRaw}
                  durationMs={effectiveStyle.animationDurationMs}
                  isDarkContext={isDarkContext}
                />
              )
            : renderEditableSpan("text", text, false);
      const TagEl =
        tag === "h1" ? (
          <h1 className={classes}>{contentEl}</h1>
        ) : tag === "h3" ? (
          <h3 className={classes}>{contentEl}</h3>
        ) : tag === "h4" ? (
          <h4 className={classes}>{contentEl}</h4>
        ) : (
          <h2 className={classes}>{contentEl}</h2>
        );

      return (
        <div
          className={cn(alignClass)}
          style={cleanCss}
          onDoubleClick={(e) => {
            if (!isEditor || node.locked) return;
            e.stopPropagation();
            setEditingField("text");
          }}
        >
          {eyebrow ? (
            <span
              className={cn(
                "inline-block text-xs font-bold uppercase tracking-[0.16em] mb-2.5",
                isDarkContext ? "text-[#D5F36A]" : "text-[#000000]/70"
              )}
            >
              {eyebrow}
            </span>
          ) : null}
          {TagEl}
        </div>
      );
    }

    case "text": {
      const sizeMap: Record<string, string> = {
        xs: "text-xs",
        sm: "text-sm",
        base: "text-base",
        lg: "text-lg",
        xl: "text-xl",
      };
      const cleanCss = { ...css };
      if (effectiveStyle.fontSize && sizeMap[effectiveStyle.fontSize]) {
        delete cleanCss.fontSize;
      }
      const textVal = String(c.text || "");
      const segments = Array.isArray(c.segments)
        ? (c.segments as StudioTextSegment[])
        : undefined;
      const useRichSegments = Boolean(c.useRichSegments && segments?.length);
      const textAnim = String(c.textAnimation || "none") as StudioTextAnimationType;
      const rotateWordsRaw = String(c.rotateWords || "");
      const hasAnimatedOrRich =
        useRichSegments || (textAnim !== "none" && textAnim !== undefined);
      return (
        <div
          className={cn(
            fontFamilyClass,
            effectiveStyle.fontSize && sizeMap[effectiveStyle.fontSize]
              ? sizeMap[effectiveStyle.fontSize]
              : !effectiveStyle.fontSize
              ? "text-base"
              : "",
            alignClass,
            "leading-relaxed whitespace-pre-line",
            !effectiveStyle.textColor &&
              (isDarkContext ? "text-white/80" : "text-[#252525]/80")
          )}
          style={cleanCss}
          onDoubleClick={(e) => {
            if (!isEditor || node.locked) return;
            e.stopPropagation();
            setEditingField("text");
          }}
        >
          {isEditor && editingField === "text" && !node.locked
            ? renderEditableSpan("text", textVal, true)
            : hasAnimatedOrRich
              ? (
                  <RichAnimatedTextRenderer
                    plainText={textVal}
                    segments={segments}
                    useRichSegments={useRichSegments}
                    animation={textAnim}
                    rotateWordsRaw={rotateWordsRaw}
                    durationMs={effectiveStyle.animationDurationMs}
                    isDarkContext={isDarkContext}
                  />
                )
              : renderEditableSpan("text", textVal, true)}
        </div>
      );
    }

    case "button": {
      const variant = String(c.variant || "lime");
      const btnStyles: Record<string, string> = {
        lime: "bg-[#D5F36A] text-[#000000] border border-[#D5F36A] hover:bg-white hover:text-[#000000]",
        black:
          "bg-[#000000] text-[#D5F36A] border border-[#000000] hover:bg-[#1A1A1A]",
        "outline-dark":
          "bg-transparent text-[#252525] border border-[#252525]/35 hover:bg-[#000000] hover:text-[#D5F36A]",
        "outline-light":
          "bg-transparent text-white border border-white/35 hover:border-[#D5F36A] hover:text-[#D5F36A]",
      };
      const justifyClass =
        effectiveStyle.textAlign === "center"
          ? "justify-center"
          : effectiveStyle.textAlign === "right"
          ? "justify-end"
          : "justify-start";

      const href = String(c.href || "/start-a-project");
      const openInNewTab = Boolean(c.openInNewTab);
      const isFullWidth = Boolean(c.fullWidth);
      const iconPos = String(c.iconPosition || "right") as
        | "left"
        | "right"
        | "none";
      const customButtonInline: React.CSSProperties = {};
      if (effectiveStyle.backgroundColor) {
        customButtonInline.backgroundColor = effectiveStyle.backgroundColor;
      }
      if (effectiveStyle.textColor) {
        customButtonInline.color = effectiveStyle.textColor;
      }
      if (effectiveStyle.borderColor || c.borderColor) {
        customButtonInline.borderColor = String(
          effectiveStyle.borderColor || c.borderColor
        );
        customButtonInline.borderWidth = effectiveStyle.borderWidth || "1px";
        customButtonInline.borderStyle = "solid";
      }
      if (effectiveStyle.borderRadius) {
        customButtonInline.borderRadius = effectiveStyle.borderRadius;
      }
      if (effectiveStyle.shapePreset || effectiveStyle.customClipPath) {
        Object.assign(
          customButtonInline,
          getInlineShapeCss(
            effectiveStyle.shapePreset,
            effectiveStyle.customClipPath,
            customButtonInline.borderRadius?.toString() || "9999px"
          )
        );
      }
      if (effectiveStyle.widgetGap) {
        customButtonInline.gap = effectiveStyle.widgetGap;
      }
      if (effectiveStyle.widgetInternalAlign) {
        customButtonInline.justifyContent = effectiveStyle.widgetInternalAlign;
      }

      const iconNode =
        iconPos === "none" ? null : <ArrowUpRight className="w-4 h-4 shrink-0" />;

      const hasCustomBtnColors = Boolean(
        effectiveStyle.backgroundColor || effectiveStyle.textColor || c.borderColor
      );

      const inner = (
        <span
          style={customButtonInline}
          className={cn(
            "items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold transition-all",
            isFullWidth ? "flex w-full" : "inline-flex",
            iconPos === "left" ? "flex-row-reverse" : "flex-row",
            !hasCustomBtnColors
              ? btnStyles[variant] || btnStyles.lime
              : "hover:opacity-90"
          )}
          onDoubleClick={(e) => {
            if (!isEditor || node.locked) return;
            e.stopPropagation();
            setEditingField("label");
          }}
        >
          <span>{renderEditableSpan("label", String(c.label || "Learn More"))}</span>
          {iconNode}
        </span>
      );

      const wrapperCss = { ...css };
      delete wrapperCss.backgroundColor;
      delete wrapperCss.color;

      return (
        <div
          className={cn(
            "flex",
            isFullWidth ? "w-full" : "",
            justifyClass
          )}
          style={wrapperCss}
        >
          {isEditor ? (
            inner
          ) : openInNewTab ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={isFullWidth ? "block w-full" : "inline-block"}
            >
              {inner}
            </a>
          ) : (
            <Link
              href={href}
              className={isFullWidth ? "block w-full" : "inline-block"}
            >
              {inner}
            </Link>
          )}
        </div>
      );
    }

    case "image": {
      const url = String(c.url || "");
      const alt = String(c.alt || "Visual graphic");
      const caption = String(c.caption || "").trim();
      const aspectClass = effectiveStyle.height
        ? ""
        : c.aspect === "4:3"
        ? "aspect-[4/3]"
        : c.aspect === "1:1"
        ? "aspect-square"
        : c.aspect === "auto"
        ? ""
        : "aspect-video";
      const activeFit = String(effectiveStyle.objectFit || c.objectFit || "cover");
      const fit =
        activeFit === "contain"
          ? "object-contain"
          : activeFit === "fill"
          ? "object-fill"
          : activeFit === "scale-down"
          ? "object-scale-down"
          : activeFit === "none"
          ? "object-none"
          : "object-cover";
      const objPos = effectiveStyle.objectPosition || String(c.objectPosition || "center");
      const figFlexJustify =
        effectiveStyle.textAlign === "center"
          ? "items-center"
          : effectiveStyle.textAlign === "right"
          ? "items-end"
          : "items-start";

      return (
        <figure
          className={cn("flex flex-col", figFlexJustify, alignClass)}
          style={css}
        >
          {url ? (
            <div
              className={cn(
                "overflow-hidden border w-full flex",
                effectiveStyle.verticalAlign === "center"
                  ? "items-center"
                  : effectiveStyle.verticalAlign === "flex-end"
                  ? "items-end"
                  : "items-start",
                isDarkContext ? "border-white/15" : "border-[#252525]/15",
                aspectClass
              )}
              style={{
                borderRadius: effectiveStyle.borderRadius || "16px",
                height: effectiveStyle.height || undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={alt}
                style={{ objectPosition: objPos }}
                className={cn(
                  "w-full h-full",
                  fit,
                  (Boolean(c.hoverZoom) || effectiveStyle.hoverEffect === "scale") &&
                    "transition-transform duration-500 hover:scale-105"
                )}
              />
            </div>
          ) : (
            <div className="p-8 rounded-2xl border border-dashed border-[#252525]/30 text-xs text-center opacity-70">
              Select an image URL or upload an asset in the Inspector
            </div>
          )}
          {caption ? (
            <figcaption
              className={cn(
                "mt-2 text-xs",
                isDarkContext ? "text-white/65" : "text-[#252525]/65"
              )}
            >
              {caption}
            </figcaption>
          ) : null}
        </figure>
      );
    }

    case "video": {
      const rawUrl = String(c.url || "");
      const embedUrl = getYoutubeOrVimeoEmbed(rawUrl);
      const title = String(c.title || "Embedded video");
      return (
        <div
          className={cn(
            "overflow-hidden border aspect-video bg-black",
            isDarkContext ? "border-white/15" : "border-[#252525]/15"
          )}
          style={{ borderRadius: effectiveStyle.borderRadius || "16px", ...css }}
        >
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={title}
              allowFullScreen
              className="w-full h-full"
            />
          ) : rawUrl ? (
            <video src={rawUrl} controls className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/60 text-xs p-6">
              Paste a YouTube, Vimeo, or MP4 video URL in the Inspector
            </div>
          )}
        </div>
      );
    }

    case "icon-box": {
      const iconKey = String(c.icon || "sparkles") as keyof typeof ICONS;
      const Icon = ICONS[iconKey] || Sparkles;
      const layoutDir =
        effectiveStyle.widgetLayoutDirection ||
        (c.iconPosition === "bottom"
          ? "column-reverse"
          : c.iconPosition === "left"
          ? "row"
          : c.iconPosition === "right"
          ? "row-reverse"
          : "column");
      const iconAlign =
        effectiveStyle.widgetInternalAlign ||
        (effectiveStyle.textAlign === "center"
          ? "center"
          : effectiveStyle.textAlign === "right"
          ? "flex-end"
          : "flex-start");
      const iconTextGap = effectiveStyle.widgetGap || "12px";

      return (
        <div
          className={cn(
            "rounded-2xl border p-6 flex",
            !effectiveStyle.backgroundColor &&
              (isDarkContext
                ? "border-white/15 bg-white/[0.04]"
                : "border-[#252525]/15 bg-[#F7F5EF]"),
            alignClass
          )}
          style={{
            flexDirection: layoutDir,
            alignItems:
              layoutDir === "row" || layoutDir === "row-reverse"
                ? iconAlign === "stretch"
                  ? "flex-start"
                  : iconAlign
                : iconAlign,
            gap: iconTextGap,
            ...css,
          }}
        >
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
              isDarkContext
                ? "bg-[#D5F36A] text-[#000000]"
                : "bg-[#000000] text-[#D5F36A]"
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 min-w-0 flex-1">
            <h3
              className={cn(
                "font-display text-lg font-bold",
                !effectiveStyle.textColor &&
                  (isDarkContext ? "text-white" : "text-[#000000]")
              )}
            >
              {String(c.title || "Feature Title")}
            </h3>
            <p
              className={cn(
                "text-sm leading-relaxed",
                !effectiveStyle.textColor &&
                  (isDarkContext ? "text-white/75" : "text-[#252525]/75")
              )}
            >
              {String(c.description || "")}
            </p>
          </div>
        </div>
      );
    }

    case "spacer": {
      const height = Number(c.height || 32);
      return (
        <div
          style={{ height: `${Math.max(8, Math.min(300, height))}px`, ...css }}
          className={cn(
            isEditor &&
              "border border-dashed border-[#252525]/25 rounded flex items-center justify-center text-[10px] opacity-60"
          )}
        >
          {isEditor ? `Spacer (${height}px)` : null}
        </div>
      );
    }

    case "divider": {
      const widthPct = Math.max(10, Math.min(100, Number(c.widthPercent || 100)));
      return (
        <div className={cn("py-2", alignClass)} style={css}>
          <hr
            style={{ width: `${widthPct}%` }}
            className={cn(
              "border-0 h-px inline-block",
              isDarkContext ? "bg-white/20" : "bg-[#252525]/20"
            )}
          />
        </div>
      );
    }

    case "cta-banner": {
      const btnHref = String(c.buttonHref || "/start-a-project");
      const btnLabel = String(c.buttonLabel || "Get Started");
      const contentAlign = String(c.contentAlign || "left");
      const alignMeta = getCardAlignClasses(contentAlign);
      const btnBg = String(c.buttonBgColor || "#D5F36A");
      const btnText = String(c.buttonTextColor || "#000000");
      const btnBorder = String(c.buttonBorderColor || "");
      const btnRadius =
        c.buttonRadius !== undefined && Number.isFinite(Number(c.buttonRadius))
          ? `${Number(c.buttonRadius)}px`
          : "9999px";
      const buttonInner = (
        <span
          style={{
            backgroundColor: btnBg,
            color: btnText,
            borderColor: btnBorder || "transparent",
            borderWidth: btnBorder ? "1px" : undefined,
            borderStyle: btnBorder ? "solid" : undefined,
            borderRadius: btnRadius,
          }}
          className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold shrink-0 hover:opacity-90 transition-opacity"
        >
          <span>{btnLabel}</span>
          <ArrowUpRight className="w-4 h-4" />
        </span>
      );

      return (
        <div
          className={cn(
            "rounded-3xl bg-[#000000] text-white border border-white/15 p-8 sm:p-10 flex flex-col gap-6",
            contentAlign === "center"
              ? "items-center text-center"
              : "md:flex-row md:items-center justify-between"
          )}
          style={css}
        >
          <div className={cn("space-y-2 max-w-2xl flex flex-col", alignMeta.box)}>
            {c.eyebrow ? (
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
                {String(c.eyebrow)}
              </p>
            ) : null}
            <h3
              className="font-display text-2xl sm:text-3xl font-bold"
              style={{ color: effectiveStyle.textColor || "#FFFFFF" }}
            >
              {String(c.heading || "Ready to build?")}
            </h3>
            {c.description ? (
              <p className="text-sm opacity-80 leading-relaxed">
                {String(c.description)}
              </p>
            ) : null}
          </div>
          {isEditor ? (
            buttonInner
          ) : (
            <Link href={btnHref} className="shrink-0">
              {buttonInner}
            </Link>
          )}
        </div>
      );
    }

    case "card-grid": {
      const cards = Array.isArray(c.cards)
        ? (c.cards as Array<{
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
          }>)
        : [];
      const cols = Math.max(1, Math.min(4, Number(c.columns || 3)));
      const vp = interactive?.viewport;
      const gridCls =
        isEditor && vp === "mobile"
          ? "grid-cols-1"
          : isEditor && vp === "tablet"
          ? "grid-cols-2"
          : cols === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : cols === 2
          ? "grid-cols-1 md:grid-cols-2"
          : cols === 1
          ? "grid-cols-1"
          : "grid-cols-1 md:grid-cols-3";
      const contentAlign = String(c.contentAlign || "left");
      const alignMeta = getCardAlignClasses(contentAlign);
      const cardVariant = String(c.cardVariant || "auto");
      const cardShape = String(c.cardShape || "rounded");
      const cardCustomClip = String(c.cardCustomClipPath || "");
      const cardBgColor = String(c.cardBgColor || "");
      const cardTextColor = String(c.cardTextColor || "");
      const cardBorderColor = String(c.cardBorderColor || "");
      const globalBtnStyle = String(c.buttonStyle || "solid");
      const globalBtnBg = String(c.buttonBgColor || "");
      const globalBtnText = String(c.buttonTextColor || "");
      const globalBtnBorder = String(c.buttonBorderColor || "");
      const varMeta =
        cardVariant === "auto"
          ? {
              cls: isDarkContext
                ? "border-white/15 bg-white/[0.04]"
                : "border-[#252525]/15 bg-[#F7F5EF]",
              dark: isDarkContext,
            }
          : getCardVariantClasses(cardVariant, isDarkContext);
      const hasEffect =
        Boolean(node.advanced?.containerEffect) &&
        node.advanced?.containerEffect !== "none";

      const renderedCards = cards.map((card, idx) => {
        const IconComp =
          ICONS[(card.icon as keyof typeof ICONS) || "sparkles"] || Sparkles;
        const btnPres = resolveCardButtonPresentation({
          buttonStyle: globalBtnStyle,
          buttonBgColor: card.buttonBgColor || globalBtnBg,
          buttonTextColor: card.buttonTextColor || globalBtnText,
          buttonBorderColor: globalBtnBorder,
          buttonRadius: c.buttonRadius,
          cardIsDark: varMeta.dark,
        });
        const cardBtnLabel = String(card.buttonLabel || "").trim();
        const cardBtnHref = String(card.buttonHref || "#");

        return (
          <div
            key={`${idx}-${card.title}`}
            style={{
              ...getInlineShapeCss(cardShape, cardCustomClip, "16px"),
              ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
              ...(cardTextColor ? { color: cardTextColor } : {}),
              ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
            }}
            className={cn(
              "border overflow-hidden flex flex-col justify-between h-full transition-all",
              varMeta.cls
            )}
          >
            {card.imageUrl ? (
              <div className="aspect-[16/10] bg-black/10 overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.imageUrl}
                  alt={card.title || ""}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
            <div className={cn("p-6 flex-1 flex flex-col justify-between gap-4", alignMeta.box)}>
              <div className={cn("w-full flex flex-col gap-2.5", alignMeta.box)}>
                {card.iconCustomUrl ? (
                  <div
                    className={cn(
                      "w-11 h-11 rounded-xl overflow-hidden bg-[#D5F36A]/20 p-1.5 flex items-center justify-center",
                      alignMeta.self
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={card.iconCustomUrl} alt="" className="w-full h-full object-contain" />
                  </div>
                ) : card.icon ? (
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl bg-[#D5F36A] text-[#000000] flex items-center justify-center",
                      alignMeta.self
                    )}
                  >
                    <IconComp className="w-5 h-5" />
                  </div>
                ) : null}
                {card.badge ? (
                  <span
                    className={cn(
                      "inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold",
                      cardVariant === "lime"
                        ? "bg-[#000000] text-[#D5F36A]"
                        : "bg-[#000000] text-[#D5F36A]"
                    )}
                  >
                    {card.badge}
                  </span>
                ) : null}
                <h4
                  className={cn(
                    "font-display text-lg font-bold",
                    !cardTextColor && (varMeta.dark ? "text-white" : "text-[#000000]")
                  )}
                >
                  {card.title}
                </h4>
                <p
                  className={cn(
                    "text-sm leading-relaxed",
                    !cardTextColor && (varMeta.dark ? "text-white/75" : "text-[#252525]/75")
                  )}
                >
                  {card.description}
                </p>
              </div>
              {cardBtnLabel ? (
                isEditor ? (
                  <span
                    style={btnPres.inline}
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-bold",
                      btnPres.renderAsPill ? "px-4 py-2" : ""
                    )}
                  >
                    <span>{cardBtnLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <Link
                    href={cardBtnHref}
                    style={btnPres.inline}
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-bold hover:opacity-90",
                      btnPres.renderAsPill ? "px-4 py-2" : "hover:underline"
                    )}
                  >
                    <span>{cardBtnLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )
              ) : null}
            </div>
          </div>
        );
      });

      if (hasEffect) {
        return (
          <div style={css} className="w-full">
            <ContainerEffectWrapper
              childrenNodes={renderedCards}
              advanced={node.advanced}
              isEditor={isEditor}
            />
          </div>
        );
      }

      return (
        <div className={cn("grid gap-5", gridCls)} style={css}>
          {renderedCards}
        </div>
      );
    }

    case "metric-row": {
      const items = Array.isArray(c.items)
        ? (c.items as Array<{ value?: string; label?: string; detail?: string }>)
        : [];
      const vp = interactive?.viewport;
      const cols = Math.max(1, Math.min(4, Number(c.columns || 3)));
      const gridCls =
        isEditor && vp === "mobile"
          ? "grid-cols-1"
          : isEditor && vp === "tablet"
          ? "grid-cols-2"
          : cols === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : cols === 2
          ? "grid-cols-1 sm:grid-cols-2"
          : "grid-cols-1 sm:grid-cols-3";
      const contentAlign = String(c.contentAlign || "center");
      const alignMeta = getCardAlignClasses(contentAlign);
      const cardVariant = String(c.cardVariant || "auto");
      const cardShape = String(c.cardShape || "rounded");
      const cardCustomClip = String(c.cardCustomClipPath || "");
      const cardBgColor = String(c.cardBgColor || "");
      const cardTextColor = String(c.cardTextColor || "");
      const cardBorderColor = String(c.cardBorderColor || "");
      const varMeta = getCardVariantClasses(cardVariant, isDarkContext);
      const hasEffect =
        Boolean(node.advanced?.containerEffect) &&
        node.advanced?.containerEffect !== "none";

      const renderedMetrics = items.map((item, idx) => (
        <div
          key={`${idx}-${item.label}`}
          style={{
            ...getInlineShapeCss(cardShape, cardCustomClip, "16px"),
            ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
            ...(cardTextColor ? { color: cardTextColor } : {}),
            ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
          }}
          className={cn("border p-6 flex flex-col justify-center", alignMeta.box, varMeta.cls)}
        >
          <p
            className={cn(
              "font-display text-3xl sm:text-4xl font-extrabold",
              !cardTextColor && (varMeta.dark ? "text-[#D5F36A]" : "text-[#000000]")
            )}
          >
            {item.value}
          </p>
          <p
            className={cn(
              "mt-1 text-xs uppercase tracking-wider font-semibold",
              !cardTextColor && (varMeta.dark ? "text-white/75" : "text-[#252525]/70")
            )}
          >
            {item.label}
          </p>
          {item.detail ? (
            <p className="mt-1.5 text-xs opacity-70">{item.detail}</p>
          ) : null}
        </div>
      ));

      if (hasEffect) {
        return (
          <div style={css} className="w-full">
            <ContainerEffectWrapper
              childrenNodes={renderedMetrics}
              advanced={node.advanced}
              isEditor={isEditor}
            />
          </div>
        );
      }

      return (
        <div className={cn("grid gap-5", gridCls)} style={css}>
          {renderedMetrics}
        </div>
      );
    }

    case "testimonial": {
      return (
        <blockquote
          className={cn(
            "rounded-2xl border p-6 sm:p-8 space-y-4",
            !effectiveStyle.backgroundColor &&
              (isDarkContext
                ? "border-white/15 bg-white/[0.04]"
                : "border-[#252525]/15 bg-[#F7F5EF]")
          )}
          style={css}
        >
          <p
            className={cn(
              "font-display text-lg sm:text-xl font-medium leading-relaxed",
              isDarkContext ? "text-white" : "text-[#000000]"
            )}
          >
            &ldquo;{String(c.quote || "")}&rdquo;
          </p>
          <footer className="text-xs">
            <strong
              className={cn(
                "block text-sm",
                isDarkContext ? "text-[#D5F36A]" : "text-[#000000]"
              )}
            >
              {String(c.author || "")}
            </strong>
            <span className={isDarkContext ? "text-white/65" : "text-[#252525]/70"}>
              {String(c.role || "")}
            </span>
          </footer>
        </blockquote>
      );
    }

    case "faq-list": {
      const items = Array.isArray(c.items)
        ? (c.items as Array<{ question: string; answer: string }>)
        : [];
      return <FaqAccordionBlock items={items} isDarkSection={isDarkContext} />;
    }

    case "enquiry-form": {
      if (isEditor) {
        return (
          <div
            style={css}
            className={cn(
              "rounded-3xl border border-[#252525]/20 bg-white text-[#252525] p-6 sm:p-8 space-y-4",
              alignClass
            )}
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#000000] text-[#D5F36A] flex items-center justify-center">
                <MailCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="font-display text-lg font-bold text-[#000000]">
                  {String(c.heading || "Interactive 6-Step Project Enquiry Form")}
                </h4>
                <p className="text-xs text-[#252525]/70">
                  {String(
                    c.subheading ||
                      "Full interactive discovery wizard renders live for visitors."
                  )}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 pt-2">
              {["Contact", "Business", "Challenge", "Services", "Project", "Review"].map(
                (stepLabel, idx) => (
                  <div
                    key={stepLabel}
                    className={cn(
                      "py-2 px-1 rounded-lg text-center text-[10px] font-bold border",
                      idx === 0
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-[#F7F5EF] text-[#252525]/70 border-[#252525]/15"
                    )}
                  >
                    {idx + 1}. {stepLabel}
                  </div>
                )
              )}
            </div>
          </div>
        );
      }
      return (
        <div
          style={css}
          className={cn(
            "rounded-3xl border border-[#252525]/15 bg-white text-[#252525] p-6 sm:p-10",
            alignClass
          )}
        >
          <Suspense
            fallback={
              <div className="py-10 text-center text-sm">Loading project brief...</div>
            }
          >
            <ProjectEnquiryWizard
              budgetOptions={
                liveContext?.budgetOptions || DEFAULT_SITE_SETTINGS.budgetOptions
              }
              timelineOptions={
                liveContext?.timelineOptions ||
                DEFAULT_SITE_SETTINGS.timelineOptions
              }
              notificationEmail={
                liveContext?.notificationEmail || "stackcodesign@gmail.com"
              }
            />
          </Suspense>
        </div>
      );
    }

    case "services-grid": {
      const limit = Math.max(1, Math.min(12, Number(c.limit || 6)));
      const list = (liveContext?.services || DEFAULT_SERVICES).slice(0, limit);
      const cols = Math.max(1, Math.min(4, Number(c.columns || 3)));
      const defaultCtaLabel = String(c.ctaLabel || "Explore Service");
      const vp = interactive?.viewport;
      const gridCls =
        isEditor && vp === "mobile"
          ? "grid-cols-1"
          : isEditor && vp === "tablet"
          ? "grid-cols-2"
          : cols === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : cols === 2
          ? "grid-cols-1 md:grid-cols-2"
          : cols === 1
          ? "grid-cols-1"
          : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
      const contentAlign = String(c.contentAlign || "left");
      const alignMeta = getCardAlignClasses(contentAlign);
      const cardVariant = String(c.cardVariant || "auto");
      const cardShape = String(c.cardShape || "rounded");
      const cardCustomClip = String(c.cardCustomClipPath || "");
      const cardBgColor = String(c.cardBgColor || "");
      const cardTextColor = String(c.cardTextColor || "");
      const cardBorderColor = String(c.cardBorderColor || "");
      const globalBtnStyle = String(c.buttonStyle || "link");
      const globalBtnBg = String(c.buttonBgColor || "");
      const globalBtnText = String(c.buttonTextColor || "");
      const globalBtnBorder = String(c.buttonBorderColor || "");
      const showBadge = c.showBadge !== false;
      const showIcon = Boolean(c.showIcon);
      const globalIconUrl = String(c.iconCustomUrl || "");
      const varMeta = getCardVariantClasses(cardVariant, isDarkContext);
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
          iconCustomUrl?: string;
          buttonBgColor?: string;
          buttonTextColor?: string;
        }
      >;
      const hasEffect =
        Boolean(node.advanced?.containerEffect) &&
        node.advanced?.containerEffect !== "none";

      const serviceCards = list.map((svc) => {
        const ov =
          overrides[svc.slug] ||
          (svc.id ? overrides[svc.id] : undefined) ||
          {};
        const titleText = ov.title || svc.name;
        const descText = ov.description || svc.shortDescription;
        const badgeText = ov.badge || svc.category.replace(/_/g, " ");
        const ctaLabel = ov.ctaLabel || defaultCtaLabel;
        const ctaHref = ov.ctaHref || `/services/${svc.slug}`;
        const iconUrl = ov.iconCustomUrl || globalIconUrl;
        const btnPres = resolveCardButtonPresentation({
          buttonStyle: globalBtnStyle,
          buttonBgColor: ov.buttonBgColor || globalBtnBg,
          buttonTextColor: ov.buttonTextColor || globalBtnText,
          buttonBorderColor: globalBtnBorder,
          buttonRadius: c.buttonRadius,
          cardIsDark: varMeta.dark,
        });

        return (
          <div
            key={svc.slug}
            style={{
              ...getInlineShapeCss(cardShape, cardCustomClip, "16px"),
              ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
              ...(cardTextColor ? { color: cardTextColor } : {}),
              ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
            }}
            className={cn(
              "border overflow-hidden flex flex-col justify-between h-full transition-all",
              varMeta.cls
            )}
          >
            {ov.imageUrl ? (
              <div className="aspect-[16/10] bg-black/10 overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ov.imageUrl} alt={titleText} className="w-full h-full object-cover" />
              </div>
            ) : null}
            <div className={cn("p-6 flex-1 flex flex-col justify-between gap-4", alignMeta.box)}>
              <div className={cn("w-full flex flex-col gap-2.5", alignMeta.box)}>
                {showIcon && iconUrl ? (
                  <div
                    className={cn(
                      "w-11 h-11 rounded-xl overflow-hidden bg-[#D5F36A]/20 p-1.5 flex items-center justify-center",
                      alignMeta.self
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={iconUrl} alt="" className="w-full h-full object-contain" />
                  </div>
                ) : null}
                {showBadge && badgeText ? (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#000000] text-[#D5F36A] text-[10px] font-bold uppercase tracking-wider">
                    {badgeText}
                  </span>
                ) : null}
                <h4
                  className={cn(
                    "font-display text-lg font-bold",
                    !cardTextColor && (varMeta.dark ? "text-white" : "text-[#000000]")
                  )}
                >
                  {titleText}
                </h4>
                <p
                  className={cn(
                    "text-sm leading-relaxed",
                    !cardTextColor && (varMeta.dark ? "text-white/75" : "text-[#252525]/75")
                  )}
                >
                  {descText}
                </p>
              </div>
              {isEditor ? (
                <span
                  style={btnPres.inline}
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-bold",
                    btnPres.renderAsPill ? "px-4 py-2" : "",
                    !btnPres.inline?.color &&
                      (varMeta.dark ? "text-[#D5F36A]" : "text-[#000000]")
                  )}
                >
                  <span>{ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              ) : (
                <Link
                  href={ctaHref}
                  style={btnPres.inline}
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-bold transition-opacity",
                    btnPres.renderAsPill ? "px-4 py-2 hover:opacity-90" : "hover:underline",
                    !btnPres.inline?.color &&
                      (varMeta.dark ? "text-[#D5F36A]" : "text-[#000000]")
                  )}
                >
                  <span>{ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        );
      });

      if (hasEffect) {
        return (
          <div style={css} className="w-full">
            <ContainerEffectWrapper
              childrenNodes={serviceCards}
              advanced={node.advanced}
              isEditor={isEditor}
            />
          </div>
        );
      }

      return (
        <div className={cn("grid gap-5", gridCls)} style={css}>
          {serviceCards}
        </div>
      );
    }

    case "projects-grid": {
      const limit = Math.max(1, Math.min(9, Number(c.limit || 3)));
      const list = (liveContext?.projects || DEFAULT_PROJECTS).slice(0, limit);
      const cols = Math.max(1, Math.min(4, Number(c.columns || 3)));
      const defaultCtaLabel = String(c.ctaLabel || "View Case Study");
      const vp = interactive?.viewport;
      const gridCls =
        isEditor && vp === "mobile"
          ? "grid-cols-1"
          : isEditor && vp === "tablet"
          ? "grid-cols-2"
          : cols === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : cols === 2
          ? "grid-cols-1 md:grid-cols-2"
          : cols === 1
          ? "grid-cols-1"
          : "grid-cols-1 md:grid-cols-3";
      const contentAlign = String(c.contentAlign || "left");
      const alignMeta = getCardAlignClasses(contentAlign);
      const cardVariant = String(c.cardVariant || "auto");
      const cardShape = String(c.cardShape || "rounded");
      const cardCustomClip = String(c.cardCustomClipPath || "");
      const cardBgColor = String(c.cardBgColor || "");
      const cardTextColor = String(c.cardTextColor || "");
      const cardBorderColor = String(c.cardBorderColor || "");
      const globalBtnStyle = String(c.buttonStyle || "link");
      const globalBtnBg = String(c.buttonBgColor || "");
      const globalBtnText = String(c.buttonTextColor || "");
      const globalBtnBorder = String(c.buttonBorderColor || "");
      const showImage = c.showImage !== false;
      const showBadge = c.showBadge !== false;
      const varMeta = getCardVariantClasses(cardVariant, isDarkContext);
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
          iconCustomUrl?: string;
          buttonBgColor?: string;
          buttonTextColor?: string;
        }
      >;
      const hasEffect =
        Boolean(node.advanced?.containerEffect) &&
        node.advanced?.containerEffect !== "none";

      const projectCards = list.map((proj) => {
        const ov =
          overrides[proj.slug] ||
          (proj.id ? overrides[proj.id] : undefined) ||
          {};
        const titleText = ov.title || proj.name;
        const descText = ov.description || proj.shortDescription;
        const badgeText = ov.badge || `${proj.industry} · ${proj.platform}`;
        const coverImg = ov.imageUrl || proj.coverImage;
        const ctaLabel = ov.ctaLabel || defaultCtaLabel;
        const ctaHref = ov.ctaHref || `/work/${proj.slug}`;
        const btnPres = resolveCardButtonPresentation({
          buttonStyle: globalBtnStyle,
          buttonBgColor: ov.buttonBgColor || globalBtnBg,
          buttonTextColor: ov.buttonTextColor || globalBtnText,
          buttonBorderColor: globalBtnBorder,
          buttonRadius: c.buttonRadius,
          cardIsDark: varMeta.dark,
        });

        return (
          <div
            key={proj.slug}
            style={{
              ...getInlineShapeCss(cardShape, cardCustomClip, "16px"),
              ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
              ...(cardTextColor ? { color: cardTextColor } : {}),
              ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
            }}
            className={cn(
              "border overflow-hidden flex flex-col justify-between h-full transition-all",
              varMeta.cls
            )}
          >
            {showImage && coverImg ? (
              <div className="aspect-[16/10] bg-[#F7F5EF] border-b border-[#252525]/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverImg}
                  alt={titleText}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
            <div className={cn("p-5 space-y-3 flex-1 flex flex-col justify-between", alignMeta.box)}>
              <div className={cn("w-full flex flex-col gap-1.5", alignMeta.box)}>
                {ov.iconCustomUrl ? (
                  <div className={cn("w-10 h-10 rounded-lg overflow-hidden bg-[#D5F36A]/20 p-1", alignMeta.self)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ov.iconCustomUrl} alt="" className="w-full h-full object-contain" />
                  </div>
                ) : null}
                {showBadge ? (
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                    {badgeText}
                  </p>
                ) : null}
                <h4
                  className={cn(
                    "font-display text-lg font-bold",
                    !cardTextColor && (varMeta.dark ? "text-white" : "text-[#000000]")
                  )}
                >
                  {titleText}
                </h4>
                <p
                  className={cn(
                    "text-xs leading-relaxed",
                    !cardTextColor && (varMeta.dark ? "text-white/75" : "text-[#252525]/75")
                  )}
                >
                  {descText}
                </p>
              </div>
              {isEditor ? (
                <span
                  style={btnPres.inline}
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-bold",
                    btnPres.renderAsPill ? "px-4 py-2" : "",
                    !btnPres.inline?.color &&
                      (varMeta.dark ? "text-[#D5F36A]" : "text-[#000000]")
                  )}
                >
                  <span>{ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              ) : (
                <Link
                  href={ctaHref}
                  style={btnPres.inline}
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-bold transition-opacity",
                    btnPres.renderAsPill ? "px-4 py-2 hover:opacity-90" : "hover:underline",
                    !btnPres.inline?.color &&
                      (varMeta.dark ? "text-[#D5F36A]" : "text-[#000000]")
                  )}
                >
                  <span>{ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        );
      });

      if (hasEffect) {
        return (
          <div style={css} className="w-full">
            <ContainerEffectWrapper
              childrenNodes={projectCards}
              advanced={node.advanced}
              isEditor={isEditor}
            />
          </div>
        );
      }

      return (
        <div className={cn("grid gap-6", gridCls)} style={css}>
          {projectCards}
        </div>
      );
    }

    case "dynamic-collection": {
      return (
        <DynamicCollectionBlock
          node={node}
          c={c}
          isDarkContext={isDarkContext}
          isEditor={isEditor}
          viewport={interactive?.viewport}
          liveContext={liveContext}
          css={css}
        />
      );
    }

    case "html": {
      const html = sanitizeHtmlSnippet(String(c.html || ""));
      if (isEditor) {
        return (
          <div className="p-4 rounded-xl border border-dashed border-[#252525]/30 bg-white/80 text-[#252525] text-xs font-mono">
            &lt;HTML Block /&gt; ({html.length} chars — safely isolated in editor preview)
          </div>
        );
      }
      return (
        <div
          style={css}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    case "css": {
      const safeCss = String(c.css || "")
        .replace(/expression\s*\(/gi, "")
        .replace(/javascript\s*:/gi, "")
        .replace(/@import\b[^;]*;?/gi, "");
      return (
        <>
          {safeCss ? <style>{safeCss}</style> : null}
          {isEditor ? (
            <div className="p-3.5 rounded-xl border border-dashed border-black/25 bg-[#F7F5EF] text-xs font-mono text-black">
              &lt;Custom CSS Widget /&gt; ({safeCss.length} chars active)
            </div>
          ) : null}
        </>
      );
    }

    case "js": {
      const code = String(c.js || "");
      const runInPreview = Boolean(c.runInPreview);
      return (
        <>
          <IsolatedJsExecutor code={code} isEditor={isEditor} runInPreview={runInPreview} />
          {isEditor ? (
            <div className="p-3.5 rounded-xl border border-dashed border-black/25 bg-[#F7F5EF] text-xs font-mono text-black">
              &lt;Custom JS Lifecycle /&gt; ({code.length} chars · {runInPreview ? "Runs in preview + live" : "Runs on live front-end only"})
            </div>
          ) : null}
        </>
      );
    }

    case "accordion":
      return <AccordionWidget content={c} />;

    case "tabs":
      return <TabsWidget content={c} />;

    case "progress-bar":
      return <ProgressBarWidget content={c} />;

    case "counter":
      return <CounterWidget content={c} />;

    case "rating":
      return <RatingWidget content={c} />;

    case "pricing-table":
      return <PricingTableWidget content={c} />;

    case "countdown":
      return <CountdownWidget content={c} />;

    case "breadcrumbs":
      return <BreadcrumbsWidget content={c} />;

    case "search-bar":
      return <SearchBarWidget content={c} />;

    case "marquee":
      return <MarqueeWidget content={c} />;

    case "popup-trigger":
      return <PopupTriggerWidget content={c} isEditor={isEditor} />;

    case "3d-scroll-experience":
      return <ThreeDScrollExperienceWidget content={c} isEditor={isEditor} />;

    case "3d-card":
      return <ThreeDCardWidget content={c} />;

    case "3d-carousel":
      return <ThreeDCarouselWidget content={c} />;

    case "3d-object-viewer":
      return <ThreeDObjectViewerWidget content={c} />;

    case "3d-text":
      return <ThreeDTextWidget content={c} />;

    case "3d-gallery":
      return <ThreeDGalleryWidget content={c} />;

    case "3d-scene":
      return <ThreeDSceneWidget content={c} />;

    case "component-instance": {
      const compId = String(c.componentId || "");
      const compDef = compId ? liveContext?.componentsMap?.[compId] : undefined;
      if (!compDef) {
        return (
          <div className="p-6 rounded-2xl border border-dashed border-[#252525]/30 bg-[#F7F5EF] text-center space-y-1">
            <p className="text-xs font-bold text-[#000000]">
              {String(c.componentName || "Unlinked Component Instance")}
            </p>
            <p className="text-[11px] text-[#252525]/65">
              Select a Master Component from the Inspector to bind live content &amp; styling.
            </p>
          </div>
        );
      }
      const hydrated = resolveComponentInstanceNode(node, compDef);
      return (
        <StudioNodeView
          node={hydrated}
          parentDarkContext={isDarkContext}
          liveContext={liveContext}
        />
      );
    }
  }
}

function MotionEntranceWrapper({
  children,
  entrance,
  durationMs,
  delayMs,
  outerStyle,
  isEditor,
}: {
  children: React.ReactNode;
  entrance?: StudioStyleProps["entranceAnimation"];
  durationMs?: number;
  delayMs?: number;
  outerStyle?: React.CSSProperties;
  isEditor: boolean;
}) {
  const prefersReduced = useReducedMotion();
  if (isEditor || prefersReduced || !entrance || entrance === "none") {
    return <>{children}</>;
  }

  const initialMap = {
    "fade-in": { opacity: 0 },
    "fade-up": { opacity: 0, y: 24 },
    "fade-down": { opacity: 0, y: -24 },
    "zoom-in": { opacity: 0, scale: 0.94 },
    "slide-left": { opacity: 0, x: 28 },
  } as const;

  const initial = initialMap[entrance] || { opacity: 0 };
  const duration = Math.max(0.15, Math.min(2.5, (durationMs || 550) / 1000));
  const delay = Math.max(0, Math.min(2, (delayMs || 0) / 1000));

  return (
    <motion.div
      style={outerStyle}
      className="min-w-0"
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function StudioNodeView({
  node,
  parentDarkContext,
  interactive,
  liveContext,
}: {
  node: StudioNode;
  parentDarkContext: boolean;
  interactive?: StudioEditorInteractiveProps;
  liveContext?: ElementorLiveContext;
}) {
  const isEditor = Boolean(interactive);
  const viewport: StudioBreakpoint = interactive?.viewport || "desktop";
  const effectiveStyle = resolveEffectiveStyle(
    node,
    viewport,
    interactive?.activeCustomMaxWidthPx
  );
  const isSelected = interactive?.selectedNodeId === node.id;
  const hiddenAtCurrentVp = isHiddenAtViewport(node, viewport);
  const [dropActive, setDropActive] = useState(false);

  if (!isEditor && hiddenAtCurrentVp) {
    return null;
  }

  const nodeDarkContext =
    effectiveStyle.backgroundColor
      ? isDarkHex(effectiveStyle.backgroundColor)
      : node.content?.backgroundPreset === "black"
      ? true
      : parentDarkContext;

  const hoverClass =
    effectiveStyle.hoverEffect === "lift"
      ? "transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
      : effectiveStyle.hoverEffect === "scale"
      ? "transition-transform duration-300 hover:scale-[1.03]"
      : effectiveStyle.hoverEffect === "glow"
      ? "transition-shadow duration-300 hover:shadow-[0_14px_34px_rgba(213,243,106,0.28)]"
      : effectiveStyle.hoverEffect === "tilt"
      ? "transition-transform duration-300 hover:[transform:perspective(900px)_rotateX(3deg)_rotateY(-4deg)_translateY(-4px)]"
      : effectiveStyle.hoverEffect === "border-accent"
      ? "transition-colors duration-200 hover:!border-[#D5F36A]"
      : "";

  const liveVisClass = isEditor ? "" : buildLiveVisibilityClasses(node);
  const customClasses = node.advanced?.cssClasses || "";
  const safeAttrs = sanitizeSafeAttributes(node.advanced?.attributes);
  const isContainer = isContainerNodeType(node.type);

  const flexBadgeText =
    isContainer && effectiveStyle.display !== "grid"
      ? (() => {
          const dir = effectiveStyle.flexDirection || "column";
          const arrow =
            dir === "row"
              ? "ROW →"
              : dir === "row-reverse"
              ? "ROW ←"
              : dir === "column-reverse"
              ? "COL ↑"
              : "COL ↓";
          const gapLabel =
            effectiveStyle.rowGapCss || effectiveStyle.columnGapCss
              ? ` · ${effectiveStyle.rowGapCss || "0"}/${effectiveStyle.columnGapCss || "0"}`
              : effectiveStyle.gapCss
              ? ` · ${effectiveStyle.gapCss}`
              : typeof effectiveStyle.gap === "number"
              ? ` · ${effectiveStyle.gap}px`
              : "";
          return `${arrow}${gapLabel} (${node.children.length})`;
        })()
      : null;

  const selectionToolbar =
    isEditor && isSelected ? (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute -top-6 left-1 z-30 inline-flex items-center gap-1 px-2 py-0.5 rounded-t-md bg-[#D5F36A] text-[#000000] text-[10px] font-bold shadow-sm whitespace-nowrap"
      >
        {node.locked ? <Lock className="w-2.5 h-2.5" /> : <GripVertical className="w-2.5 h-2.5 cursor-grab" />}
        <span className="max-w-[130px] truncate">{node.name}</span>
        {flexBadgeText ? (
          <span className="px-1.5 py-0.2 rounded bg-black/15 text-[9px] font-extrabold tracking-tight">
            {flexBadgeText}
          </span>
        ) : null}
        {isContainer && !node.locked ? (
          <button
            type="button"
            title="Add child inside container"
            onClick={() => interactive.onRequestAddInContainer(node.id)}
            className="p-0.5 hover:bg-black/15 rounded cursor-pointer"
          >
            <Plus className="w-2.5 h-2.5" />
          </button>
        ) : null}
        {interactive.parentMap.get(node.id) ? (
          <button
            type="button"
            title="Select parent"
            onClick={() => {
              const p = interactive.parentMap.get(node.id);
              if (p) interactive.onSelectNode(p);
            }}
            className="p-0.5 hover:bg-black/15 rounded cursor-pointer"
          >
            <CornerLeftUp className="w-2.5 h-2.5" />
          </button>
        ) : null}
        {!node.locked ? (
          <>
            <button
              type="button"
              title="Move up"
              onClick={() => interactive.onStepMoveNode(node.id, "up")}
              className="p-0.5 hover:bg-black/15 rounded cursor-pointer"
            >
              <ArrowUp className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              title="Move down"
              onClick={() => interactive.onStepMoveNode(node.id, "down")}
              className="p-0.5 hover:bg-black/15 rounded cursor-pointer"
            >
              <ArrowDown className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              title="Duplicate"
              onClick={() => interactive.onDuplicateNode(node.id)}
              className="p-0.5 hover:bg-black/15 rounded cursor-pointer"
            >
              <Copy className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              title="Delete"
              onClick={() => interactive.onDeleteNode(node.id)}
              className="p-0.5 hover:bg-red-600 hover:text-white rounded cursor-pointer"
            >
              <Trash2 className="w-2.5 h-2.5" />
            </button>
          </>
        ) : null}
      </div>
    ) : null;

  const editorInteractiveProps = isEditor
    ? {
        draggable: !node.locked && node.type !== "section",
        onDragStart: (e: React.DragEvent) => {
          if (node.locked) return;
          e.stopPropagation();
          e.dataTransfer.setData(
            STUDIO_DND_MIME,
            JSON.stringify({ kind: "existing-node", nodeId: node.id } satisfies StudioDragPayload)
          );
          e.dataTransfer.effectAllowed = "move";
        },
        onClick: (e: React.MouseEvent) => {
          e.stopPropagation();
          interactive?.onSelectNode(node.id);
        },
        onContextMenu: (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          interactive?.onSelectNode(node.id);
          interactive?.onContextMenuNode(node.id, e.clientX, e.clientY);
        },
      }
    : {};

  // Render Section Root
  if (node.type === "section") {
    const padKey = String(node.content?.paddingY || "normal");
    const padCls =
      padKey === "compact"
        ? "py-10 md:py-12"
        : padKey === "spacious"
        ? "py-20 md:py-28"
        : "py-14 md:py-20";
    const maxWKey = String(node.content?.maxWidth || "boxed");
    const maxWCls =
      maxWKey === "narrow"
        ? "max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"
        : maxWKey === "full"
        ? "w-full px-4 sm:px-6 lg:px-8"
        : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";
    const borderCls = node.content?.borderBottom
      ? nodeDarkContext
        ? "border-b border-white/15"
        : "border-b border-[#252525]/15"
      : "";

    const secCss = buildNodeCssProperties(effectiveStyle, { isSectionRoot: true });
    if (!secCss.backgroundColor && !secCss.backgroundImage) {
      secCss.backgroundColor = nodeDarkContext ? "#000000" : "#FFFFFF";
    }
    if (!secCss.color) {
      secCss.color = nodeDarkContext ? "#FFFFFF" : "#252525";
    }

    const secInnerCss =
      node.advanced?.containerEffect && node.advanced.containerEffect !== "none"
        ? {}
        : buildSectionInnerCssProperties(effectiveStyle);
    const hasCustomSectionLayout =
      (!node.advanced?.containerEffect ||
        node.advanced.containerEffect === "none") &&
      (effectiveStyle.display === "flex" || effectiveStyle.display === "grid");

    const sectionChildrenRendered = node.children.map((child) => (
      <StudioNodeView
        key={child.id}
        node={child}
        parentDarkContext={nodeDarkContext}
        interactive={interactive}
        liveContext={liveContext}
      />
    ));

    return (
      <section
        id={node.advanced?.cssId || undefined}
        data-studio-node={node.id}
        {...safeAttrs}
        style={secCss}
        {...editorInteractiveProps}
        onDragOver={(e) => {
          if (!isEditor) return;
          e.preventDefault();
          e.stopPropagation();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          if (!interactive) return;
          e.preventDefault();
          e.stopPropagation();
          setDropActive(false);
          const payload = parseDragPayload(e);
          if (payload) {
            interactive.onDropPayload(node.id, null, payload);
          }
        }}
        className={cn(
          "relative transition-all",
          padCls,
          borderCls,
          hoverClass,
          liveVisClass,
          customClasses,
          isEditor && "cursor-pointer",
          isEditor && isSelected && "ring-2 ring-inset ring-[#D5F36A]",
          isEditor && dropActive && "ring-2 ring-[#3B82F6]",
          isEditor && hiddenAtCurrentVp && "opacity-40"
        )}
      >
        {selectionToolbar}
        {isEditor && dropActive ? (
          <div className="pointer-events-none absolute inset-x-4 top-2 z-30 text-center">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#3B82F6] text-white text-[10px] font-bold shadow">
              Drop inside {node.name}
            </span>
          </div>
        ) : null}
        {isEditor && hiddenAtCurrentVp ? (
          <span className="absolute top-2 right-2 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/75 text-white text-[10px]">
            <EyeOff className="w-3 h-3" /> Hidden
          </span>
        ) : null}
        <div
          data-studio-node-inner={node.id}
          style={secInnerCss}
          className={cn(maxWCls, !hasCustomSectionLayout && "space-y-5")}
        >
          {node.children.length === 0 && isEditor ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                interactive?.onRequestAddInContainer(node.id);
              }}
              className="w-full py-10 rounded-2xl border border-dashed border-current/30 flex items-center justify-center gap-2 text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add container or widget into {node.name}</span>
            </button>
          ) : (
            <ContainerEffectWrapper
              childrenNodes={sectionChildrenRendered}
              advanced={node.advanced}
              isEditor={isEditor}
            />
          )}
        </div>
      </section>
    );
  }

  // Render Container / Grid / Column / Card (Nestable Structural Nodes)
  if (isContainer) {
    const css = buildNodeCssProperties(effectiveStyle);
    const hasContainerEffect =
      Boolean(node.advanced?.containerEffect) &&
      node.advanced?.containerEffect !== "none";
    let containerClasses = "";

    if (hasContainerEffect) {
      containerClasses = "w-full";
      delete css.gridTemplateColumns;
      if (css.display === "grid" || css.display === "flex") {
        delete css.display;
      }
    } else if (node.type === "grid" && effectiveStyle.display !== "flex") {
      const cols = Math.max(
        1,
        Math.min(4, Number(effectiveStyle.gridColumns || node.content?.columns || 2))
      );
      const preset = String(node.content?.preset || `${cols}-col`);
      // Editor simulated viewport vs responsive Tailwind on public site
      if (isEditor && viewport === "mobile") {
        containerClasses = "grid grid-cols-1";
      } else if (isEditor && viewport === "tablet") {
        containerClasses = cols === 1 ? "grid grid-cols-1" : "grid grid-cols-2";
      } else if (preset === "1-2-col") {
        containerClasses = "grid grid-cols-1 md:grid-cols-[1fr_2fr]";
      } else if (preset === "2-1-col") {
        containerClasses = "grid grid-cols-1 md:grid-cols-[2fr_1fr]";
      } else if (cols === 4) {
        containerClasses = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
      } else if (cols === 3) {
        containerClasses = "grid grid-cols-1 md:grid-cols-3";
      } else if (cols === 2) {
        containerClasses = "grid grid-cols-1 md:grid-cols-2";
      } else {
        containerClasses = "grid grid-cols-1";
      }
      delete css.gridTemplateColumns;
      delete css.display;
    } else if (effectiveStyle.display !== "block" && effectiveStyle.display !== "grid") {
      if (!css.display) css.display = "flex";
      if (!css.flexDirection) css.flexDirection = "column";
      if (
        css.gap === undefined &&
        css.rowGap === undefined &&
        css.columnGap === undefined
      ) {
        css.gap = node.type === "card" ? "10px" : "14px";
      }
    }

    if (node.type === "card" && Boolean(node.content?.equalHeight) && !css.height) {
      css.height = "100%";
    }

    const outerFlexCss = pickFlexItemCss(css);

    const cardVariant = String(node.content?.cardVariant || "auto");
    const cardAlign = String(node.content?.contentAlign || "");
    const cardAlignCls =
      cardAlign === "center"
        ? "text-center items-center"
        : cardAlign === "right"
          ? "text-right items-end"
          : cardAlign === "left"
            ? "text-left items-start"
            : "";

    const cardDefaultStyle =
      node.type === "card"
        ? cn(
            !effectiveStyle.backgroundColor &&
              (cardVariant === "dark"
                ? "bg-[#000000] text-white border border-white/15"
                : cardVariant === "lime"
                  ? "bg-[#D5F36A] text-[#000000] border border-[#000000]/20"
                  : cardVariant === "glass"
                    ? "bg-white/15 backdrop-blur-md border border-white/25 text-white"
                    : cardVariant === "elevated"
                      ? "bg-[#FFFFFF] text-[#252525] border border-[#252525]/10 shadow-xl"
                      : cardVariant === "minimal"
                        ? "bg-transparent border border-transparent shadow-none"
                        : nodeDarkContext
                          ? "bg-white/[0.04] border border-white/15"
                          : "bg-[#FFFFFF] border border-[#252525]/15"),
            !effectiveStyle.shapePreset && !effectiveStyle.borderRadius && "rounded-2xl",
            cardAlignCls
          )
        : "";

    const cardTopImg =
      node.type === "card" ? String(node.content?.topImageUrl || "").trim() : "";
    const cardBadge =
      node.type === "card" ? String(node.content?.badge || "").trim() : "";
    const cardCustomIcon =
      node.type === "card" ? String(node.content?.iconCustomUrl || "").trim() : "";
    const cardLucideKey =
      node.type === "card" ? String(node.content?.icon || "").trim() : "";
    const CardLucideIcon =
      cardLucideKey && ICONS[cardLucideKey as keyof typeof ICONS]
        ? ICONS[cardLucideKey as keyof typeof ICONS]
        : null;
    const childDarkContext =
      node.type === "card"
        ? cardVariant === "dark" || cardVariant === "glass"
          ? true
          : cardVariant === "lime" || cardVariant === "elevated"
            ? false
            : nodeDarkContext
        : nodeDarkContext;

    const bodyContent = (
      <>
        {cardTopImg ? (
          <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-black/10 shrink-0 mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardTopImg} alt={node.name} className="w-full h-full object-cover" />
          </div>
        ) : null}
        {(cardCustomIcon || CardLucideIcon || cardBadge) ? (
          <div className={cn("flex items-center gap-2 flex-wrap", cardAlign === "center" ? "justify-center" : cardAlign === "right" ? "justify-end" : "justify-start")}>
            {cardCustomIcon ? (
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#D5F36A]/20 p-1.5 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cardCustomIcon} alt="" className="w-full h-full object-contain" />
              </div>
            ) : CardLucideIcon ? (
              <div
                style={{
                  backgroundColor: String(node.content?.iconBgColor || "#D5F36A"),
                  color: String(node.content?.iconColor || "#000000"),
                }}
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              >
                <CardLucideIcon className="w-5 h-5" />
              </div>
            ) : null}
            {cardBadge ? (
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#000000] text-[#D5F36A] text-[10px] font-bold uppercase tracking-wider">
                {cardBadge}
              </span>
            ) : null}
          </div>
        ) : null}
        {node.children.length === 0 && isEditor ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              interactive?.onRequestAddInContainer(node.id);
            }}
            className="w-full py-5 rounded-xl border border-dashed border-current/25 flex items-center justify-center gap-1.5 text-[11px] opacity-65 hover:opacity-100 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Drop or add element</span>
          </button>
        ) : (
          <ContainerEffectWrapper
            childrenNodes={node.children.map((child) => (
              <StudioNodeView
                key={child.id}
                node={child}
                parentDarkContext={childDarkContext}
                interactive={interactive}
                liveContext={liveContext}
              />
            ))}
            advanced={node.advanced}
            isEditor={isEditor}
          />
        )}
      </>
    );

    const cardLinkUrl =
      node.type === "card" ? String(node.content?.linkUrl || "").trim() : "";

    return (
      <MotionEntranceWrapper
        entrance={effectiveStyle.entranceAnimation}
        durationMs={effectiveStyle.animationDurationMs}
        delayMs={effectiveStyle.animationDelayMs}
        outerStyle={outerFlexCss}
        isEditor={isEditor}
      >
        <div
          id={node.advanced?.cssId || undefined}
          data-studio-node={node.id}
          {...safeAttrs}
          style={css}
          {...editorInteractiveProps}
          onDragOver={(e) => {
            if (!isEditor) return;
            e.preventDefault();
            e.stopPropagation();
            setDropActive(true);
          }}
          onDragLeave={() => setDropActive(false)}
          onDrop={(e) => {
            if (!interactive) return;
            e.preventDefault();
            e.stopPropagation();
            setDropActive(false);
            const payload = parseDragPayload(e);
            if (payload) {
              interactive.onDropPayload(node.id, null, payload);
            }
          }}
          className={cn(
            "relative min-w-0 [overflow-wrap:anywhere] transition-all",
            containerClasses,
            cardDefaultStyle,
            hoverClass,
            liveVisClass,
            customClasses,
            isEditor &&
              (isSelected
                ? "outline-2 outline-[#D5F36A] outline-offset-2"
                : "hover:outline hover:outline-1 hover:outline-[#D5F36A]/55"),
            isEditor && dropActive && "outline-2 outline-dashed outline-[#3B82F6]",
            isEditor && hiddenAtCurrentVp && "opacity-40"
          )}
        >
          {selectionToolbar}
          {isEditor && dropActive ? (
            <div className="pointer-events-none absolute top-1.5 right-1.5 z-30 px-2 py-0.5 rounded bg-[#3B82F6] text-white text-[9px] font-bold shadow">
              Drop in {node.name}
            </div>
          ) : null}
          {!isEditor && cardLinkUrl ? (
            <Link href={cardLinkUrl} className="contents">
              {bodyContent}
            </Link>
          ) : (
            bodyContent
          )}
        </div>
      </MotionEntranceWrapper>
    );
  }

  // Render Leaf Widget Wrapped cleanly for selection, visibility, and drop positioning
  const leafOuterCls = cn(
    "relative",
    hoverClass,
    liveVisClass,
    customClasses,
    isEditor &&
      (isSelected
        ? "outline-2 outline-[#D5F36A] outline-offset-4 rounded-lg"
        : "hover:outline hover:outline-1 hover:outline-[#D5F36A]/65 rounded-lg cursor-pointer"),
    isEditor && hiddenAtCurrentVp && "opacity-40"
  );

  const leafOuterFlexCss = pickFlexItemCss(
    buildNodeCssProperties(effectiveStyle)
  );

  return (
    <MotionEntranceWrapper
      entrance={effectiveStyle.entranceAnimation}
      durationMs={effectiveStyle.animationDurationMs}
      delayMs={effectiveStyle.animationDelayMs}
      outerStyle={leafOuterFlexCss}
      isEditor={isEditor}
    >
      <div
        id={node.advanced?.cssId || undefined}
        data-studio-node={node.id}
        data-studio-node-type={node.type}
        {...safeAttrs}
        {...editorInteractiveProps}
        onDragOver={(e) => {
          if (!isEditor) return;
          e.preventDefault();
          e.stopPropagation();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          if (!interactive) return;
          e.preventDefault();
          e.stopPropagation();
          setDropActive(false);
          const payload = parseDragPayload(e);
          const parentId = interactive.parentMap.get(node.id) ?? null;
          if (payload) {
            interactive.onDropPayload(parentId, null, payload);
          }
        }}
        className={cn(leafOuterCls, isEditor && dropActive && "ring-2 ring-[#3B82F6]")}
      >
        {selectionToolbar}
        <StudioLeafWidget
          node={node}
          effectiveStyle={effectiveStyle}
          isDarkContext={parentDarkContext}
          interactive={interactive}
          liveContext={liveContext}
        />
      </div>
    </MotionEntranceWrapper>
  );
}

export function StudioPageRenderer({
  document,
  interactive,
  liveContext,
}: {
  document: StudioDocument;
  interactive?: StudioEditorInteractiveProps;
  liveContext?: ElementorLiveContext;
}) {
  const isEditor = Boolean(interactive);
  const rootNodes = useMemo(() => document?.root || [], [document?.root]);

  const scopedCss = useMemo(
    () => collectScopedCss(rootNodes, document?.pageSettings?.pageCss, !isEditor),
    [rootNodes, document?.pageSettings?.pageCss, isEditor]
  );

  const enrichedInteractive = useMemo(() => {
    if (!interactive) return undefined;
    return {
      ...interactive,
      parentMap: buildParentLookup(rootNodes),
    };
  }, [interactive, rootNodes]);

  if (rootNodes.length === 0) {
    return (
      <div className="min-h-[360px] flex flex-col items-center justify-center p-12 text-center bg-[#F7F5EF] text-[#252525]">
        <p className="font-display text-lg font-bold text-[#000000]">
          This canvas is empty.
        </p>
        <p className="mt-1 text-sm text-[#252525]/70 max-w-md">
          {isEditor
            ? "Add a section from the top bar or drop widgets from the left Studio panel."
            : "This page is published without any sections yet."}
        </p>
      </div>
    );
  }

  return (
    <div
      className="w-full"
      style={
        document?.pageSettings?.bodyBackground
          ? { backgroundColor: document.pageSettings.bodyBackground }
          : undefined
      }
    >
      {scopedCss ? <style>{scopedCss}</style> : null}
      {document?.pageSettings?.pageJs ? (
        <IsolatedJsExecutor code={document.pageSettings.pageJs} isEditor={isEditor} />
      ) : null}
      {rootNodes.map((sec) => (
        <StudioNodeView
          key={sec.id}
          node={sec}
          parentDarkContext={false}
          interactive={enrichedInteractive}
          liveContext={liveContext}
        />
      ))}
    </div>
  );
}
