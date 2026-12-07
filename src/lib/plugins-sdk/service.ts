import { prisma } from "@/lib/prisma";
import { logBuilderAudit } from "@/lib/permissions";
import { MARKETPLACE_PLUGIN_SEEDS } from "@/lib/plugins-sdk/catalog-seed";
import {
  buildExtensionsFromManifest,
  compareSemver,
  extractRegisteredWidgets,
  isStudioVersionCompatible,
} from "@/lib/plugins-sdk/registry-runtime";
import {
  PLUGIN_PERMISSION_INFO,
  type PluginPermission,
  type RegisteredRuntimeWidget,
  type StudioPluginManifest,
  type ZipValidationReport,
} from "@/lib/plugins-sdk/types";
import { sanitizePluginForClient } from "@/lib/plugins";

export const DEFAULT_SITE_ID = "default";

export async function ensurePluginEcosystemSeeded(siteId = DEFAULT_SITE_ID) {
  if (!process.env.DATABASE_URL) return;

  const existingCount = await prisma.marketplacePlugin.count();
  if (existingCount >= MARKETPLACE_PLUGIN_SEEDS.length) {
    return;
  }

  for (const seed of MARKETPLACE_PLUGIN_SEEDS) {
    const m = seed.manifest;
    await prisma.marketplacePlugin.upsert({
      where: { slug: m.slug },
      update: {
        isBuiltIn: seed.isBuiltIn,
        isFeatured: seed.isFeatured,
        isRecommended: seed.isRecommended,
      },
      create: {
        slug: m.slug,
        name: m.name,
        tagline: m.tagline || "",
        description: m.description,
        developerName: m.author,
        developerSlug: m.authorSlug || "nexora-studio",
        category: m.category,
        iconName: m.category.toLowerCase().includes("3d") ? "box" : "plug",
        bannerUrl: "",
        screenshotsJson: JSON.stringify(m.screenshots || []),
        docsMarkdown: m.docsMarkdown || "",
        supportUrl: m.supportUrl || "",
        homepageUrl: m.homepageUrl || "",
        pricingTier: m.pricingTier || "FREE",
        priceLabel: m.priceLabel || "Free",
        minStudioVersion: m.minStudioVersion,
        testedUpToVersion: m.testedUpToVersion || "2.5.0",
        isFeatured: seed.isFeatured,
        isRecommended: seed.isRecommended,
        isBuiltIn: seed.isBuiltIn,
        isPrivate: false,
        isPublished: true,
      },
    });

    await prisma.pluginVersion.upsert({
      where: {
        pluginSlug_version: { pluginSlug: m.slug, version: m.version },
      },
      update: {},
      create: {
        pluginSlug: m.slug,
        version: m.version,
        changelog: m.changelog || `Initial release v${m.version}`,
        manifestJson: JSON.stringify(m),
        bundleJson: JSON.stringify({ files: {}, entryCss: m.frontendCss || "", entryJs: m.frontendJs || "" }),
        packageSha256: `seed-${m.slug}-${m.version}`,
        dependenciesJson: JSON.stringify(m.dependencies || []),
        permissionsJson: JSON.stringify(m.permissions || []),
        wpMetadataJson: "",
        compatibilityStatus: "COMPATIBLE",
        compatibilityNotes: `Verified compatible with Nexora Studio v${m.minStudioVersion}+`,
        sourceType: seed.isBuiltIn ? "BUILTIN" : "MARKETPLACE",
      },
    });

    if (seed.isBuiltIn) {
      const legacy = await prisma.cmsPlugin.findUnique({ where: { slug: m.slug } });
      const initStatus = legacy?.enabled ?? seed.defaultActive ? "ACTIVE" : "INACTIVE";
      await prisma.pluginInstallation.upsert({
        where: { siteId_pluginSlug: { siteId, pluginSlug: m.slug } },
        update: {},
        create: {
          siteId,
          pluginSlug: m.slug,
          installedVersion: m.version,
          previousVersion: "",
          status: initStatus,
          configJson: legacy?.configJson || "{}",
          approvedPermissionsJson: JSON.stringify(m.permissions || []),
          preserveDataOnUninstall: true,
          installedBy: "system@seed",
          activatedAt: initStatus === "ACTIVE" ? new Date() : null,
        },
      });
    }
  }
}

