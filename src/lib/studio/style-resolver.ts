import type React from "react";
import type {
  StudioBreakpoint,
  StudioNode,
  StudioStyleProps,
} from "@/lib/studio/types";

const FONT_SIZE_TOKENS: Record<string, string> = {
  xs: "0.75rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "1.125rem",
  xl: "1.25rem",
  "2xl": "1.5rem",
  "3xl": "1.875rem",
  "4xl": "2.25rem",
  "5xl": "3rem",
};

const FONT_WEIGHT_TOKENS: Record<string, number> = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
};

const SHADOW_TOKENS: Record<string, string> = {
  none: "none",
  sm: "0 2px 8px rgba(0, 0, 0, 0.08)",
  md: "0 8px 24px rgba(0, 0, 0, 0.14)",
  lg: "0 20px 50px rgba(0, 0, 0, 0.24)",
  glow: "0 0 0 1px rgba(213, 243, 106, 0.45), 0 16px 40px rgba(213, 243, 106, 0.22)",
};

export interface StudioLayoutWarning {
  id: string;
  severity: "info" | "warning";
  message: string;
}

/** Parses a CSS length like "24px", "1.5rem", "50%" into numeric value and unit. */
export function parseCssLength(
  raw: string | number | undefined,
  fallbackUnit = "px"
): { num: string; unit: string } {
  if (raw === undefined || raw === null || raw === "") {
    return { num: "", unit: fallbackUnit };
  }
  if (typeof raw === "number") {
    return { num: String(raw), unit: "px" };
  }
  const str = String(raw).trim();
  const match = str.match(/^(-?\d*\.?\d+)\s*(px|rem|em|%|vw|vh|ch|svh|dvh)?$/i);
  if (!match) {
    return { num: str, unit: fallbackUnit };
  }
  return {
    num: match[1],
    unit: (match[2] || fallbackUnit).toLowerCase(),
  };
}

export function formatCssLength(num: string, unit: string): string | undefined {
  const clean = num.trim();
  if (!clean) return undefined;
  if (/^-?\d*\.?\d+$/.test(clean)) {
    return `${clean}${unit}`;
  }
  return clean;
}

function mergeResponsiveLayer(
  base: StudioStyleProps,
  layer?: Partial<StudioStyleProps>
): StudioStyleProps {
  if (!layer || Object.keys(layer).length === 0) return base;
  const next: StudioStyleProps = { ...base, ...layer };
  if (layer.gapCss && !layer.rowGapCss && !layer.columnGapCss) {
    next.rowGapCss = undefined;
    next.columnGapCss = undefined;
    next.gap = undefined;
  } else if ((layer.rowGapCss || layer.columnGapCss) && !layer.gapCss) {
    next.gapCss = undefined;
    next.gap = undefined;
  }
  return next;
}

/** Merges desktop styles with responsive tablet/mobile/custom overrides without mutation. */
export function resolveEffectiveStyle(
  node: StudioNode,
  viewport: StudioBreakpoint,
  activeCustomMaxWidthPx?: number | null
): StudioStyleProps {
  const base = node.styles || {};
  let merged: StudioStyleProps = { ...base };

  if (viewport === "tablet") {
    merged = mergeResponsiveLayer(merged, node.responsive?.tablet);
  } else if (viewport === "mobile") {
    merged = mergeResponsiveLayer(merged, node.responsive?.tablet);
    merged = mergeResponsiveLayer(merged, node.responsive?.mobile);
  }

  if (
    typeof activeCustomMaxWidthPx === "number" &&
    activeCustomMaxWidthPx > 0 &&
    node.responsive?.custom?.length
  ) {
    const matching = [...node.responsive.custom]
      .filter((bp) => bp.maxWidthPx >= activeCustomMaxWidthPx)
      .sort((a, b) => b.maxWidthPx - a.maxWidthPx);
    for (const bp of matching) {
      merged = mergeResponsiveLayer(merged, bp.styles);
    }
  }

  return merged;
}

