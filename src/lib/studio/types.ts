export type StudioBreakpoint = "desktop" | "tablet" | "mobile";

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
  | "component-instance"
  | "html";

export type StudioBackgroundMode =
  | "none"
  | "solid"
  | "linear-gradient"
  | "radial-gradient"
  | "conic-gradient"
  | "image";

export interface StudioStyleProps {
  // Typography
  fontFamily?: "display" | "sans" | "accent";
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: "left" | "center" | "right" | "justify";
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  textColor?: string;
  gradientText?: string;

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
  flexDirection?: "row" | "column";
  justifyContent?: "flex-start" | "center" | "flex-end" | "space-between";
  alignItems?: "stretch" | "flex-start" | "center" | "flex-end";
  flexWrap?: "nowrap" | "wrap";
  gridColumns?: number;
  gap?: number;
  width?: string;
  maxWidth?: string;
  minHeight?: string;
  overflow?: "visible" | "hidden" | "auto";
  position?: "relative" | "absolute" | "sticky";
  zIndex?: number;

  // Spacing (px)
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;

  // Border, Radius & Effects
  borderWidth?: number;
  borderStyle?: "none" | "solid" | "dashed" | "dotted";
  borderColor?: string;
  borderRadius?: string;
  boxShadow?: "none" | "sm" | "md" | "lg" | "glow";
  opacity?: number;

  // Motion & Transforms
  rotate?: number;
  scale?: number;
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
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
}

export interface StudioNode {
  id: string;
  type: StudioNodeType;
  name: string;
  content: Record<string, unknown>;
  styles: StudioStyleProps;
  responsive?: {
    tablet?: Partial<StudioStyleProps>;
    mobile?: Partial<StudioStyleProps>;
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
    | "Interactive & Code";
  description: string;
  isContainer: boolean;
  defaultName: string;
  createDefault: (name?: string) => StudioNode;
}