async function syncLegacyCmsPluginRow(params: {
  pluginSlug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  author: string;
  isBuiltIn: boolean;
  enabled: boolean;
  configJson?: string;
}) {
  const existing = await prisma.cmsPlugin.findUnique({
    where: { slug: params.pluginSlug },
  });
  const mappedCategory =
    params.category === "Email"
      ? "EMAIL"
      : params.category === "SEO"
        ? "SEO"
        : params.category === "Analytics"
          ? "ANALYTICS"
          : params.category === "Page Builder Widgets" && params.isBuiltIn
            ? "PAGE_BUILDER"
            : "CUSTOM";

  if (existing) {
    await prisma.cmsPlugin.update({
      where: { slug: params.pluginSlug },
      data: {
        name: params.name,
        description: params.description,
        version: params.version,
        enabled: params.enabled,
        ...(params.configJson !== undefined ? { configJson: params.configJson } : {}),
      },
    });
  } else {
    await prisma.cmsPlugin.create({
      data: {
        slug: params.pluginSlug,
        name: params.name,
        description: params.description,
        category: mappedCategory,
        version: params.version,
        author: params.author,
        isBuiltIn: params.isBuiltIn,
        enabled: params.enabled,
        configJson: params.configJson || "{}",
      },
    });
  }
}

export async function registerValidatedZipPackage(params: {
  report: ZipValidationReport;
  actorEmail: string;
  actorRole: string;
  isPrivate?: boolean;
}) {
  const { report, actorEmail, actorRole } = params;

  if (report.packageKind === "WORDPRESS_PHP" && report.wpInspection) {
    // Store non-activatable inspection record so Marketplace/Uploaded view shows exact WP compatibility report
    const wp = report.wpInspection;
    const wpSlug = `wp-pkg-${wp.pluginName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 36)}`;
    const version = wp.version || "1.0.0";
    await prisma.marketplacePlugin.upsert({
      where: { slug: wpSlug },
      update: {
        name: wp.pluginName,
        description: wp.description || "WordPress PHP Plugin Package",
        developerName: wp.author || "WordPress Developer",
        isPrivate: true,
        isPublished: false,
      },
      create: {
        slug: wpSlug,
        name: wp.pluginName,
        tagline: "WordPress PHP Plugin Package (Incompatible Runtime)",
        description: wp.description || "Detected PHP WordPress plugin package.",
        developerName: wp.author || "WordPress Developer",
        developerSlug: "wordpress-external",
        category: "Integrations and APIs",
        pricingTier: "FREE",
        priceLabel: "External WP",
        minStudioVersion: "N/A",
        isPrivate: true,
        isPublished: false,
      },
    });

    const verRow = await prisma.pluginVersion.upsert({
      where: { pluginSlug_version: { pluginSlug: wpSlug, version } },
      update: {
        wpMetadataJson: JSON.stringify(wp),
        compatibilityStatus: "WP_INCOMPATIBLE",
        compatibilityNotes: report.errors.join(" "),
        packageSha256: report.sha256,
      },
      create: {
        pluginSlug: wpSlug,
        version,
        changelog: "Uploaded for WordPress compatibility inspection.",
        manifestJson: "{}",
        bundleJson: "{}",
        packageSha256: report.sha256,
        dependenciesJson: "[]",
        permissionsJson: "[]",
        wpMetadataJson: JSON.stringify(wp),
        compatibilityStatus: "WP_INCOMPATIBLE",
        compatibilityNotes: report.errors.join(" "),
        sourceType: "UPLOADED_ZIP",
      },
    });

    await logBuilderAudit({
      actorEmail,
      actorRole,
      action: "CREATE",
      entityType: "PLUGIN_WP_INSPECT",
      entityId: verRow.id,
      summary: `Inspected WordPress PHP package "${wp.pluginName}" — marked WP_INCOMPATIBLE (blocked PHP execution)`,
    });

    return { ok: false, slug: wpSlug, version, verRow };
  }

  if (!report.ok || !report.manifest) {
    throw new Error(report.errors[0] || "Invalid Studio Builder plugin package.");
  }

  const m = report.manifest;
  const marketplaceRow = await prisma.marketplacePlugin.upsert({
    where: { slug: m.slug },
    update: {
      name: m.name,
      tagline: m.tagline || "",
      description: m.description,
      developerName: m.author,
      developerSlug: m.authorSlug || m.author.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      category: m.category,
      docsMarkdown: m.docsMarkdown || report.bundle?.readme || "",
      minStudioVersion: m.minStudioVersion,
      testedUpToVersion: m.testedUpToVersion || "2.5.0",
    },
    create: {
      slug: m.slug,
      name: m.name,
      tagline: m.tagline || "",
      description: m.description,
      developerName: m.author,
      developerSlug: m.authorSlug || m.author.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      category: m.category,
      iconName: m.category.toLowerCase().includes("3d") ? "box" : "plug",
      docsMarkdown: m.docsMarkdown || report.bundle?.readme || "",
      pricingTier: m.pricingTier || "FREE",
      priceLabel: m.priceLabel || "Free",
      minStudioVersion: m.minStudioVersion,
      testedUpToVersion: m.testedUpToVersion || "2.5.0",
      isPrivate: params.isPrivate ?? true,
      isPublished: params.isPrivate === false,
      isBuiltIn: false,
    },
  });

  const verRow = await prisma.pluginVersion.upsert({
    where: { pluginSlug_version: { pluginSlug: m.slug, version: m.version } },
    update: {
      manifestJson: JSON.stringify(m),
      bundleJson: JSON.stringify(report.bundle || {}),
      packageSha256: report.sha256,
      changelog: m.changelog || `Uploaded package v${m.version}`,
      dependenciesJson: JSON.stringify(m.dependencies || []),
      permissionsJson: JSON.stringify(m.permissions || []),
      compatibilityStatus: report.compatibilityStatus,
      compatibilityNotes: `Verified SHA-256 package (${report.fileCount} files)`,
      sourceType: "UPLOADED_ZIP",
    },
    create: {
      pluginSlug: m.slug,
      version: m.version,
      changelog: m.changelog || `Uploaded package v${m.version}`,
      manifestJson: JSON.stringify(m),
      bundleJson: JSON.stringify(report.bundle || {}),
      packageSha256: report.sha256,
      dependenciesJson: JSON.stringify(m.dependencies || []),
      permissionsJson: JSON.stringify(m.permissions || []),
      wpMetadataJson: "",
      compatibilityStatus: report.compatibilityStatus,
      compatibilityNotes: `Verified SHA-256 package (${report.fileCount} files)`,
      sourceType: "UPLOADED_ZIP",
    },
  });

  await logBuilderAudit({
    actorEmail,
    actorRole,
    action: "CREATE",
    entityType: "PLUGIN_UPLOAD",
    entityId: verRow.id,
    summary: `Validated & stored plugin ZIP "${m.name}" v${m.version} (${report.sha256.slice(0, 12)})`,
  });

  return { ok: true, slug: m.slug, version: m.version, marketplaceRow, verRow };
}

