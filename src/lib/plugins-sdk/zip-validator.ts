import crypto from "node:crypto";
import JSZip from "jszip";
import {
  PLUGIN_PERMISSION_INFO,
  STUDIO_PLATFORM_VERSION,
  type PluginPermission,
  type StudioPluginManifest,
  type WordPressPluginInspection,
  type ZipValidationReport,
} from "@/lib/plugins-sdk/types";
import { isStudioVersionCompatible } from "@/lib/plugins-sdk/registry-runtime";

const MAX_ZIP_BYTES = 10 * 1024 * 1024; // 10 MB per plugin zip
const MAX_FILES = 150;

const BLOCKED_BINARY_EXTENSIONS = new Set([
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".msi",
  ".bin",
  ".wasm",
]);

const TEXT_EXTENSIONS = new Set([
  ".json",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".css",
  ".html",
  ".svg",
  ".txt",
  ".md",
  ".php",
]);

const DANGEROUS_JS_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\bchild_process\b/i, reason: "References Node child_process execution." },
  { pattern: /\brequire\s*\(\s*['"]fs['"]\s*\)/i, reason: "Attempts direct server filesystem access (fs)." },
  { pattern: /\bprocess\.env\b/i, reason: "Attempts to read server environment variables." },
  { pattern: /\beval\s*\(/i, reason: "Contains unsafe dynamic eval() invocation." },
  { pattern: /\bnew\s+Function\s*\(/i, reason: "Contains unsafe new Function() constructor." },
  { pattern: /<\?php/i, reason: "Contains embedded PHP tags inside JS asset." },
];

function parseWordPressHeaders(phpSource: string): Partial<WordPressPluginInspection> | null {
  const nameMatch = /(?:^|\r?\n|\*)\s*Plugin Name:\s*(.+)/i.exec(phpSource);
  if (!nameMatch) return null;

  const extract = (key: string): string | undefined => {
    const m = new RegExp(`(?:^|\\r?\\n|\\*)\\s*${key}:\\s*(.+)`, "i").exec(phpSource);
    return m ? m[1].trim() : undefined;
  };

  const wpApis: string[] = [];
  for (const fn of [
    "add_action",
    "add_filter",
    "add_shortcode",
    "register_post_type",
    "wp_enqueue_script",
    "wp_enqueue_style",
    "$wpdb",
    "get_option",
    "update_option",
    "ABSPATH",
  ]) {
    if (phpSource.includes(fn)) wpApis.push(fn);
  }

  const shortcodes: string[] = [];
  const scMatches = phpSource.matchAll(/add_shortcode\s*\(\s*['"]([^'"]+)['"]/g);
  for (const m of scMatches) {
    if (m[1]) shortcodes.push(m[1]);
  }

  return {
    pluginName: nameMatch[1].trim(),
    pluginUri: extract("Plugin URI"),
    description: extract("Description"),
    version: extract("Version") || "1.0.0",
    requiresWp: extract("Requires at least"),
    requiresPhp: extract("Requires PHP"),
    author: extract("Author"),
    textDomain: extract("Text Domain"),
    detectedWpApis: wpApis,
    detectedShortcodes: shortcodes,
  };
}

function normalizeSafeZipEntryPath(rawPath: string): string | null {
  if (!rawPath || rawPath.includes("\0")) return null;
  const forward = rawPath.replace(/\\/g, "/").trim();
  if (forward.startsWith("/") || /^[A-Za-z]:/.test(forward)) return null;
  const segments = forward.split("/").filter((s) => s.length > 0 && s !== ".");
  if (segments.some((s) => s === "..")) return null;
  return segments.join("/");
}

/**
 * Inspects raw PK local-file & central-directory headers directly before JSZip parses
 * so path traversal payloads (`../`, leading `/`, Windows drive letters) cannot be
 * masked by JSZip path normalization.
 */
function scanRawZipEntryPathsForTraversal(buffer: Buffer): string[] {
  const flagged: string[] = [];
  let pos = 0;
  while (pos < buffer.length - 30) {
    const sigIdx = buffer.indexOf(Buffer.from([0x50, 0x4b]), pos);
    if (sigIdx === -1 || sigIdx + 30 > buffer.length) break;
    const b2 = buffer[sigIdx + 2];
    const b3 = buffer[sigIdx + 3];
    if (b2 === 0x03 && b3 === 0x04 && sigIdx + 30 <= buffer.length) {
      const nameLen = buffer.readUInt16LE(sigIdx + 26);
      if (nameLen > 0 && sigIdx + 30 + nameLen <= buffer.length) {
        const rawName = buffer.subarray(sigIdx + 30, sigIdx + 30 + nameLen).toString("utf8");
        if (!normalizeSafeZipEntryPath(rawName)) {
          flagged.push(rawName);
        }
      }
    } else if (b2 === 0x01 && b3 === 0x02 && sigIdx + 46 <= buffer.length) {
      const nameLen = buffer.readUInt16LE(sigIdx + 28);
      if (nameLen > 0 && sigIdx + 46 + nameLen <= buffer.length) {
        const rawName = buffer.subarray(sigIdx + 46, sigIdx + 46 + nameLen).toString("utf8");
        if (!normalizeSafeZipEntryPath(rawName)) {
          flagged.push(rawName);
        }
      }
    }
    pos = sigIdx + 2;
  }
  return Array.from(new Set(flagged));
}

/**
 * Strips single common top-level wrapper folder (e.g. `my-plugin/manifest.json` -> `manifest.json`).
 */
function stripSingleRootFolder(paths: string[]): string {
  const nonEmpty = paths.filter(Boolean);
  if (nonEmpty.length === 0) return "";
  const firstSegments = new Set(nonEmpty.map((p) => p.split("/")[0]));
  if (firstSegments.size === 1) {
    const candidate = Array.from(firstSegments)[0];
    if (nonEmpty.every((p) => p.includes("/"))) {
      return `${candidate}/`;
    }
  }
  return "";
}

export async function validateUploadedPluginZip(
  buffer: Buffer
): Promise<ZipValidationReport> {
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  if (buffer.length > MAX_ZIP_BYTES) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: 0,
      totalBytes: buffer.length,
      errors: [`Package exceeds maximum allowed size (${MAX_ZIP_BYTES / 1024 / 1024}MB).`],
      warnings: [],
      securityScan: {
        passed: false,
        blockedReasons: ["Oversized ZIP archive rejected."],
        flaggedFiles: [],
      },
    };
  }

  // Verify ZIP PK magic header
  if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: 0,
      totalBytes: buffer.length,
      errors: ["Uploaded file is not a valid ZIP archive (missing PK signature)."],
      warnings: [],
      securityScan: {
        passed: false,
        blockedReasons: ["Invalid ZIP binary header."],
        flaggedFiles: [],
      },
    };
  }

  const rawTraversalEntries = scanRawZipEntryPathsForTraversal(buffer);
  if (rawTraversalEntries.length > 0) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: 0,
      totalBytes: buffer.length,
      errors: [
        `Unsafe path traversal entry detected in ZIP header: ${rawTraversalEntries.join(", ")}`,
      ],
      warnings: [],
      securityScan: {
        passed: false,
        blockedReasons: rawTraversalEntries.map(
          (p) => `Unsafe path traversal entry detected: "${p}".`
        ),
        flaggedFiles: rawTraversalEntries,
      },
    };
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: 0,
      totalBytes: buffer.length,
      errors: ["Could not extract ZIP archive. File may be corrupted."],
      warnings: [],
      securityScan: {
        passed: false,
        blockedReasons: ["Corrupt ZIP stream."],
        flaggedFiles: [],
      },
    };
  }

  const fileEntries = Object.values(zip.files).filter((f) => !f.dir);
  if (fileEntries.length === 0) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: 0,
      totalBytes: buffer.length,
      errors: ["ZIP package is empty."],
      warnings: [],
      securityScan: { passed: false, blockedReasons: ["Empty package."], flaggedFiles: [] },
    };
  }
  if (fileEntries.length > MAX_FILES) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: fileEntries.length,
      totalBytes: buffer.length,
      errors: [`Too many files in plugin ZIP (${fileEntries.length} > ${MAX_FILES}).`],
      warnings: [],
      securityScan: { passed: false, blockedReasons: ["Excessive file count."], flaggedFiles: [] },
    };
  }

  const normalizedRawPaths: Array<{ entry: JSZip.JSZipObject; path: string }> = [];
  const blockedReasons: string[] = [];
  const flaggedFiles: string[] = [];

  for (const entry of fileEntries) {
    const safePath = normalizeSafeZipEntryPath(entry.name);
    if (!safePath) {
      blockedReasons.push(`Unsafe path traversal entry detected: "${entry.name}".`);
      flaggedFiles.push(entry.name);
      continue;
    }
    const lower = safePath.toLowerCase();
    for (const ext of BLOCKED_BINARY_EXTENSIONS) {
      if (lower.endsWith(ext)) {
        blockedReasons.push(`Disallowed executable/binary file "${safePath}".`);
        flaggedFiles.push(safePath);
      }
    }
    normalizedRawPaths.push({ entry, path: safePath });
  }

  if (blockedReasons.length > 0) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: fileEntries.length,
      totalBytes: buffer.length,
      errors: blockedReasons,
      warnings: [],
      securityScan: {
        passed: false,
        blockedReasons,
        flaggedFiles,
      },
    };
  }

  const rootPrefix = stripSingleRootFolder(normalizedRawPaths.map((x) => x.path));
  const filesMap: Record<string, string> = {};
  const phpFiles: string[] = [];

  for (const item of normalizedRawPaths) {
    const relPath = rootPrefix ? item.path.slice(rootPrefix.length) : item.path;
    const dotIdx = relPath.lastIndexOf(".");
    const ext = dotIdx >= 0 ? relPath.slice(dotIdx).toLowerCase() : "";
    if (ext === ".php") {
      phpFiles.push(relPath);
    }
    if (TEXT_EXTENSIONS.has(ext) || !ext) {
      const txt = await item.entry.async("string");
      filesMap[relPath] = txt;
      if (ext === ".js" || ext === ".mjs" || ext === ".cjs" || ext === ".ts") {
        for (const rule of DANGEROUS_JS_PATTERNS) {
          if (rule.pattern.test(txt)) {
            blockedReasons.push(`${relPath}: ${rule.reason}`);
            flaggedFiles.push(relPath);
          }
        }
      }
    } else {
      const b64 = await item.entry.async("base64");
      filesMap[relPath] = `data:application/octet-stream;base64,${b64}`;
    }
  }

  if (blockedReasons.length > 0) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: fileEntries.length,
      totalBytes: buffer.length,
      errors: blockedReasons,
      warnings: [],
      securityScan: {
        passed: false,
        blockedReasons,
        flaggedFiles,
      },
    };
  }

  // Detect WordPress PHP plugins BEFORE looking for Studio manifest
  const manifestText = filesMap["manifest.json"] || filesMap["studio-plugin.json"];
  if (!manifestText && phpFiles.length > 0) {
    let parsedHeader: Partial<WordPressPluginInspection> | null = null;
    const apis = new Set<string>();
    const shortcodes = new Set<string>();
    for (const pFile of phpFiles) {
      const src = filesMap[pFile] || "";
      const hdr = parseWordPressHeaders(src);
      if (hdr && !parsedHeader) parsedHeader = hdr;
      if (hdr) {
        hdr.detectedWpApis?.forEach((a) => apis.add(a));
        hdr.detectedShortcodes?.forEach((s) => shortcodes.add(s));
      } else {
        for (const fn of ["add_action", "add_filter", "add_shortcode", "$wpdb"]) {
          if (src.includes(fn)) apis.add(fn);
        }
      }
    }

    const wpInspection: WordPressPluginInspection = {
      pluginName:
        parsedHeader?.pluginName ||
        phpFiles[0].replace(/\.php$/i, "").replace(/[-_]/g, " "),
      pluginUri: parsedHeader?.pluginUri,
      description:
        parsedHeader?.description ||
        "Standard WordPress PHP plugin package detected during ZIP inspection.",
      version: parsedHeader?.version || "1.0.0",
      requiresWp: parsedHeader?.requiresWp || "6.x",
      requiresPhp: parsedHeader?.requiresPhp || "7.4+",
      author: parsedHeader?.author || "WordPress Plugin Developer",
      textDomain: parsedHeader?.textDomain,
      detectedPhpFiles: phpFiles,
      detectedWpApis: Array.from(apis),
      detectedShortcodes: Array.from(shortcodes),
    };

    return {
      ok: false,
      packageKind: "WORDPRESS_PHP",
      compatibilityStatus: "WP_INCOMPATIBLE",
      sha256,
      fileCount: fileEntries.length,
      totalBytes: buffer.length,
      errors: [
        `WordPress PHP Plugin detected ("${wpInspection.pluginName}"). Nexora runs on Node.js + Next.js ${STUDIO_PLATFORM_VERSION} and has no PHP/WordPress runtime, so PHP files cannot be executed and activation is blocked.`,
      ],
      warnings: [
        "Port UI widgets using the native Studio Builder SDK (manifest.json) or connect external WordPress sites over HTTPS webhooks.",
      ],
      wpInspection,
      securityScan: { passed: true, blockedReasons: [], flaggedFiles: [] },
    };
  }

  if (!manifestText) {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: fileEntries.length,
      totalBytes: buffer.length,
      errors: [
        'Missing "manifest.json" at package root. Refer to the Studio Builder Plugin SDK specification to package a valid plugin.',
      ],
      warnings: [],
      securityScan: { passed: true, blockedReasons: [], flaggedFiles: [] },
    };
  }

  let parsedManifest: StudioPluginManifest;
  try {
    parsedManifest = JSON.parse(manifestText) as StudioPluginManifest;
  } catch {
    return {
      ok: false,
      packageKind: "INVALID",
      compatibilityStatus: "INCOMPATIBLE",
      sha256,
      fileCount: fileEntries.length,
      totalBytes: buffer.length,
      errors: ['"manifest.json" contains invalid JSON syntax.'],
      warnings: [],
      securityScan: { passed: true, blockedReasons: [], flaggedFiles: [] },
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  if (!parsedManifest.slug || !/^[a-z0-9-]+$/.test(parsedManifest.slug)) {
    errors.push('Manifest requires a valid lowercase alphanumeric "slug" (e.g. "ea-3d-experience").');
  }
  if (!parsedManifest.name || String(parsedManifest.name).trim().length < 2) {
    errors.push('Manifest requires a valid "name".');
  }
  if (!parsedManifest.version || !/^\d+\.\d+\.\d+/.test(parsedManifest.version)) {
    errors.push('Manifest "version" must follow SemVer format (e.g. "1.0.0").');
  }

  const compat = isStudioVersionCompatible(
    parsedManifest.minStudioVersion,
    parsedManifest.testedUpToVersion
  );
  if (!compat.ok && compat.reason) {
    errors.push(compat.reason);
  }

  if (phpFiles.length > 0) {
    warnings.push(
      `Found ${phpFiles.length} unused .php file(s) alongside manifest.json — PHP files will never execute.`
    );
  }

  const rawPerms = Array.isArray(parsedManifest.permissions)
    ? parsedManifest.permissions
    : [];
  const validPerms: PluginPermission[] = [];
  for (const p of rawPerms) {
    if (p in PLUGIN_PERMISSION_INFO) {
      validPerms.push(p);
    } else {
      warnings.push(`Unknown declared permission "${p}" ignored.`);
    }
  }
  parsedManifest.permissions = validPerms;

  const entryCss =
    filesMap["styles/plugin.css"] ||
    filesMap["plugin.css"] ||
    parsedManifest.frontendCss ||
    "";
  const entryJs =
    filesMap["scripts/frontend.js"] ||
    filesMap["frontend.js"] ||
    parsedManifest.frontendJs ||
    "";
  const readme =
    filesMap["README.md"] ||
    filesMap["readme.md"] ||
    parsedManifest.docsMarkdown ||
    "";

  if (entryCss) parsedManifest.frontendCss = entryCss;
  if (entryJs) parsedManifest.frontendJs = entryJs;
  if (readme && !parsedManifest.docsMarkdown) parsedManifest.docsMarkdown = readme;

  // Also absorb widget files if declared or placed in widgets/*.json
  const dirWidgets = Object.entries(filesMap)
    .filter(([k]) => k.startsWith("widgets/") && k.endsWith(".json"))
    .map(([, v]) => {
      try {
        return JSON.parse(v);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  if (dirWidgets.length > 0) {
    parsedManifest.widgets = [
      ...(parsedManifest.widgets || []),
      ...dirWidgets,
    ];
  }

  return {
    ok: errors.length === 0,
    packageKind: "NATIVE_STUDIO",
    compatibilityStatus: errors.length === 0 ? "COMPATIBLE" : "INCOMPATIBLE",
    sha256,
    fileCount: fileEntries.length,
    totalBytes: buffer.length,
    errors,
    warnings,
    manifest: parsedManifest,
    bundle: {
      files: filesMap,
      entryCss,
      entryJs,
      readme,
    },
    securityScan: {
      passed: true,
      blockedReasons: [],
      flaggedFiles: [],
    },
  };
}

/**
 * Generates an installable starter ZIP or EA 3D Experience ZIP package cleanly via JSZip.
 */
export async function buildSamplePluginZip(
  kind: "starter" | "ea-3d-v1" | "ea-3d-v1.1" | "wp-sample"
): Promise<{ filename: string; buffer: Buffer }> {
  const zip = new JSZip();

  if (kind === "wp-sample") {
    zip.file(
      "sample-wp-plugin/sample-wp-plugin.php",
      `<?php
/**
 * Plugin Name: Sample Contact Shortcode WP
 * Plugin URI: https://example.com/sample-wp-plugin
 * Description: Legacy PHP WordPress plugin requiring WP hooks and database tables.
 * Version: 2.1.0
 * Requires at least: 6.4
 * Requires PHP: 8.1
 * Author: WP Ecosystem Author
 * Text Domain: sample-wp-plugin
 */

if (!defined('ABSPATH')) { exit; }

add_action('init', function() {
  add_shortcode('legacy_contact_box', function() {
    global $wpdb;
    return '<div class="wp-box">Rendered via PHP</div>';
  });
});
`
    );
    zip.file("sample-wp-plugin/readme.txt", "=== Sample Contact Shortcode WP ===\nRequires PHP: 8.1");
    return {
      filename: "sample-wp-plugin.zip",
      buffer: await zip.generateAsync({ type: "nodebuffer" }),
    };
  }

  if (kind === "ea-3d-v1" || kind === "ea-3d-v1.1") {
    const version = kind === "ea-3d-v1.1" ? "1.1.0" : "1.0.0";
    const badgeDefault =
      kind === "ea-3d-v1.1" ? "EA 3D EXPERIENCE v1.1" : "EA 3D EXPERIENCE";
    const manifest: StudioPluginManifest = {
      sdkVersion: "1.0",
      slug: "ea-3d-custom-pack",
      name: "EA 3D Custom Showcase",
      version,
      author: "Emmanuel Studio",
      authorSlug: "emmanuel-studio",
      tagline: "Custom uploaded 3D tilt showcase & parallax portal widgets.",
      description:
        "Developed with Studio Builder SDK. Registers EA 3D Depth Showcase cards and kinetic shimmer keyframes.",
      category: "3D and Interactive Experiences",
      minStudioVersion: STUDIO_PLATFORM_VERSION,
      testedUpToVersion: "2.5.0",
      permissions: ["widgets:register", "controls:register", "scripts:frontend"],
      widgetCategories: ["EA 3D Extensions"],
      widgets: [
        {
          type: "ea-custom-depth-card",
          label: "EA Custom 3D Depth Card",
          category: "EA 3D Extensions",
          description: "Uploaded custom 3D perspective depth card with interactive glare.",
          defaultName: "EA 3D Depth Card",
          supports3D: true,
          defaultContent: {
            eyebrow: badgeDefault,
            headline: "Immersive 3D Brand Portal",
            copy: "Packaged, validated, and registered via Studio Builder Plugin ZIP Upload.",
            ctaText: "Start a Project",
            ctaHref: "/start-a-project",
            accentColor: "#D5F36A",
          },
          controls: [
            { key: "eyebrow", label: "Eyebrow", tab: "content", type: "text", defaultValue: badgeDefault },
            { key: "headline", label: "Headline", tab: "content", type: "text", defaultValue: "Immersive 3D Brand Portal" },
            { key: "copy", label: "Copy", tab: "content", type: "textarea", defaultValue: "Packaged via ZIP." },
            { key: "ctaText", label: "CTA Label", tab: "content", type: "text", defaultValue: "Start a Project" },
            { key: "ctaHref", label: "CTA URL", tab: "content", type: "url", defaultValue: "/start-a-project" },
            { key: "accentColor", label: "Accent Color", tab: "style", type: "color", defaultValue: "#D5F36A" },
          ],
          templateHtml: `
            <div class="ea-depth-card rounded-3xl bg-black text-white p-8 border border-white/20 shadow-2xl" style="perspective:1200px;">
              <span class="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest mb-4" style="background:{{accentColor}};color:#000000;">{{eyebrow}}</span>
              <h3 class="font-display text-3xl font-bold mb-2">{{headline}}</h3>
              <p class="text-sm text-white/75 leading-relaxed mb-6">{{copy}}</p>
              <a href="{{ctaHref}}" class="inline-flex px-5 py-2.5 rounded-full text-xs font-bold" style="background:{{accentColor}};color:#000000;">{{ctaText}}</a>
            </div>
          `,
          scopedCss: `
            selector .ea-depth-card { transition: transform 250ms ease; }
            selector .ea-depth-card:hover { transform: perspective(1000px) rotateX(5deg) rotateY(-6deg) translateY(-4px); }
            @media (prefers-reduced-motion: reduce) {
              selector .ea-depth-card:hover { transform: none; }
            }
          `,
        },
      ],
      changelog: `v${version} — Package verification & 3D widget registration.`,
    };

    zip.file("manifest.json", JSON.stringify(manifest, null, 2));
    zip.file(
      "README.md",
      `# ${manifest.name} (v${version})\n\nBuilt for Nexora Studio Builder SDK.`
    );
    return {
      filename: `ea-3d-custom-pack-${version}.zip`,
      buffer: await zip.generateAsync({ type: "nodebuffer" }),
    };
  }

  // Starter SDK template ZIP
  const starter: StudioPluginManifest = {
    sdkVersion: "1.0",
    slug: "my-custom-studio-plugin",
    name: "My Custom Studio Plugin",
    version: "1.0.0",
    author: "Your Studio",
    description: "Starter Studio Builder SDK plugin registering a custom widget block.",
    category: "Page Builder Widgets",
    minStudioVersion: STUDIO_PLATFORM_VERSION,
    permissions: ["widgets:register", "controls:register"],
    widgetCategories: ["Custom Plugin Widgets"],
    widgets: [
      {
        type: "hello-banner",
        label: "Custom Promo Banner",
        category: "Custom Plugin Widgets",
        description: "Sample custom widget registered cleanly from manifest.json.",
        defaultName: "Promo Banner",
        defaultContent: {
          heading: "Custom SDK Widget Active",
          subtext: "Edit every field right inside the Studio Builder Inspector.",
          accent: "#D5F36A",
        },
        controls: [
          { key: "heading", label: "Heading", tab: "content", type: "text", defaultValue: "Custom SDK Widget Active" },
          { key: "subtext", label: "Description", tab: "content", type: "textarea", defaultValue: "Edit fields cleanly." },
          { key: "accent", label: "Border Accent", tab: "style", type: "color", defaultValue: "#D5F36A" },
        ],
        templateHtml: `
          <div class="rounded-2xl bg-[#F7F5EF] p-6 text-black" style="border: 2px solid {{accent}};">
            <h4 class="font-display text-xl font-bold">{{heading}}</h4>
            <p class="mt-2 text-sm text-black/75">{{subtext}}</p>
          </div>
        `,
      },
    ],
    docsMarkdown: "Unzip, customize manifest.json and widgets/*.json, re-zip, and upload.",
  };

  zip.file("manifest.json", JSON.stringify(starter, null, 2));
  zip.file("styles/plugin.css", "/* Add optional scoped plugin CSS rules here */");
  zip.file("README.md", "# Studio Builder Plugin Starter Kit\nEdit manifest.json and zip to install.");
  return {
    filename: "studio-plugin-starter-sdk.zip",
    buffer: await zip.generateAsync({ type: "nodebuffer" }),
  };
}