/** Returns true when a specific style key has a responsive override at the given breakpoint. */
export function hasResponsiveOverride(
  node: StudioNode,
  viewport: StudioBreakpoint,
  key: keyof StudioStyleProps,
  activeCustomMaxWidthPx?: number | null
): boolean {
  if (activeCustomMaxWidthPx && node.responsive?.custom?.length) {
    const bp = node.responsive.custom.find(
      (item) => item.maxWidthPx === activeCustomMaxWidthPx
    );
    return bp?.styles?.[key] !== undefined;
  }
  if (viewport === "desktop") return false;
  return node.responsive?.[viewport]?.[key] !== undefined;
}

/** Determines whether an element should be hidden in the specified viewport. */
export function isHiddenAtViewport(
  node: StudioNode,
  viewport: StudioBreakpoint
): boolean {
  if (node.hidden) return true;
  if (viewport === "desktop" && node.advanced?.hideOnDesktop) return true;
  if (viewport === "tablet" && node.advanced?.hideOnTablet) return true;
  if (viewport === "mobile" && node.advanced?.hideOnMobile) return true;
  return false;
}

/** Builds Tailwind responsive visibility classes for published/live DOM rendering. */
export function buildLiveVisibilityClasses(node: StudioNode): string {
  if (node.hidden) return "hidden";
  const d = Boolean(node.advanced?.hideOnDesktop);
  const t = Boolean(node.advanced?.hideOnTablet);
  const m = Boolean(node.advanced?.hideOnMobile);
  if (!d && !t && !m) return "";
  return [
    m ? "hidden" : "block",
    t ? "md:hidden" : "md:block",
    d ? "lg:hidden" : "lg:block",
  ].join(" ");
}

function applyGapCss(css: React.CSSProperties, style: StudioStyleProps) {
  const rowGap = style.rowGapCss?.trim();
  const colGap = style.columnGapCss?.trim();
  const unifiedGap = style.gapCss?.trim();

  if (rowGap || colGap) {
    if (rowGap) css.rowGap = rowGap;
    if (colGap) css.columnGap = colGap;
    return;
  }
  if (unifiedGap) {
    css.gap = unifiedGap;
    return;
  }
  if (typeof style.gap === "number") {
    css.gap = `${style.gap}px`;
  }
}

/** Extracts flex-container CSS for the inner wrapper of a top-level Section node. */
export function buildSectionInnerCssProperties(
  style: StudioStyleProps
): React.CSSProperties {
  const css: React.CSSProperties = {};
  if (style.display === "flex") {
    css.display = "flex";
    css.flexDirection = style.flexDirection || "column";
    if (style.justifyContent) css.justifyContent = style.justifyContent;
    if (style.alignItems) css.alignItems = style.alignItems;
    if (style.alignContent && style.alignContent !== "normal") {
      css.alignContent = style.alignContent;
    }
    if (style.flexWrap) css.flexWrap = style.flexWrap;
    applyGapCss(css, style);
  } else if (style.display === "grid" && style.gridColumns) {
    css.display = "grid";
    css.gridTemplateColumns = `repeat(${Math.max(1, style.gridColumns)}, minmax(0, 1fr))`;
    applyGapCss(css, style);
  }

  if (style.contentWidthMode === "full") {
    css.maxWidth = "100%";
  } else if (style.contentWidthMode === "custom" && style.boxedMaxWidth?.trim()) {
    css.maxWidth = style.boxedMaxWidth.trim();
  } else if (style.contentWidthMode === "boxed") {
    css.maxWidth = style.boxedMaxWidth?.trim() || "1280px";
  }

  return css;
}