export async function installPluginFromCatalog(params: {
  pluginSlug: string;
  version?: string;
  actorEmail: string;
  actorRole: string;
  siteId?: string;
}) {
  const siteId = params.siteId || DEFAULT_SITE_ID;
  const catalog = await prisma.marketplacePlugin.findUnique({
    where: { slug: params.pluginSlug },
  });
  if (!catalog) throw new Error("Plugin not found in catalog.");

  const versions = await prisma.pluginVersion.findMany({
    where: { pluginSlug: params.pluginSlug },
    orderBy: [{ createdAt: "desc" }],
  });
  const chosenVer = params.version
    ? versions.find((v) => v.version === params.version)
    : versions[0];

  if (!chosenVer) throw new Error("No installable version available.");
  if (chosenVer.compatibilityStatus !== "COMPATIBLE") {
    throw new Error(
      chosenVer.compatibilityNotes ||
        `Plugin is incompatible (${chosenVer.compatibilityStatus}) and cannot be installed.`
    );
  }

  let manifest: StudioPluginManifest;
  try {
    manifest = JSON.parse(chosenVer.manifestJson) as StudioPluginManifest;
  } catch {
    throw new Error("Corrupted plugin manifest.");
  }

  const compat = isStudioVersionCompatible(
    manifest.minStudioVersion,
    manifest.testedUpToVersion
  );
  if (!compat.ok) throw new Error(compat.reason || "Incompatible studio version.");

  const existing = await prisma.pluginInstallation.findUnique({
    where: { siteId_pluginSlug: { siteId, pluginSlug: params.pluginSlug } },
  });

  const defaultConfig: Record<string, unknown> = {};
  for (const field of manifest.globalSettingsSchema || []) {
    defaultConfig[field.key] = field.defaultValue;
  }

  const installation = existing
    ? await prisma.pluginInstallation.update({
        where: { id: existing.id },
        data: {
          previousVersion:
            existing.installedVersion !== chosenVer.version
              ? existing.installedVersion
              : existing.previousVersion,
          installedVersion: chosenVer.version,
          backupSnapshotJson: JSON.stringify({
            version: existing.installedVersion,
            configJson: existing.configJson,
          }),
        },
      })
    : await prisma.pluginInstallation.create({
        data: {
          siteId,
          pluginSlug: params.pluginSlug,
          installedVersion: chosenVer.version,
          previousVersion: "",
          status: "INACTIVE",
          configJson: JSON.stringify(defaultConfig),
          approvedPermissionsJson: "[]",
          installedBy: params.actorEmail,
        },
      });

  await syncLegacyCmsPluginRow({
    pluginSlug: catalog.slug,
    name: catalog.name,
    description: catalog.description,
    category: catalog.category,
    version: chosenVer.version,
    author: catalog.developerName,
    isBuiltIn: catalog.isBuiltIn,
    enabled: installation.status === "ACTIVE",
    configJson: installation.configJson,
  });

  await logBuilderAudit({
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: existing ? "UPDATE" : "CREATE",
    entityType: "PLUGIN_INSTALL",
    entityId: installation.id,
    summary: `${existing ? "Updated" : "Installed"} "${catalog.name}" v${chosenVer.version} (inactive until activated)`,
  });

  return installation;
}

