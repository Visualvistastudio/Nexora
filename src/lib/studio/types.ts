export type StudioBreakpoint = "desktop" | "tablet" | "mobile";

export type StudioInspectorTab = "content" | "layout" | "style" | "advanced";

export type StudioFlexDirection =
  | "row"
  | "row-reverse"
  | "column"
  | "column-reverse";

export type StudioJustifyContent =
  | "flex-start"
  | "center"
  | "flex-end"
  | "space-between"
  | "space-around"
  | "space-evenly";

export type StudioAlignItems =
  | "stretch"
  | "flex-start"
  | "center"
  | "flex-end"
  | "baseline";

export type StudioAlignContent =
  | "normal"
  | "flex-start"
  | "center"
  | "flex-end"
  | "stretch"
  | "space-between"
  | "space-around"
  | "space-evenly";

export type StudioFlexWrap = "nowrap" | "wrap" | "wrap-reverse";

export type StudioAlignSelf =
  | "auto"
  | "flex-start"
  | "center"
  | "flex-end"
  | "stretch"
  | "baseline";

export interface StudioCustomBreakpoint {
  id: string;
  label: string;
  maxWidthPx: number;
  styles: Partial<StudioStyleProps>;
}

export type StudioNodeType =
  | "section"
  | "container"
  | "grid"
  | "column"
  | "card"
  | "heading"
  | "text"
  | "button"
  | "image"
  | "video"
  | "icon-box"
  | "spacer"
  | "divider"
  | "cta-banner"
  | "card-grid"
  | "metric-row"
  | "testimonial"
  | "faq-list"
  | "enquiry-form"
  | "services-grid"
  | "projects-grid"
  | "dynamic-collection"
  | "component-instance"
  | "html"
  | "css"
  | "js"
  | "accordion"
  | "tabs"
  | "progress-bar"
  | "counter"
  | "rating"
  | "pricing-table"
  | "countdown"
  | "breadcrumbs"
  | "search-bar"
  | "marquee"
  | "popup-trigger"
  | "3d-scroll-experience"
  | "3d-card"
  | "3d-carousel"
  | "3d-object-viewer"
  | "3d-text"
  | "3d-gallery"
  | "3d-scene"
  | `plugin:${string}`;

export interface DynamicFieldBinding {
  source: "record" | "site";
  field: string;
  fallback?: string;
}

export type StudioBackgroundMode =
  | "none"
  | "solid"
  | "linear-gradient"
  | "radial-gradient"
  | "conic-gradient"
  | "image";

export type StudioShapePreset =
  | "default"
  | "sharp"
  | "rounded"
  | "squircle"
  | "pill"
  | "cut-corner"
  | "arch"
  | "blob"
  | "hexagon"
  | "custom";

export type StudioTextAnimationType =
  | "none"
  | "fade-up-words"
  | "typewriter"
  | "word-rotate"
  | "gradient-sweep"
  | "letter-wave"
  | "highlight-draw"
  | "blur-reveal";

export interface StudioTextSegment {
  text: string;
  fontFamily?: "inherit" | "display" | "sans" | "accent" | "mono";
  color?: string;
  highlightBg?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  animate?: boolean;
}

export type StudioContainerEffectType =
  | "none"
  | "ticker"
  | "carousel"
  | "peek-slider";

export interface StudioStyleProps {
  // Typography
  fontFamily?: "display" | "sans" | "accent" | "mono";
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: "left" | "center" | "right" | "justify";
  contentAlign?: "left" | "center" | "right";
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  direction?: "ltr" | "rtl";
  verticalAlign?: "flex-start" | "center" | "flex-end";
  textColor?: string;
  gradientText?: string;
  componentPreset?: string;

  // Background & Overlay & Blend
  backgroundMode?: StudioBackgroundMode;
  backgroundColor?: string;
  gradientCss?: string;
  backgroundImageUrl?: string;
  backgroundSize?: "cover" | "contain" | "auto";
  backgroundPosition?: string;
  backgroundRepeat?: "no-repeat" | "repeat" | "repeat-x" | "repeat-y";
  overlayColor?: string;
  overlayOpacity?: number;
  blendMode?:
    | "normal"
    | "multiply"
    | "screen"
    | "overlay"
    | "darken"
    | "lighten"
    | "color-dodge"
    | "soft-light"
    | "difference";

