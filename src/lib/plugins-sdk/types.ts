export const STUDIO_PLATFORM_VERSION = "2.2.0";
export const PLUGIN_SDK_VERSION = "1.0";

export const PLUGIN_MARKETPLACE_CATEGORIES = [
  "Page Builder Widgets",
  "Design and Styling",
  "Animation and Motion",
  "3D and Interactive Experiences",
  "Forms and Lead Generation",
  "Marketing and Conversion",
  "SEO",
  "E-commerce",
  "Payments",
  "Analytics",
  "Social Media",
  "Integrations and APIs",
  "Navigation and Menus",
  "Media and Galleries",
  "Performance and Optimization",
  "Security",
  "Developer Tools",
  "Custom Code",
  "Dynamic Content",
  "Accessibility",
] as const;

export type PluginMarketplaceCategory =
  | (typeof PLUGIN_MARKETPLACE_CATEGORIES)[number]
  | "Email";

export type PluginPermission =
  | "content:read"
  | "content:write"
  | "media:access"
  | "widgets:register"
  | "controls:register"
  | "scripts:frontend"
  | "apis:external"
  | "admin:panel";

export const PLUGIN_PERMISSION_INFO: Record<
  PluginPermission,
  { label: string; description: string; risk: "standard" | "elevated" }
> = {
  "content:read": {
    label: "Read Website Content",
    description: "Read published pages, services, projects, and articles for display.",
    risk: "standard",
  },
  "content:write": {
    label: "Modify Website Content",
    description: "Create or update CMS records or page metadata via approved APIs.",
    risk: "elevated",
  },
  "media:access": {
    label: "Access Media Library",
    description: "Reference uploaded images, media files, and 3D assets.",
    risk: "standard",
  },
  "widgets:register": {
    label: "Register Studio Widgets",
    description: "Add new drag-and-drop widgets and categories into Studio Builder.",
    risk: "standard",
  },
  "controls:register": {
    label: "Register Editor Controls",
    description: "Extend Content, Style, Motion, and Advanced tabs inside the Inspector.",
    risk: "standard",
  },
  "scripts:frontend": {
    label: "Inject Front-End Client Scripts & Styles",
    description: "Run isolated client-side interactions, animations, or 3D effects on live pages.",
    risk: "elevated",
  },
  "apis:external": {
    label: "Connect External APIs",
    description: "Communicate with configured external endpoints (e.g. SMTP, analytics, webhooks).",
    risk: "elevated",
  },
  "admin:panel": {
    label: "Add Admin Settings Screen",
    description: "Expose a dedicated plugin configuration view inside the Plugins dashboard.",
    risk: "standard",
  },
};

export interface PluginControlField {
  key: string;
  label: string;
  tab: "content" | "style" | "advanced" | "motion";
  type:
    | "text"
    | "textarea"
    | "number"
    | "select"
    | "color"
    | "toggle"
    | "url"
    | "range";
  defaultValue: unknown;
  options?: Array<{ label: string; value: string }>;
  min?: number;
  max?: number;
  step?: number;
  helpText?: string;
}

export interface PluginWidgetSpec {
  type: string;
  label: string;
  category: string;
  description: string;
  defaultName: string;
  icon?: string;
  defaultContent?: Record<string, unknown>;
  defaultStyles?: Record<string, unknown>;
  controls: PluginControlField[];
  /** Declarative HTML template using {{fieldKey}} placeholders (sanitized prior to render). */
  templateHtml: string;
  /** Optional widget CSS rules automatically scoped to .nx-plugin-w-{id}. */
  scopedCss?: string;
  /** Optional client lifecycle hook invoked safely on mount inside front-end & canvas. */
  initScript?: string;
  supports3D?: boolean;
}

export interface PluginMotionPreset {
  id: string;
  label: string;
  cssKeyframes: string;
  animationValue: string;
}

export interface PluginDependencySpec {
  slug: string;
  minVersion?: string;
}

export interface StudioPluginManifest {
  sdkVersion: "1.0";
  slug: string;
  name: string;
  version: string;
  author: string;
  authorSlug?: string;
  tagline?: string;
  description: string;
  category: PluginMarketplaceCategory;
  minStudioVersion: string;
  testedUpToVersion?: string;
  pricingTier?: "FREE" | "PREMIUM";
  priceLabel?: string;
  permissions: PluginPermission[];
  dependencies?: PluginDependencySpec[];
  widgetCategories?: string[];
  widgets?: PluginWidgetSpec[];
  motionPresets?: PluginMotionPreset[];
  globalSettingsSchema?: PluginControlField[];
  frontendCss?: string;
  frontendJs?: string;
  adminPanelTitle?: string;
  adminPanelDescription?: string;
  changelog?: string;
  docsMarkdown?: string;
  supportUrl?: string;
  homepageUrl?: string;
  screenshots?: string[];
}

export interface WordPressPluginInspection {
  pluginName: string;
  pluginUri?: string;
  description?: string;
  version?: string;
  requiresWp?: string;
  requiresPhp?: string;
  author?: string;
  textDomain?: string;
  detectedPhpFiles: string[];
  detectedWpApis: string[];
  detectedShortcodes: string[];
}

export interface ZipValidationReport {
  ok: boolean;
  packageKind: "NATIVE_STUDIO" | "WORDPRESS_PHP" | "INVALID";
  compatibilityStatus: "COMPATIBLE" | "WP_INCOMPATIBLE" | "INCOMPATIBLE";
  sha256: string;
  fileCount: number;
  totalBytes: number;
  errors: string[];
  warnings: string[];
  manifest?: StudioPluginManifest;
  wpInspection?: WordPressPluginInspection;
  bundle?: {
    files: Record<string, string>;
    entryCss: string;
    entryJs: string;
    readme: string;
  };
  securityScan: {
    passed: boolean;
    blockedReasons: string[];
    flaggedFiles: string[];
  };
}

export interface RegisteredRuntimeWidget {
  pluginSlug: string;
  pluginName: string;
  fullType: string; // plugin:<pluginSlug>:<widgetType>
  widgetType: string;
  label: string;
  category: string;
  description: string;
  defaultName: string;
  defaultContent: Record<string, unknown>;
  defaultStyles: Record<string, unknown>;
  controls: PluginControlField[];
  templateHtml: string;
  scopedCss?: string;
  initScript?: string;
  supports3D?: boolean;
}