/** Translates node visual styles for the requested viewport into clean CSSProperties. */
export function buildNodeCssProperties(
  style: StudioStyleProps,
  options?: { isSectionRoot?: boolean }
): React.CSSProperties {
  const css: React.CSSProperties = {};

  if (style.fontFamily === "display") {
    css.fontFamily = "var(--font-display), 'Archivo', sans-serif";
  } else if (style.fontFamily === "accent") {
    css.fontFamily = "var(--font-accent), 'Caveat', cursive";
  } else if (style.fontFamily === "mono") {
    css.fontFamily = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
  } else if (style.fontFamily === "sans") {
    css.fontFamily = "var(--font-sans), 'Instrument Sans', sans-serif";
  }

  if (style.fontSize) {
    css.fontSize = FONT_SIZE_TOKENS[style.fontSize] || style.fontSize;
  }
  if (style.fontWeight) {
    css.fontWeight = FONT_WEIGHT_TOKENS[style.fontWeight] || style.fontWeight;
  }
  if (style.lineHeight) css.lineHeight = style.lineHeight;
  if (style.letterSpacing) css.letterSpacing = style.letterSpacing;
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.textTransform) css.textTransform = style.textTransform;
  if (style.direction) css.direction = style.direction;

  if (style.gradientText?.trim()) {
    css.backgroundImage = style.gradientText.trim();
    css.WebkitBackgroundClip = "text";
    css.backgroundClip = "text";
    css.color = "transparent";
  } else if (style.textColor?.trim()) {
    css.color = style.textColor.trim();
  }

  // Backgrounds & Overlays
  const mode = style.backgroundMode || (style.backgroundColor ? "solid" : "none");
  if (mode === "solid" && style.backgroundColor) {
    css.backgroundColor = style.backgroundColor;
  } else if (
    (mode === "linear-gradient" ||
      mode === "radial-gradient" ||
      mode === "conic-gradient") &&
    style.gradientCss?.trim()
  ) {
    css.backgroundImage = style.gradientCss.trim();
  } else if (mode === "image" && style.backgroundImageUrl?.trim()) {
    const safeUrl = sanitizeCssUrl(style.backgroundImageUrl.trim());
    if (safeUrl) {
      const overlayHex = style.overlayColor?.trim();
      const overlayAlpha =
        typeof style.overlayOpacity === "number" ? style.overlayOpacity : 0.45;
      if (overlayHex && overlayAlpha > 0) {
        const rgba = hexOrColorToRgba(overlayHex, overlayAlpha);
        css.backgroundImage = `linear-gradient(${rgba}, ${rgba}), url("${safeUrl}")`;
      } else {
        css.backgroundImage = `url("${safeUrl}")`;
      }
      css.backgroundSize = style.backgroundSize || "cover";
      css.backgroundPosition = style.backgroundPosition || "center";
      css.backgroundRepeat = style.backgroundRepeat || "no-repeat";
      if (style.backgroundAttachment === "fixed") {
        css.backgroundAttachment = "fixed";
      }
    }
  }
  if (style.blendMode && style.blendMode !== "normal") {
    css.mixBlendMode = style.blendMode;
  }

  // Container Layout (non-section containers apply flex directly; sections apply on inner wrapper)
  if (!options?.isSectionRoot) {
    if (style.display) {
      css.display = style.display;
      if (style.display === "grid" && style.gridColumns) {
        css.gridTemplateColumns = `repeat(${Math.max(1, style.gridColumns)}, minmax(0, 1fr))`;
      }
    }
    if (style.flexDirection) {
      css.flexDirection = style.flexDirection;
    } else if (style.display === "flex") {
      css.flexDirection = "column";
    }
    if (style.justifyContent) css.justifyContent = style.justifyContent;
    if (style.alignItems) css.alignItems = style.alignItems;
    if (style.alignContent) css.alignContent = style.alignContent;
    if (style.flexWrap) css.flexWrap = style.flexWrap;
    applyGapCss(css, style);
  }

  // Dimensions
  if (style.width?.trim()) css.width = style.width.trim();
  if (style.height?.trim()) css.height = style.height.trim();
  if (style.minWidth?.trim()) css.minWidth = style.minWidth.trim();
  if (style.maxWidth?.trim()) css.maxWidth = style.maxWidth.trim();
  if (style.minHeight?.trim()) css.minHeight = style.minHeight.trim();
  if (style.maxHeight?.trim()) css.maxHeight = style.maxHeight.trim();
  if (style.overflow) css.overflow = style.overflow;
  if (style.position) css.position = style.position;
  if (typeof style.zIndex === "number") css.zIndex = style.zIndex;

  // Flex Child Item Props
  if (typeof style.flexGrow === "number") css.flexGrow = style.flexGrow;
  if (typeof style.flexShrink === "number") css.flexShrink = style.flexShrink;
  if (style.flexBasis?.trim()) css.flexBasis = style.flexBasis.trim();
  if (style.alignSelf) css.alignSelf = style.alignSelf;
  if (typeof style.order === "number") css.order = style.order;

  // Vertical content alignment helper for leaf/box blocks when flex-centered inside frame
  if (!options?.isSectionRoot && !style.display && style.verticalAlign) {
    css.display = "flex";
    css.flexDirection = "column";
    css.justifyContent = style.verticalAlign;
  }

  // Spacing
  if (typeof style.paddingTop === "number") css.paddingTop = `${style.paddingTop}px`;
  if (typeof style.paddingRight === "number") css.paddingRight = `${style.paddingRight}px`;
  if (typeof style.paddingBottom === "number") css.paddingBottom = `${style.paddingBottom}px`;
  if (typeof style.paddingLeft === "number") css.paddingLeft = `${style.paddingLeft}px`;
  if (typeof style.marginTop === "number") css.marginTop = `${style.marginTop}px`;
  if (typeof style.marginRight === "number") css.marginRight = `${style.marginRight}px`;
  if (typeof style.marginBottom === "number") css.marginBottom = `${style.marginBottom}px`;
  if (typeof style.marginLeft === "number") css.marginLeft = `${style.marginLeft}px`;

  // Borders & Shadow & Opacity
  if (style.borderWidth && style.borderWidth > 0 && style.borderStyle !== "none") {
    css.borderWidth = `${style.borderWidth}px`;
    css.borderStyle = style.borderStyle || "solid";
    css.borderColor = style.borderColor || "rgba(37,37,37,0.16)";
  }
  if (style.borderRadius) css.borderRadius = style.borderRadius;
  if (style.shapePreset === "sharp") {
    css.borderRadius = "0px";
  } else if (style.shapePreset === "rounded") {
    css.borderRadius = "20px";
  } else if (style.shapePreset === "squircle") {
    css.borderRadius = "32px";
  } else if (style.shapePreset === "pill") {
    css.borderRadius = "9999px";
  } else if (style.shapePreset === "arch") {
    css.borderRadius = "9999px 9999px 18px 18px";
  } else if (style.shapePreset === "cut-corner") {
    css.clipPath = "polygon(24px 0, 100% 0, 100% calc(100% - 24px), calc(100% - 24px) 100%, 0 100%, 0 24px)";
  } else if (style.shapePreset === "hexagon") {
    css.clipPath = "polygon(12% 0%, 88% 0%, 100% 50%, 88% 100%, 12% 100%, 0% 50%)";
  } else if (style.shapePreset === "blob") {
    css.borderRadius = "58% 42% 48% 52% / 44% 55% 45% 56%";
  } else if (style.shapePreset === "custom" && style.customClipPath?.trim()) {
    css.clipPath = style.customClipPath.trim();
  }
  if (style.boxShadow && SHADOW_TOKENS[style.boxShadow]) {
    css.boxShadow = SHADOW_TOKENS[style.boxShadow];
  }
  if (typeof style.opacity === "number") css.opacity = style.opacity;

  // Transforms & 3D
  const transforms: string[] = [];
  if (typeof style.perspective === "number" && style.perspective > 0) {
    transforms.push(`perspective(${style.perspective}px)`);
  }
  if (typeof style.rotate === "number" && style.rotate !== 0) {
    transforms.push(`rotate(${style.rotate}deg)`);
  }
  if (typeof style.rotateX === "number" && style.rotateX !== 0) {
    transforms.push(`rotateX(${style.rotateX}deg)`);
  }
  if (typeof style.rotateY === "number" && style.rotateY !== 0) {
    transforms.push(`rotateY(${style.rotateY}deg)`);
  }
  if (typeof style.rotateZ === "number" && style.rotateZ !== 0) {
    transforms.push(`rotateZ(${style.rotateZ}deg)`);
  }
  if (typeof style.translateZ === "number" && style.translateZ !== 0) {
    transforms.push(`translateZ(${style.translateZ}px)`);
  }
  if (typeof style.scale === "number" && style.scale !== 1) {
    transforms.push(`scale(${style.scale})`);
  }
  if (transforms.length > 0) {
    css.transform = transforms.join(" ");
  }
  if (style.transformStyle) {
    css.transformStyle = style.transformStyle;
  }

  return css;
}