export async function activateInstalledPlugin(params: {
  pluginSlug: string;
  approvePermissions?: boolean;
  actorEmail: string;
  actorRole: string;
  siteId?: string;
}) {
  const siteId = params.siteId || DEFAULT_SITE_ID;
  const latestVer = await prisma.pluginVersion.findFirst({
    where: { pluginSlug: params.pluginSlug },
    orderBy: [{ createdAt: "desc" }],
  });
  if (latestVer && latestVer.compatibilityStatus === "WP_INCOMPATIBLE") {
    throw new Error(
      latestVer.compatibilityNotes ||
        "WordPress PHP plugins are incompatible with Studio Builder and cannot be installed or activated."
    );
  }

  const inst = await prisma.pluginInstallation.findUnique({
    where: { siteId_pluginSlug: { siteId, pluginSlug: params.pluginSlug } },
  });
  if (!inst) throw new Error("Plugin must be installed before activation.");

  const ver = await prisma.pluginVersion.findUnique({
    where: {
      pluginSlug_version: {
        pluginSlug: params.pluginSlug,
        version: inst.installedVersion,
      },
    },
  });
  if (!ver || ver.compatibilityStatus !== "COMPATIBLE") {
    throw new Error(
      ver?.compatibilityNotes ||
        "Incompatible or WordPress PHP plugin packages cannot be activated."
    );
  }

  const manifest = JSON.parse(ver.manifestJson) as StudioPluginManifest;
  const perms = (manifest.permissions || []) as PluginPermission[];
  const elevated = perms.filter((p) => PLUGIN_PERMISSION_INFO[p]?.risk === "elevated");
  const prevApproved = JSON.parse(inst.approvedPermissionsJson || "[]") as string[];
  const needsApproval = elevated.some((p) => !prevApproved.includes(p));
  if (needsApproval && !params.approvePermissions) {
    return {
      requiresPermissionApproval: true,
      elevatedPermissions: elevated.map((p) => ({
        key: p,
        ...PLUGIN_PERMISSION_INFO[p],
      })),
    };
  }

  // Verify declared dependencies are active
  for (const dep of manifest.dependencies || []) {
    const depInst = await prisma.pluginInstallation.findUnique({
      where: { siteId_pluginSlug: { siteId, pluginSlug: dep.slug } },
    });
    if (!depInst || depInst.status !== "ACTIVE") {
      throw new Error(
        `Required dependency "${dep.slug}" is not active. Install and activate "${dep.slug}" first.`
      );
    }
    if (dep.minVersion && compareSemver(depInst.installedVersion, dep.minVersion) < 0) {
      throw new Error(
        `Dependency "${dep.slug}" v${depInst.installedVersion} is older than required v${dep.minVersion}.`
      );
    }
  }

  // Register extension items cleanly
  await prisma.pluginExtensionItem.deleteMany({
    where: { siteId, pluginSlug: params.pluginSlug },
  });
  const extRows = buildExtensionsFromManifest(siteId, manifest);
  if (extRows.length > 0) {
    await prisma.pluginExtensionItem.createMany({ data: extRows });
  }

  const updated = await prisma.pluginInstallation.update({
    where: { id: inst.id },
    data: {
      status: "ACTIVE",
      approvedPermissionsJson: JSON.stringify(perms),
      activatedAt: new Date(),
    },
  });

  const catalog = await prisma.marketplacePlugin.findUnique({
    where: { slug: params.pluginSlug },
  });
  await syncLegacyCmsPluginRow({
    pluginSlug: params.pluginSlug,
    name: catalog?.name || manifest.name,
    description: catalog?.description || manifest.description,
    category: catalog?.category || manifest.category,
    version: inst.installedVersion,
    author: catalog?.developerName || manifest.author,
    isBuiltIn: Boolean(catalog?.isBuiltIn),
    enabled: true,
    configJson: updated.configJson,
  });

  await logBuilderAudit({
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: "PUBLISH",
    entityType: "PLUGIN_ACTIVATE",
    entityId: updated.id,
    summary: `Activated "${manifest.name}" v${inst.installedVersion} (${extRows.length} extensions registered)`,
  });

  return { requiresPermissionApproval: false, installation: updated };
}