  // Layout & Dimensions
  display?: "block" | "flex" | "grid";
  flexDirection?: StudioFlexDirection;
  justifyContent?: StudioJustifyContent;
  alignItems?: StudioAlignItems;
  alignContent?: StudioAlignContent;
  flexWrap?: StudioFlexWrap;
  gridColumns?: number;
  gap?: number;
  gapCss?: string;
  rowGapCss?: string;
  columnGapCss?: string;
  contentWidthMode?: "boxed" | "full" | "custom";
  boxedMaxWidth?: string;
  width?: string;
  height?: string;
  minWidth?: string;
  maxWidth?: string;
  minHeight?: string;
  maxHeight?: string;
  overflow?: "visible" | "hidden" | "auto";
  position?: "relative" | "absolute" | "sticky";
  zIndex?: number;

  // Flex Child Item Controls
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: string;
  alignSelf?: StudioAlignSelf;
  order?: number;

  // Internal Widget Layout Controls
  objectFit?: "cover" | "contain" | "fill" | "scale-down" | "none";
  objectPosition?: string;
  widgetLayoutDirection?: StudioFlexDirection;
  widgetInternalAlign?: "flex-start" | "center" | "flex-end" | "stretch";
  widgetGap?: string;

  // Spacing (px)
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;

  // Border, Radius, Shape & Effects
  borderWidth?: number;
  borderStyle?: "none" | "solid" | "dashed" | "dotted";
  borderColor?: string;
  borderRadius?: string;
  shapePreset?: StudioShapePreset;
  customClipPath?: string;
  backgroundAttachment?: "scroll" | "fixed";
  boxShadow?: "none" | "sm" | "md" | "lg" | "glow";
  opacity?: number;

  // Motion & 3D Transforms
  rotate?: number;
  scale?: number;
  perspective?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
  translateZ?: number;
  transformStyle?: "flat" | "preserve-3d";
  hoverEffect?: "none" | "lift" | "scale" | "glow" | "tilt" | "border-accent";
  entranceAnimation?:
    | "none"
    | "fade-in"
    | "fade-up"
    | "fade-down"
    | "zoom-in"
    | "slide-left";
  animationDurationMs?: number;
  animationDelayMs?: number;
}

export interface StudioAdvancedProps {
  cssId?: string;
  cssClasses?: string;
  customCss?: string;
  attributes?: Array<{ key: string; value: string }>;
  containerEffect?: StudioContainerEffectType;
  effectDirection?: "left" | "right";
  effectSpeedSeconds?: number;
  effectPauseOnHover?: boolean;
  effectAutoPlay?: boolean;
  effectShowArrows?: boolean;
  effectShowDots?: boolean;
  effectItemsPerView?: number;
  effectGapPx?: number;
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
}

export interface StudioNode {
  id: string;
  type: StudioNodeType;
  name: string;
  content: Record<string, unknown>;
  bindings?: Record<string, DynamicFieldBinding>;
  styles: StudioStyleProps;
  responsive?: {
    tablet?: Partial<StudioStyleProps>;
    mobile?: Partial<StudioStyleProps>;
    custom?: StudioCustomBreakpoint[];
  };
  advanced?: StudioAdvancedProps;
  locked?: boolean;
  hidden?: boolean;
  children: StudioNode[];
}

export interface StudioDocument {
  version: 2;
  root: StudioNode[];
  pageSettings?: {
    contentMaxWidth?: number;
    bodyBackground?: string;
    pageCss?: string;
    pageJs?: string;
  };
}

export interface StudioWidgetDefinition {
  type: StudioNodeType;
  label: string;
  category:
    | "Structure"
    | "Typography"
    | "Media"
    | "Buttons"
    | "Cards"
    | "CMS & Dynamic"
    | "Interactive & Code"
    | "3D & Immersive Experiences"
    | string;
  description: string;
  isContainer: boolean;
  defaultName: string;
  createDefault: (name?: string) => StudioNode;
}