/** Splits flex-item outer placement styles so animated motion wrappers remain authentic flex items. */
export function pickFlexItemCss(css: React.CSSProperties): React.CSSProperties {
  const out: React.CSSProperties = {};
  if (css.flexGrow !== undefined) out.flexGrow = css.flexGrow;
  if (css.flexShrink !== undefined) out.flexShrink = css.flexShrink;
  if (css.flexBasis !== undefined) out.flexBasis = css.flexBasis;
  if (css.alignSelf !== undefined) out.alignSelf = css.alignSelf;
  if (css.order !== undefined) out.order = css.order;
  return out;
}

function camelToKebab(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function cssPropsToImportantBlock(
  selector: string,
  props: React.CSSProperties
): string {
  const entries = Object.entries(props).filter(
    ([, val]) => val !== undefined && val !== "" && val !== null
  );
  if (entries.length === 0) return "";
  const decls = entries
    .map(([k, v]) => `${camelToKebab(k)}: ${v} !important;`)
    .join(" ");
  return `${selector} { ${decls} }`;
}

/**
 * Generates live CSS @media rules for Tablet (<=1024px), Mobile (<=767px), and Custom Breakpoints
 * so published pages mirror Studio Builder's responsive Flexbox preview faithfully.
 */
export function buildNodeResponsiveCssRules(node: StudioNode): string[] {
  const rules: string[] = [];
  const safeId = node.id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) return rules;

  const nodeSelector = `[data-studio-node="${node.id}"]`;
  const innerSelector = `[data-studio-node-inner="${node.id}"]`;
  const isSection = node.type === "section";

  const emitBreakpoint = (
    maxWidthPx: number,
    overrideStyles: Partial<StudioStyleProps> | undefined,
    mergedForSection: StudioStyleProps
  ) => {
    if (!overrideStyles || Object.keys(overrideStyles).length === 0) return;
    const nodeCss = buildNodeCssProperties(overrideStyles, {
      isSectionRoot: isSection,
    });
    const innerCss = isSection
      ? buildSectionInnerCssProperties(
          overrideStyles.display ||
            overrideStyles.flexDirection ||
            overrideStyles.justifyContent ||
            overrideStyles.alignItems ||
            overrideStyles.alignContent ||
            overrideStyles.flexWrap ||
            overrideStyles.gap !== undefined ||
            overrideStyles.gapCss ||
            overrideStyles.rowGapCss ||
            overrideStyles.columnGapCss ||
            overrideStyles.contentWidthMode
            ? {
                ...mergedForSection,
                ...overrideStyles,
                display:
                  overrideStyles.display || mergedForSection.display || "flex",
              }
            : overrideStyles
        )
      : null;

    const blocks: string[] = [];
    const nodeBlock = cssPropsToImportantBlock(nodeSelector, nodeCss);
    if (nodeBlock) blocks.push(nodeBlock);
    if (innerCss) {
      const innerBlock = cssPropsToImportantBlock(innerSelector, innerCss);
      if (innerBlock) blocks.push(innerBlock);
    }

    if (blocks.length > 0) {
      rules.push(`@media (max-width: ${maxWidthPx}px) { ${blocks.join(" ")} }`);
    }
  };

  const base = node.styles || {};
  emitBreakpoint(1024, node.responsive?.tablet, base);
  emitBreakpoint(767, node.responsive?.mobile, {
    ...base,
    ...(node.responsive?.tablet || {}),
  });

  if (node.responsive?.custom?.length) {
    const sorted = [...node.responsive.custom].sort(
      (a, b) => b.maxWidthPx - a.maxWidthPx
    );
    for (const bp of sorted) {
      if (bp.maxWidthPx > 0) {
        emitBreakpoint(bp.maxWidthPx, bp.styles, {
          ...base,
          ...(node.responsive?.tablet || {}),
          ...(node.responsive?.mobile || {}),
        });
      }
    }
  }

  return rules;
}