export async function deactivateInstalledPlugin(params: {
  pluginSlug: string;
  actorEmail: string;
  actorRole: string;
  siteId?: string;
}) {
  const siteId = params.siteId || DEFAULT_SITE_ID;
  const inst = await prisma.pluginInstallation.findUnique({
    where: { siteId_pluginSlug: { siteId, pluginSlug: params.pluginSlug } },
  });
  if (!inst) throw new Error("Plugin installation not found.");

  // Deactivate runtime extensions without removing page content nodes
  await prisma.pluginExtensionItem.deleteMany({
    where: { siteId, pluginSlug: params.pluginSlug },
  });

  const updated = await prisma.pluginInstallation.update({
    where: { id: inst.id },
    data: { status: "INACTIVE" },
  });

  await prisma.cmsPlugin
    .updateMany({
      where: { slug: params.pluginSlug },
      data: { enabled: false },
    })
    .catch(() => undefined);

  await logBuilderAudit({
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: "UNPUBLISH",
    entityType: "PLUGIN_DEACTIVATE",
    entityId: updated.id,
    summary: `Deactivated plugin "${params.pluginSlug}" (page configs safely preserved)`,
  });

  return updated;
}

export async function rollbackInstalledPlugin(params: {
  pluginSlug: string;
  actorEmail: string;
  actorRole: string;
  siteId?: string;
}) {
  const siteId = params.siteId || DEFAULT_SITE_ID;
  const inst = await prisma.pluginInstallation.findUnique({
    where: { siteId_pluginSlug: { siteId, pluginSlug: params.pluginSlug } },
  });
  if (!inst || !inst.previousVersion) {
    throw new Error("No previous plugin version snapshot available for rollback.");
  }

  const prevVer = await prisma.pluginVersion.findUnique({
    where: {
      pluginSlug_version: {
        pluginSlug: params.pluginSlug,
        version: inst.previousVersion,
      },
    },
  });
  if (!prevVer || prevVer.compatibilityStatus !== "COMPATIBLE") {
    throw new Error("Previous plugin version archive could not be restored.");
  }

  const updated = await prisma.pluginInstallation.update({
    where: { id: inst.id },
    data: {
      installedVersion: prevVer.version,
      previousVersion: inst.installedVersion,
    },
  });

  if (updated.status === "ACTIVE") {
    const manifest = JSON.parse(prevVer.manifestJson) as StudioPluginManifest;
    await prisma.pluginExtensionItem.deleteMany({
      where: { siteId, pluginSlug: params.pluginSlug },
    });
    const extRows = buildExtensionsFromManifest(siteId, manifest);
    if (extRows.length > 0) {
      await prisma.pluginExtensionItem.createMany({ data: extRows });
    }
  }

  await logBuilderAudit({
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: "RESTORE",
    entityType: "PLUGIN_ROLLBACK",
    entityId: updated.id,
    summary: `Rolled back "${params.pluginSlug}" from v${inst.installedVersion} -> v${prevVer.version}`,
  });

  return updated;
}

