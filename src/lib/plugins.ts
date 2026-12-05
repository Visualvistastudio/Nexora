export interface PluginPresetDefinition {
  slug: string;
  name: string;
  description: string;
  category: "EMAIL" | "PAGE_BUILDER" | "ANALYTICS" | "SEO" | "CUSTOM";
  version: string;
  author: string;
  isBuiltIn: boolean;
  defaultEnabled: boolean;
  defaultConfig: Record<string, unknown>;
}

export interface SmtpPluginConfig {
  providerPreset: "gmail" | "brevo" | "resend" | "custom";
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass?: string;
  fromName: string;
  fromEmail: string;
  destinationEmail: string;
  resendApiKey?: string;
}

export const BUILT_IN_PLUGINS: PluginPresetDefinition[] = [
  {
    slug: "nexora-smtp",
    name: "Nexora Mail SMTP",
    description:
      "WordPress-style SMTP email mailer for project enquiries and admin team invitations. Supports free Gmail App Password, Brevo SMTP, Resend API, or custom SMTP.",
    category: "EMAIL",
    version: "1.2.0",
    author: "Nexora Studio",
    isBuiltIn: true,
    defaultEnabled: true,
    defaultConfig: {
      providerPreset: "gmail",
      smtpHost: "smtp.gmail.com",
      smtpPort: 465,
      smtpSecure: true,
      smtpUser: "stackcodesign@gmail.com",
      smtpPass: "",
      fromName: "Nexora Studio",
      fromEmail: "stackcodesign@gmail.com",
      destinationEmail: "stackcodesign@gmail.com",
      resendApiKey: "",
    } satisfies SmtpPluginConfig,
  },
  {
    slug: "elementor-builder",
    name: "Elementor Visual Page Builder",
    description:
      "Drag-and-drop visual section, column, and widget builder powering custom landing pages and system page overrides inside /admin.",
    category: "PAGE_BUILDER",
    version: "2.0.0",
    author: "Nexora Studio",
    isBuiltIn: true,
    defaultEnabled: true,
    defaultConfig: {
      enableSystemOverrides: true,
      defaultContainerWidth: "boxed",
    },
  },
  {
    slug: "nexora-analytics",
    name: "Analytics & Conversion Tracking",
    description:
      "Configure Google Analytics 4 (GA4) Measurement ID or Meta Pixel tracking alongside consent-aware analytics.",
    category: "ANALYTICS",
    version: "1.0.0",
    author: "Nexora Studio",
    isBuiltIn: true,
    defaultEnabled: false,
    defaultConfig: {
      gaMeasurementId: "",
      metaPixelId: "",
      headSnippetNote: "",
    },
  },
  {
    slug: "nexora-seo-boost",
    name: "SEO Schema & Robots Control",
    description:
      "Manage organization schema hints, canonical preferences, and indexing overrides cleanly across dynamic pages.",
    category: "SEO",
    version: "1.0.0",
    author: "Nexora Studio",
    isBuiltIn: true,
    defaultEnabled: true,
    defaultConfig: {
      allowIndexing: true,
      defaultOgTagline: "Digital Growth & Creative Agency",
    },
  },
];

export const SECRET_CONFIG_KEYS = new Set(["smtpPass", "resendApiKey"]);

export interface SafeCmsPlugin {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  author: string;
  isBuiltIn: boolean;
  enabled: boolean;
  config: Record<string, unknown>;
  secretFlags: {
    hasSmtpPass: boolean;
    hasResendApiKey: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
}

export function sanitizePluginForClient(row: {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  author: string;
  isBuiltIn: boolean;
  enabled: boolean;
  configJson: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}): SafeCmsPlugin {
  let rawConfig: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(row.configJson || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      rawConfig = parsed as Record<string, unknown>;
    }
  } catch {
    rawConfig = {};
  }

  const hasSmtpPass = Boolean(
    typeof rawConfig.smtpPass === "string" && rawConfig.smtpPass.trim()
  );
  const hasResendApiKey = Boolean(
    typeof rawConfig.resendApiKey === "string" && rawConfig.resendApiKey.trim()
  );

  const safeConfig: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawConfig)) {
    if (SECRET_CONFIG_KEYS.has(k)) {
      safeConfig[k] = "";
    } else {
      safeConfig[k] = v;
    }
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    version: row.version,
    author: row.author,
    isBuiltIn: row.isBuiltIn,
    enabled: row.enabled,
    config: safeConfig,
    secretFlags: {
      hasSmtpPass,
      hasResendApiKey,
    },
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : row.createdAt,
    updatedAt:
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : row.updatedAt,
  };
}

export function getDefaultSafePlugins(): SafeCmsPlugin[] {
  return BUILT_IN_PLUGINS.map((p) =>
    sanitizePluginForClient({
      id: `default-${p.slug}`,
      slug: p.slug,
      name: p.name,
      description: p.description,
      category: p.category,
      version: p.version,
      author: p.author,
      isBuiltIn: p.isBuiltIn,
      enabled: p.defaultEnabled,
      configJson: JSON.stringify(p.defaultConfig),
    })
  );
}
