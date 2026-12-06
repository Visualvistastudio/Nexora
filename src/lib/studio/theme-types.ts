import type { StudioNode, StudioStyleProps } from "@/lib/studio/types";

export interface ThemeCondition {
  id: string;
  mode: "INCLUDE" | "EXCLUDE";
  target: "ALL" | "HOME" | "SERVICES" | "SOLUTIONS" | "WORK" | "INSIGHTS" | "PAGE";
  value?: string;
}

export interface MegaMenuColumn {
  id: string;
  heading: string;
  links: Array<{
    id: string;
    label: string;
    href: string;
    description?: string;
    badge?: string;
  }>;
}

export interface NavMenuItem {
  id: string;
  label: string;
  href: string;
  description?: string;
  badge?: string;
  openInNewTab?: boolean;
  hidden?: boolean;
  cssClass?: string;
  isMegaMenu?: boolean;
  megaOpenTrigger?: "hover" | "click";
  megaColumns?: MegaMenuColumn[];
  children?: NavMenuItem[];
}

export interface NavMenuRecord {
  id: string;
  name: string;
  slug: string;
  location: string;
  items: NavMenuItem[];
}

export interface HeaderConfig {
  logoMode: "svg-mark" | "image" | "text";
  logoImageUrl: string;
  lightLogoUrl: string;
  darkLogoUrl: string;
  mobileLogoUrl: string;
  logoAlt: string;
  logoWidthPx: number;
  logoHeightPx: number;
  companyName: string;
  layout:
    | "logo-left-nav-right"
    | "logo-left-nav-center-cta"
    | "logo-center-nav-below"
    | "minimal";
  menuSlug: string;
  sticky: boolean;
  transparent: boolean;
  hideOnScrollDown: boolean;
  shrinkOnScroll: boolean;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  heightPx: number;
  maxWidth: "boxed" | "full";
  ctaEnabled: boolean;
  ctaLabel: string;
  ctaHref: string;
  ctaBgColor: string;
  ctaTextColor: string;
  showAnnouncement: boolean;
  showPhone: boolean;
  phoneText: string;
  showEmail: boolean;
  emailText: string;
}

export interface FooterLinkItem {
  id: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface FooterColumnConfig {
  id: string;
  title: string;
  type: "links" | "menu" | "cta" | "custom-html";
  menuSlug?: string;
  links: FooterLinkItem[];
  ctaEyebrow?: string;
  ctaHeading?: string;
  ctaButtonLabel?: string;
  ctaButtonHref?: string;
  html?: string;
}

export interface FooterConfig {
  logoMode: "svg-mark" | "image" | "text" | "none";
  logoImageUrl: string;
  logoAlt: string;
  logoWidthPx: number;
  companyName: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  businessAddress: string;
  showSocialLinks: boolean;
  socialLinks: Array<{ id: string; network: string; url: string }>;
  backgroundColor: string;
  gradientCss: string;
  textColor: string;
  accentColor: string;
  columns: FooterColumnConfig[];
  copyrightText: string;
  legalLinks: FooterLinkItem[];
  showBackToTop: boolean;
}

export type BuilderTemplateKind =
  | "HEADER"
  | "FOOTER"
  | "SINGLE_SERVICE"
  | "SINGLE_PROJECT"
  | "SINGLE_SOLUTION"
  | "SINGLE_POST"
  | "CUSTOM_SINGLE"
  | "ARCHIVE"
  | "ERROR_404"
  | "BANNER";

export interface BuilderTemplateRecord {
  id: string;
  name: string;
  slug: string;
  type: BuilderTemplateKind;
  isDefault: boolean;
  priority: number;
  conditions: ThemeCondition[];
  draftConfig: HeaderConfig | FooterConfig | Record<string, unknown>;
  publishedConfig: HeaderConfig | FooterConfig | Record<string, unknown>;
  status: "DRAFT" | "PUBLISHED";
  publishedAt?: string | null;
  updatedAt?: string;
}

export interface BuilderComponentExposedProp {
  id: string;
  key: string;
  label: string;
  nodeId: string;
  fieldPath:
    | "content.text"
    | "content.eyebrow"
    | "content.label"
    | "content.href"
    | "content.url"
    | "content.alt"
    | "content.title"
    | "content.description";
  defaultValue: string;
  fieldType: "text" | "textarea" | "image" | "url";
}

export interface BuilderComponentVariant {
  id: string;
  name: string;
  rootStyleOverrides: Partial<StudioStyleProps>;
}

export interface BuilderComponentRecord {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  masterNode: StudioNode;
  exposedProps: BuilderComponentExposedProp[];
  variants: BuilderComponentVariant[];
  status: "DRAFT" | "PUBLISHED";
  createdAt?: string;
  updatedAt?: string;
}