export async function uninstallInstalledPlugin(params: {
  pluginSlug: string;
  preserveData: boolean;
  actorEmail: string;
  actorRole: string;
  siteId?: string;
}) {
  const siteId = params.siteId || DEFAULT_SITE_ID;
  const catalog = await prisma.marketplacePlugin.findUnique({
    where: { slug: params.pluginSlug },
  });
  if (catalog?.isBuiltIn) {
    throw new Error("Built-in platform plugins cannot be uninstalled; deactivate instead.");
  }

  await prisma.pluginExtensionItem.deleteMany({
    where: { siteId, pluginSlug: params.pluginSlug },
  });
  await prisma.pluginInstallation.deleteMany({
    where: { siteId, pluginSlug: params.pluginSlug },
  });

  if (!params.preserveData) {
    await prisma.cmsPlugin.deleteMany({ where: { slug: params.pluginSlug } });
  } else {
    await prisma.cmsPlugin.updateMany({
      where: { slug: params.pluginSlug },
      data: { enabled: false },
    });
  }

  await logBuilderAudit({
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: "DELETE",
    entityType: "PLUGIN_UNINSTALL",
    entityId: params.pluginSlug,
    summary: `Uninstalled "${params.pluginSlug}" (preserveData=${params.preserveData})`,
  });
}

export async function getActivePluginRuntimeData(siteId = DEFAULT_SITE_ID): Promise<{
  registeredWidgets: RegisteredRuntimeWidget[];
  frontendCssBlocks: string[];
  frontendJsBlocks: string[];
  motionPresets: Array<{ id: string; label: string; cssKeyframes: string; animationValue: string }>;
  activePluginSlugs: string[];
}> {
  if (!process.env.DATABASE_URL) {
    return {
      registeredWidgets: [],
      frontendCssBlocks: [],
      frontendJsBlocks: [],
      motionPresets: [],
      activePluginSlugs: [],
    };
  }

  try {
    await ensurePluginEcosystemSeeded(siteId);
    const [installations, extensions, versions] = await Promise.all([
      prisma.pluginInstallation.findMany({ where: { siteId, status: "ACTIVE" } }),
      prisma.pluginExtensionItem.findMany({ where: { siteId, enabled: true } }),
      prisma.pluginVersion.findMany(),
    ]);

    const registeredWidgets = extractRegisteredWidgets(extensions, installations, versions);
    const activeSlugs = new Set(installations.map((i) => i.pluginSlug));

    const frontendCssBlocks: string[] = [];
    const frontendJsBlocks: string[] = [];
    const motionPresets: Array<{
      id: string;
      label: string;
      cssKeyframes: string;
      animationValue: string;
    }> = [];

    for (const ext of extensions) {
      if (!activeSlugs.has(ext.pluginSlug)) continue;
      if (ext.kind === "STYLE") {
        const p = JSON.parse(ext.payloadJson || "{}");
        if (p.css) frontendCssBlocks.push(String(p.css));
      } else if (ext.kind === "SCRIPT") {
        const p = JSON.parse(ext.payloadJson || "{}");
        if (p.js) frontendJsBlocks.push(String(p.js));
      } else if (ext.kind === "MOTION_PRESET") {
        const p = JSON.parse(ext.payloadJson || "{}");
        if (p.id && p.cssKeyframes) {
          motionPresets.push(p);
          frontendCssBlocks.push(String(p.cssKeyframes));
        }
      }
    }

    return {
      registeredWidgets,
      frontendCssBlocks,
      frontendJsBlocks,
      motionPresets,
      activePluginSlugs: Array.from(activeSlugs),
    };
  } catch {
    return {
      registeredWidgets: [],
      frontendCssBlocks: [],
      frontendJsBlocks: [],
      motionPresets: [],
      activePluginSlugs: [],
    };
  }
}

export async function getFullPluginsWorkspaceState(siteId = DEFAULT_SITE_ID) {
  await ensurePluginEcosystemSeeded(siteId);
  const [catalog, versions, installations, extensions, legacyPlugins] = await Promise.all([
    prisma.marketplacePlugin.findMany({ orderBy: [{ isFeatured: "desc" }, { name: "asc" }] }),
    prisma.pluginVersion.findMany({ orderBy: [{ createdAt: "desc" }] }),
    prisma.pluginInstallation.findMany({ where: { siteId } }),
    prisma.pluginExtensionItem.findMany({ where: { siteId, enabled: true } }),
    prisma.cmsPlugin.findMany({ orderBy: [{ isBuiltIn: "desc" }, { createdAt: "asc" }] }),
  ]);

  return {
    catalog,
    versions,
    installations,
    extensions,
    legacyPlugins: legacyPlugins.map(sanitizePluginForClient),
  };
}