/** Validates container dimensions, wrapping, overflow clipping, and visual reorder accessibility. */
export function detectLayoutWarnings(
  node: StudioNode,
  effectiveStyle: StudioStyleProps
): StudioLayoutWarning[] {
  const warnings: StudioLayoutWarning[] = [];

  if (
    effectiveStyle.overflow === "hidden" &&
    (effectiveStyle.height?.trim() || effectiveStyle.maxHeight?.trim()) &&
    (node.children?.length || 0) > 0
  ) {
    warnings.push({
      id: "overflow-clip",
      severity: "warning",
      message:
        "Fixed height/max-height with overflow: hidden can clip content across devices. Consider min-height or overflow: auto.",
    });
  }

  if (
    effectiveStyle.flexDirection === "row-reverse" ||
    effectiveStyle.flexDirection === "column-reverse" ||
    (typeof effectiveStyle.order === "number" && effectiveStyle.order !== 0)
  ) {
    warnings.push({
      id: "visual-order",
      severity: "info",
      message:
        "Visual reordering (reverse / order) does not alter keyboard Tab or screen-reader DOM sequence. Verify focus order.",
    });
  }

  if (
    effectiveStyle.display === "flex" &&
    (effectiveStyle.flexDirection === "row" ||
      effectiveStyle.flexDirection === "row-reverse") &&
    effectiveStyle.flexWrap === "nowrap" &&
    (node.children?.length || 0) >= 3
  ) {
    warnings.push({
      id: "nowrap-mobile",
      severity: "info",
      message:
        "Row items set to No Wrap may compress or overflow on smaller screens unless switched to Wrap or Column on Mobile.",
    });
  }

  return warnings;
}

/** Sanitizes user CSS strings against legacy script/expression vectors and scopes to `[data-studio-node]`. */
export function scopeCustomCss(nodeId: string, rawCss?: string): string {
  if (!rawCss || !rawCss.trim()) return "";
  const cleaned = rawCss
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/@import\b[^;]*;?/gi, "")
    .trim();
  if (!cleaned) return "";

  const selectorPrefix = `[data-studio-node="${nodeId}"]`;
  if (cleaned.includes("selector")) {
    return cleaned.replace(/\bselector\b/g, selectorPrefix);
  }
  if (!cleaned.includes("{")) {
    return `${selectorPrefix} { ${cleaned} }`;
  }
  return `${selectorPrefix} ${cleaned}`;
}

function sanitizeCssUrl(url: string): string {
  const lower = url.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:text/html")) {
    return "";
  }
  return url.replace(/"/g, "%22");
}

function hexOrColorToRgba(color: string, alpha: number): string {
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  const hex = color.replace("#", "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
  }
  return color;
}
