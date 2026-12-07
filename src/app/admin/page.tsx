import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession, type SessionPayload } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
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

export const dynamic = "force-dynamic";

async function loadAdminDashboardData(session: SessionPayload) {
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL not configured");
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
        orderBy: [{ displayOrder: "asc" }, { updatedAt: "desc" }],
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

    // Refresh lastLoginAt for returning cookie sessions if inactive for >15 minutes.
    const currentDbAdmin = adminUsers.find(
      (u) => u.email.toLowerCase() === session.email.toLowerCase()
    );
    let updatedLastLoginAt: Date | null = null;
    if (
      currentDbAdmin &&
      (!currentDbAdmin.lastLoginAt ||
        Date.now() - currentDbAdmin.lastLoginAt.getTime() > 15 * 60 * 1000)
    ) {
      updatedLastLoginAt = new Date();
      await prisma.adminUser
        .update({
          where: { id: currentDbAdmin.id },
          data: { lastLoginAt: updatedLastLoginAt },
        })
        .catch(() => undefined);
    }

    const eventSummary = events.reduce<Record<string, number>>((acc, ev) => {
      acc[ev.eventName] = (acc[ev.eventName] || 0) + 1;
      return acc;
    }, {});

    return {
      dbConnected: true,
      user: { email: session.email, name: session.name, role: session.role },
      services: JSON.parse(JSON.stringify(services)),
      solutions: JSON.parse(JSON.stringify(solutions)),
      projects: JSON.parse(JSON.stringify(projects)),
      testimonials: JSON.parse(JSON.stringify(testimonials)),
      teamMembers: JSON.parse(JSON.stringify(teamMembers)),
      articles: JSON.parse(JSON.stringify(articles)),
      leadMagnets: JSON.parse(JSON.stringify(leadMagnets)),
      faqs: JSON.parse(JSON.stringify(faqs)),
      metrics: JSON.parse(JSON.stringify(metrics)),
      enquiries: enquiries.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
      })),
      adminUsers: adminUsers.map((u) => {
        const effectiveLastLogin =
          updatedLastLoginAt && u.id === currentDbAdmin?.id
            ? updatedLastLoginAt
            : u.lastLoginAt;
        return {
          ...u,
          joinedAt: u.joinedAt.toISOString(),
          lastLoginAt: effectiveLastLogin
            ? effectiveLastLogin.toISOString()
            : null,
          createdAt: u.createdAt.toISOString(),
        };
      }),
      adminInvitations: adminInvitations.map((inv) => ({
        ...inv,
        expiresAt: inv.expiresAt.toISOString(),
        acceptedAt: inv.acceptedAt ? inv.acceptedAt.toISOString() : null,
        revokedAt: inv.revokedAt ? inv.revokedAt.toISOString() : null,
        createdAt: inv.createdAt.toISOString(),
      })),
      pages: pages.map((p) => ({
        ...p,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      plugins: pluginRows.map(sanitizePluginForClient),
      templates: templates.map((t) => ({
        ...t,
        publishedAt: t.publishedAt ? t.publishedAt.toISOString() : null,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
      menus: menus.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
      })),
      components: components.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
      dynamicTypes: dynamicTypes.map((dt) => ({
        ...dt,
        createdAt: dt.createdAt.toISOString(),
        updatedAt: dt.updatedAt.toISOString(),
      })),
      dynamicEntries: dynamicEntries.map((de) => ({
        ...de,
        publishedAt: de.publishedAt ? de.publishedAt.toISOString() : null,
        createdAt: de.createdAt.toISOString(),
        updatedAt: de.updatedAt.toISOString(),
      })),
      auditLogs: auditLogs.map((al) => ({
        ...al,
        createdAt: al.createdAt.toISOString(),
      })),
      marketplaceState: JSON.parse(JSON.stringify(marketplaceState)),
      pluginRuntime: JSON.parse(JSON.stringify(pluginRuntime)),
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
      popups: popups.map((pop) => ({
        ...pop,
        createdAt: pop.createdAt.toISOString(),
        updatedAt: pop.updatedAt.toISOString(),
      })),
      permissions: getPermissionsMap(session.role),
      settings: settings ? JSON.parse(JSON.stringify(settings)) : null,
      analytics: {
        totalEvents: events.length,
        summary: eventSummary,
        recent: events.slice(0, 20).map((e) => ({
          id: e.id,
          eventName: e.eventName,
          path: e.path,
          label: e.label,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    };
  } catch {
    return {
      dbConnected: false,
      user: { email: session.email, name: session.name, role: session.role },
      services: JSON.parse(JSON.stringify(DEFAULT_SERVICES)),
      solutions: JSON.parse(JSON.stringify(DEFAULT_SOLUTIONS)),
      projects: JSON.parse(JSON.stringify(DEFAULT_PROJECTS)),
      testimonials: [],
      teamMembers: [],
      articles: JSON.parse(JSON.stringify(DEFAULT_ARTICLES)),
      leadMagnets: JSON.parse(JSON.stringify(DEFAULT_LEAD_MAGNETS)),
      faqs: JSON.parse(JSON.stringify(DEFAULT_FAQS)),
      metrics: [],
      enquiries: [],
      adminUsers: [],
      adminInvitations: [],
      pages: JSON.parse(JSON.stringify(getDefaultSystemCmsPages())),
      plugins: getDefaultSafePlugins(),
      templates: [],
      menus: [],
      components: [],
      dynamicTypes: [],
      dynamicEntries: [],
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
      settings: JSON.parse(
        JSON.stringify({
          ...DEFAULT_SITE_SETTINGS,
          socialLinks: JSON.stringify(DEFAULT_SITE_SETTINGS.socialLinks),
          budgetOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.budgetOptions),
          timelineOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.timelineOptions),
        })
      ),
      analytics: {
        totalEvents: 0,
        summary: {},
        recent: [],
      },
    };
  }
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const sp = await searchParams;
  const pick = (k: string) => {
    const v = sp?.[k];
    return typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
  };

  const initialQuery = {
    tab: pick("tab"),
    resource: pick("resource"),
    studioSubTab: pick("studioSubTab"),
    editPageSlug: pick("editPageSlug"),
    editTemplateId: pick("editTemplateId"),
    editRecordType: pick("editRecordType"),
    editRecordId: pick("editRecordId"),
    typeKey: pick("typeKey"),
    editEntryId: pick("editEntryId"),
  };

  const initialData = await loadAdminDashboardData(session);
  return <AdminDashboardClient initialData={initialData} initialQuery={initialQuery} />;
}
