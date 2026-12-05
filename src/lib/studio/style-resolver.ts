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

/** Merges desktop styles with responsive tablet/mobile overrides without mutation. */
export function resolveEffectiveStyle(
  node: StudioNode,
  viewport: StudioBreakpoint
): StudioStyleProps {
  const base = node.styles || {};
  if (viewport === "desktop") return base;
  if (viewport === "tablet") {
    return { ...base, ...(node.responsive?.tablet || {}) };
  }
  return {
    ...base,
    ...(node.responsive?.tablet || {}),
    ...(node.responsive?.mobile || {}),
  };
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
    }
  }
  if (style.blendMode && style.blendMode !== "normal") {
    css.mixBlendMode = style.blendMode;
  }

  // Layout
  if (style.display && !options?.isSectionRoot) {
    css.display = style.display;
    if (style.display === "flex") {
      css.flexDirection = style.flexDirection || "column";
      if (style.justifyContent) css.justifyContent = style.justifyContent;
      if (style.alignItems) css.alignItems = style.alignItems;
      if (style.flexWrap) css.flexWrap = style.flexWrap;
    }
    if (style.display === "grid" && style.gridColumns) {
      css.gridTemplateColumns = `repeat(${Math.max(1, style.gridColumns)}, minmax(0, 1fr))`;
    }
  }
  if (typeof style.gap === "number") css.gap = `${style.gap}px`;
  if (style.width?.trim()) css.width = style.width.trim();
  if (style.maxWidth?.trim()) css.maxWidth = style.maxWidth.trim();
  if (style.minHeight?.trim()) css.minHeight = style.minHeight.trim();
  if (style.overflow) css.overflow = style.overflow;
  if (style.position) css.position = style.position;
  if (typeof style.zIndex === "number") css.zIndex = style.zIndex;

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
  if (style.boxShadow && SHADOW_TOKENS[style.boxShadow]) {
    css.boxShadow = SHADOW_TOKENS[style.boxShadow];
  }
  if (typeof style.opacity === "number") css.opacity = style.opacity;

  // Transforms
  const transforms: string[] = [];
  if (typeof style.rotate === "number" && style.rotate !== 0) {
    transforms.push(`rotate(${style.rotate}deg)`);
  }
  if (typeof style.scale === "number" && style.scale !== 1) {
    transforms.push(`scale(${style.scale})`);
  }
  if (transforms.length > 0) {
    css.transform = transforms.join(" ");
  }

  return css;
}

/** Sanitizes user CSS strings against legacy script/expression vectors and scopes to `[data-node-id]`. */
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
