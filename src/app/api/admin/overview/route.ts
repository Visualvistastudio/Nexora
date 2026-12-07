import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SOLUTIONS,
  DEFAULT_PROJECTS,
  DEFAULT_ARTICLES,
  DEFAULT_LEAD_MAGNETS,
  DEFAULT_FAQS,
} from "@/lib/default-data";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import {
  sanitizePluginForClient,
  getDefaultSafePlugins,
} from "@/lib/plugins";
import { getDefaultSystemCmsPages } from "@/lib/page-builder";
import { getPermissionsMap, hasPermission } from "@/lib/permissions";
import {
  getActivePluginRuntimeData,
  getFullPluginsWorkspaceState,
} from "@/lib/plugins-sdk/service";
import { DEFAULT_DESIGN_TOKENS } from "@/app/api/admin/design-tokens/route";
import {
  BUILT_IN_CONTENT_TYPES,
  WEBSITE_ROUTE_INVENTORY,
} from "@/lib/studio/universal-registry";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL not set");
    }
    await ensureDatabaseSeededIfEmpty();

    const [
      services,
      solutions,
      projects,
      testimonials,
      teamMembers,
      articles,
      leadMagnets,
      faqs,
      metrics,
      enquiries,
      settings,
      events,
      adminUsers,
      adminInvitations,
      pages,
      pluginRows,
      templates,
      menus,
      components,
      dynamicTypes,
      dynamicEntries,
      recordLayouts,
      auditLogs,
      marketplaceState,
      pluginRuntime,
      designTokenRow,
      popups,
    ] = await Promise.all([
      prisma.service.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }] }),
      prisma.solution.findMany({ orderBy: [{ displayOrder: "asc" }] }),
      prisma.project.findMany({ orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }] }),
      prisma.testimonial.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.teamMember.findMany({ orderBy: [{ displayOrder: "asc" }] }),
      prisma.article.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.leadMagnet.findMany({ orderBy: [{ createdAt: "asc" }] }),
      prisma.faqItem.findMany({ orderBy: [{ displayOrder: "asc" }] }),
      prisma.metric.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.enquiry.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.siteSettings.findUnique({ where: { id: "global" } }),
      prisma.analyticsEvent.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 250,
      }),
      prisma.adminUser.findMany({
        orderBy: [{ joinedAt: "asc" }],
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          invitedByEmail: true,
          joinedAt: true,
          lastLoginAt: true,
          createdAt: true,
        },
      }),
      prisma.adminInvitation.findMany({
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          invitedByEmail: true,
          invitedByName: true,
          expiresAt: true,
          acceptedAt: true,
          revokedAt: true,
          createdAt: true,
        },
      }),
      prisma.cmsPage.findMany({
        orderBy: [{ pageType: "desc" }, { createdAt: "asc" }],
      }),
      prisma.cmsPlugin.findMany({
        orderBy: [{ isBuiltIn: "desc" }, { createdAt: "asc" }],
      }),
      prisma.builderTemplate.findMany({
        orderBy: [{ type: "asc" }, { priority: "asc" }, { createdAt: "asc" }],
      }),
      prisma.navMenu.findMany({
        orderBy: [{ createdAt: "asc" }],
      }),
      prisma.builderComponent.findMany({
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.dynamicContentType.findMany({
        orderBy: [{ createdAt: "asc" }],
      }),
      prisma.dynamicContentEntry.findMany({
        orderBy: [{ updatedAt: "desc" }],
      }),
      prisma.contentRecordLayout.findMany({
        orderBy: [{ updatedAt: "desc" }],
      }),
      hasPermission(session.role, "audit:read")
        ? prisma.builderAuditLog.findMany({
            orderBy: [{ createdAt: "desc" }],
            take: 80,
          })
        : Promise.resolve([]),
      getFullPluginsWorkspaceState(),
      getActivePluginRuntimeData(),
      prisma.globalDesignToken.findUnique({ where: { id: "global" } }),
      prisma.builderPopup.findMany({ orderBy: [{ updatedAt: "desc" }] }),
    ]);

    const eventSummary = events.reduce<Record<string, number>>((acc, ev) => {
      acc[ev.eventName] = (acc[ev.eventName] || 0) + 1;
      return acc;
    }, {});

    return NextResponse.json({
      dbConnected: true,
      user: session,
      services,
      solutions,
      projects,
      testimonials,
      teamMembers,
      articles,
      leadMagnets,
      faqs,
      metrics,
      enquiries,
      adminUsers,
      adminInvitations,
      pages,
      plugins: pluginRows.map(sanitizePluginForClient),
      templates,
      menus,
      components,
      dynamicTypes,
      dynamicEntries,
      recordLayouts,
      auditLogs,
      marketplaceState,
      pluginRuntime,
      designTokens: designTokenRow
        ? {
            id: designTokenRow.id,
            colors: { ...DEFAULT_DESIGN_TOKENS.colors, ...JSON.parse(designTokenRow.colorsJson || "{}") },
            typography: { ...DEFAULT_DESIGN_TOKENS.typography, ...JSON.parse(designTokenRow.typographyJson || "{}") },
            buttons: { ...DEFAULT_DESIGN_TOKENS.buttons, ...JSON.parse(designTokenRow.buttonsJson || "{}") },
            radii: { ...DEFAULT_DESIGN_TOKENS.radii, ...JSON.parse(designTokenRow.radiiJson || "{}") },
            spacing: { ...DEFAULT_DESIGN_TOKENS.spacing, ...JSON.parse(designTokenRow.spacingJson || "{}") },
            customCss: designTokenRow.customCss,
            customJs: designTokenRow.customJs,
          }
        : { id: "global", ...DEFAULT_DESIGN_TOKENS, customCss: "", customJs: "" },
      popups,
      permissions: getPermissionsMap(session.role),
      routeInventory: WEBSITE_ROUTE_INVENTORY,
      builtInContentTypes: BUILT_IN_CONTENT_TYPES,
      settings,
      analytics: {
        totalEvents: events.length,
        summary: eventSummary,
        recent: events.slice(0, 20),
      },
    });
  } catch {
    return NextResponse.json({
      dbConnected: false,
      user: session,
      services: DEFAULT_SERVICES,
      solutions: DEFAULT_SOLUTIONS,
      projects: DEFAULT_PROJECTS,
      testimonials: [],
      teamMembers: [],
      articles: DEFAULT_ARTICLES,
      leadMagnets: DEFAULT_LEAD_MAGNETS,
      faqs: DEFAULT_FAQS,
      metrics: [],
      enquiries: [],
      adminUsers: [],
      adminInvitations: [],
      pages: getDefaultSystemCmsPages(),
      plugins: getDefaultSafePlugins(),
      templates: [],
      menus: [],
      components: [],
      dynamicTypes: [],
      dynamicEntries: [],
      recordLayouts: [],
      auditLogs: [],
      marketplaceState: null,
      pluginRuntime: {
        registeredWidgets: [],
        frontendCssBlocks: [],
        frontendJsBlocks: [],
        motionPresets: [],
        activePluginSlugs: [],
      },
      designTokens: { id: "global", ...DEFAULT_DESIGN_TOKENS, customCss: "", customJs: "" },
      popups: [],
      permissions: getPermissionsMap(session.role),
      routeInventory: WEBSITE_ROUTE_INVENTORY,
      builtInContentTypes: BUILT_IN_CONTENT_TYPES,
      settings: {
        ...DEFAULT_SITE_SETTINGS,
        socialLinks: JSON.stringify(DEFAULT_SITE_SETTINGS.socialLinks),
        budgetOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.budgetOptions),
        timelineOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.timelineOptions),
      },
      analytics: {
        totalEvents: 0,
        summary: {},
        recent: [],
      },
    });
  }
}
