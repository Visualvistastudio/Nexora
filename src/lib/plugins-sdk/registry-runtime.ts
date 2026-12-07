import type {
  PluginExtensionItem,
  PluginInstallation,
  PluginVersion,
} from "@prisma/client";
import { STUDIO_PLATFORM_VERSION, type RegisteredRuntimeWidget, type StudioPluginManifest } from "@/lib/plugins-sdk/types";
import type { StudioDocument, StudioNode } from "@/lib/studio/types";

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function isStudioVersionCompatible(
  minStudioVersion?: string,
  testedUpToVersion?: string
): { ok: boolean; reason?: string } {
  if (minStudioVersion && compareSemver(STUDIO_PLATFORM_VERSION, minStudioVersion) < 0) {
    return {
      ok: false,
      reason: `Requires Studio Builder >= v${minStudioVersion} (current runtime is v${STUDIO_PLATFORM_VERSION}).`,
    };
  }
  if (testedUpToVersion && compareSemver(testedUpToVersion, "1.0.0") < 0) {
    return {
      ok: false,
      reason: `Legacy plugin target v${testedUpToVersion} is outside supported Studio v2 runtime.`,
    };
  }
  return { ok: true };
}

function escapeHtmlValue(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Deterministically interpolates {{field}} placeholders and strips unsafe script / inline event handlers.
 */
export function renderPluginTemplateHtml(
  templateHtml: string,
  content: Record<string, unknown>
): string {
  const safeReplaced = templateHtml.replace(
    /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g,
    (_, key) => {
      const raw = content[key];
      const str = String(raw ?? "");
      // Sanitize javascript: URLs if field is placed inside href/src
      if (/^\s*javascript:/i.test(str)) {
        return "#";
      }
      return escapeHtmlValue(str);
    }
  );
  return safeReplaced
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

export function scopePluginCss(nodeId: string, rawCss?: string): string {
  if (!rawCss || !rawCss.trim()) return "";
  const cleaned = rawCss
    .replace(/@import\b[^;]*;/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript\s*:/gi, "");
  return cleaned.replace(/selector\b/g, `[data-studio-node="${nodeId}"]`);
}

export function buildExtensionsFromManifest(
  siteId: string,
  manifest: StudioPluginManifest
): Array<{
  siteId: string;
  pluginSlug: string;
  kind: string;
  extensionKey: string;
  label: string;
  category: string;
  payloadJson: string;
  enabled: boolean;
}> {
  const rows: Array<{
    siteId: string;
    pluginSlug: string;
    kind: string;
    extensionKey: string;
    label: string;
    category: string;
    payloadJson: string;
    enabled: boolean;
  }> = [];

  for (const cat of manifest.widgetCategories || []) {
    rows.push({
      siteId,
      pluginSlug: manifest.slug,
      kind: "CATEGORY",
      extensionKey: cat,
      label: cat,
      category: cat,
      payloadJson: JSON.stringify({ name: cat }),
      enabled: true,
    });
  }

  for (const w of manifest.widgets || []) {
    rows.push({
      siteId,
      pluginSlug: manifest.slug,
      kind: "WIDGET",
      extensionKey: w.type,
      label: w.label,
      category: w.category || manifest.category,
      payloadJson: JSON.stringify(w),
      enabled: true,
    });
  }

  for (const preset of manifest.motionPresets || []) {
    rows.push({
      siteId,
      pluginSlug: manifest.slug,
      kind: "MOTION_PRESET",
      extensionKey: preset.id,
      label: preset.label,
      category: "Motion",
      payloadJson: JSON.stringify(preset),
      enabled: true,
    });
  }

  if (manifest.frontendCss?.trim()) {
    rows.push({
      siteId,
      pluginSlug: manifest.slug,
      kind: "STYLE",
      extensionKey: "frontend-css",
      label: `${manifest.name} Front-End CSS`,
      category: manifest.category,
      payloadJson: JSON.stringify({ css: manifest.frontendCss }),
      enabled: true,
    });
  }

  if (manifest.frontendJs?.trim()) {
    rows.push({
      siteId,
      pluginSlug: manifest.slug,
      kind: "SCRIPT",
      extensionKey: "frontend-js",
      label: `${manifest.name} Front-End Script`,
      category: manifest.category,
      payloadJson: JSON.stringify({ js: manifest.frontendJs }),
      enabled: true,
    });
  }

  return rows;
}

export function extractRegisteredWidgets(
  extensions: PluginExtensionItem[],
  installations: PluginInstallation[],
  pluginVersions: PluginVersion[]
): RegisteredRuntimeWidget[] {
  const activeSlugs = new Set(
    installations.filter((i) => i.status === "ACTIVE").map((i) => i.pluginSlug)
  );
  const manifestMap = new Map<string, StudioPluginManifest>();
  for (const inst of installations) {
    const pv = pluginVersions.find(
      (v) => v.pluginSlug === inst.pluginSlug && v.version === inst.installedVersion
    );
    if (pv) {
      try {
        manifestMap.set(inst.pluginSlug, JSON.parse(pv.manifestJson));
      } catch {
        // ignore invalid json
      }
    }
  }

  const out: RegisteredRuntimeWidget[] = [];
  for (const ext of extensions) {
    if (!ext.enabled || ext.kind !== "WIDGET") continue;
    if (!activeSlugs.has(ext.pluginSlug)) continue;
    try {
      const spec = JSON.parse(ext.payloadJson);
      const manifest = manifestMap.get(ext.pluginSlug);
      out.push({
        pluginSlug: ext.pluginSlug,
        pluginName: manifest?.name || ext.pluginSlug,
        fullType: `plugin:${ext.pluginSlug}:${spec.type}`,
        widgetType: spec.type,
        label: spec.label,
        category: spec.category || manifest?.category || "Plugin Extensions",
        description: spec.description || "",
        defaultName: spec.defaultName || spec.label,
        defaultContent: spec.defaultContent || {},
        defaultStyles: spec.defaultStyles || {},
        controls: Array.isArray(spec.controls) ? spec.controls : [],
        templateHtml: String(spec.templateHtml || "<div>Plugin Widget</div>"),
        scopedCss: spec.scopedCss ? String(spec.scopedCss) : undefined,
        initScript: spec.initScript ? String(spec.initScript) : undefined,
        supports3D: Boolean(spec.supports3D),
      });
    } catch {
      // ignore corrupted extension row
    }
  }
  return out;
}

/**
 * Strips inactive plugin widget nodes from public SSR documents while leaving
 * the persisted Studio JSON untouched inside the database.
 */
export function stripInactivePluginNodesFromDocument(
  doc: StudioDocument,
  activePluginSlugs: string[]
): StudioDocument {
  const activeSet = new Set(activePluginSlugs);
  const filterNodes = (nodes: StudioNode[]): StudioNode[] =>
    nodes
      .filter((n) => {
        if (!n.type.startsWith("plugin:")) return true;
        const slug = n.type.split(":")[1] || "";
        return activeSet.has(slug);
      })
      .map((n) => ({
        ...n,
        children: n.children?.length ? filterNodes(n.children) : [],
      }));

  return {
    ...doc,
    root: filterNodes(doc.root || []),
  };
}
