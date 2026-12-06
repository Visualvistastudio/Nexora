import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { getPermissionsMap, normalizeRole } from "@/lib/permissions";
import { WEBSITE_ROUTE_INVENTORY } from "@/lib/studio/universal-registry";

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawPath = (searchParams.get("path") || "/").split("?")[0] || "/";
  const normalizedPath =
    rawPath.length > 1 && rawPath.endsWith("/")
      ? rawPath.slice(0, -1)
      : rawPath;

  const permissions = getPermissionsMap(session.role);
  const user = {
    email: session.email,
    name: session.name,
    role: normalizeRole(session.role),
  };

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      path: normalizedPath,
      user,
      permissions,
      page: null,
      headerTemplate: null,
      footerTemplate: null,
      dynamicTemplate: null,
      activeRecord: null,
      is404: false,
      editTargets: {
        dashboardUrl: "/admin?tab=pages",
        editPageUrl: `/admin?tab=pages`,
        editHeaderUrl: `/admin?tab=pages&studioSubTab=theme`,
        editFooterUrl: `/admin?tab=pages&studioSubTab=theme`,
        editTemplateUrl: null,
        editContentUrl: null,
      },
      routeInventory: WEBSITE_ROUTE_INVENTORY,
    });
  }

  try {
    await ensureDatabaseSeededIfEmpty();

    const segments = normalizedPath.split("/").filter(Boolean);
    let pageSlug = segments.length === 0 ? "home" : segments[0];
    if (normalizedPath === "/solutions/ecommerce-growth") {
      pageSlug = "solutions-ecommerce-growth";
    } else if (normalizedPath === "/solutions/business-growth") {
      pageSlug = "solutions-business-growth";
    } else if (normalizedPath === "/search") {
      pageSlug = "search";
    }

    // Dynamic single routes use a content record + dynamic template rather than a standalone static page slug
    let dynamicTemplateType: string | null = null;
    let activeRecord: {
      contentType: string;
      resource: string;
      id: string;
      slug: string;
      title: string;
      updatedAt: string;
      hasCustomVisualLayout: boolean;
    } | null = null;

    if (segments[0] === "services" && segments.length === 2) {
      dynamicTemplateType = "SINGLE_SERVICE";
      const rec = await prisma.service.findUnique({
        where: { slug: segments[1] },
      });
      if (rec) {
        const customLayout = await prisma.contentRecordLayout.findUnique({
          where: {
            contentType_recordId: {
              contentType: "services",
              recordId: rec.id,
            },
          },
          select: { id: true, useCustomLayout: true },
        });
        activeRecord = {
          contentType: "services",
          resource: "services",
          id: rec.id,
          slug: rec.slug,
          title: rec.name,
          updatedAt: rec.updatedAt.toISOString(),
          hasCustomVisualLayout: Boolean(customLayout?.useCustomLayout),
        };
      }
    } else if (segments[0] === "work" && segments.length === 2) {
      dynamicTemplateType = "SINGLE_PROJECT";
      const rec = await prisma.project.findUnique({
        where: { slug: segments[1] },
      });
      if (rec) {
        const customLayout = await prisma.contentRecordLayout.findUnique({
          where: {
            contentType_recordId: {
              contentType: "projects",
              recordId: rec.id,
            },
          },
          select: { id: true, useCustomLayout: true },
        });
        activeRecord = {
          contentType: "projects",
          resource: "projects",
          id: rec.id,
          slug: rec.slug,
          title: rec.name,
          updatedAt: rec.updatedAt.toISOString(),
          hasCustomVisualLayout: Boolean(customLayout?.useCustomLayout),
        };
      }
    } else if (segments[0] === "insights" && segments.length === 2) {
      dynamicTemplateType = "SINGLE_POST";
      const rec = await prisma.article.findUnique({
        where: { slug: segments[1] },
      });
      if (rec) {
        const customLayout = await prisma.contentRecordLayout.findUnique({
          where: {
            contentType_recordId: {
              contentType: "articles",
              recordId: rec.id,
            },
          },
          select: { id: true, useCustomLayout: true },
        });
        activeRecord = {
          contentType: "articles",
          resource: "articles",
          id: rec.id,
          slug: rec.slug,
          title: rec.title,
          updatedAt: rec.updatedAt.toISOString(),
          hasCustomVisualLayout: Boolean(customLayout?.useCustomLayout),
        };
      }
    } else if (
      normalizedPath === "/solutions/ecommerce-growth" ||
      normalizedPath === "/solutions/business-growth"
    ) {
      dynamicTemplateType = "SINGLE_SOLUTION";
      const solSlug =
        normalizedPath === "/solutions/ecommerce-growth"
          ? "ecommerce-growth"
          : "business-growth";
      const rec = await prisma.solution.findUnique({
        where: { slug: solSlug },
      });
      if (rec) {
        const customLayout = await prisma.contentRecordLayout.findUnique({
          where: {
            contentType_recordId: {
              contentType: "solutions",
              recordId: rec.id,
            },
          },
          select: { id: true, useCustomLayout: true },
        });
        activeRecord = {
          contentType: "solutions",
          resource: "solutions",
          id: rec.id,
          slug: rec.slug,
          title: rec.name,
          updatedAt: rec.updatedAt.toISOString(),
          hasCustomVisualLayout: Boolean(customLayout?.useCustomLayout),
        };
      }
    } else if (segments[0] === "collections" && segments.length === 3) {
      dynamicTemplateType = "CUSTOM_SINGLE";
      const entry = await prisma.dynamicContentEntry.findUnique({
        where: {
          typeKey_slug: {
            typeKey: segments[1],
            slug: segments[2],
          },
        },
      });
      if (entry) {
        const customLayout = await prisma.contentRecordLayout.findUnique({
          where: {
            contentType_recordId: {
              contentType: segments[1],
              recordId: entry.id,
            },
          },
          select: { id: true, useCustomLayout: true },
        });
        activeRecord = {
          contentType: segments[1],
          resource: `custom:${segments[1]}`,
          id: entry.id,
          slug: entry.slug,
          title: entry.title,
          updatedAt: entry.updatedAt.toISOString(),
          hasCustomVisualLayout: Boolean(customLayout?.useCustomLayout),
        };
      }
    }

    const page =
      segments.length <= 1 ||
      pageSlug === "solutions-ecommerce-growth" ||
      pageSlug === "solutions-business-growth"
        ? await prisma.cmsPage.findUnique({
            where: { slug: pageSlug },
            select: {
              id: true,
              slug: true,
              title: true,
              status: true,
              renderMode: true,
              pageType: true,
              headerTemplateId: true,
              footerTemplateId: true,
              updatedAt: true,
            },
          })
        : null;

    const isKnownCollectionRoute =
      (segments[0] === "collections" && segments.length === 2) ||
      Boolean(activeRecord);
    const is404 =
      normalizedPath === "/404" ||
      (!page && !isKnownCollectionRoute && segments.length > 0);

    if (is404) {
      dynamicTemplateType = "ERROR_404";
    }

    const templates = await prisma.builderTemplate.findMany({
      orderBy: [{ status: "desc" }, { isDefault: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        status: true,
        isDefault: true,
        updatedAt: true,
      },
    });

    const headerTemplate =
      (page?.headerTemplateId
        ? templates.find((t) => t.id === page.headerTemplateId)
        : undefined) ||
      templates.find((t) => t.type === "HEADER" && t.status === "PUBLISHED") ||
      templates.find((t) => t.type === "HEADER") ||
      null;

    const footerTemplate =
      (page?.footerTemplateId
        ? templates.find((t) => t.id === page.footerTemplateId)
        : undefined) ||
      templates.find((t) => t.type === "FOOTER" && t.status === "PUBLISHED") ||
      templates.find((t) => t.type === "FOOTER") ||
      null;

    const dynamicTemplate = dynamicTemplateType
      ? templates.find(
          (t) => t.type === dynamicTemplateType && t.status === "PUBLISHED"
        ) ||
        templates.find((t) => t.type === dynamicTemplateType) ||
        null
      : null;

    let editPageUrl = "/admin?tab=pages";
    if (page) {
      editPageUrl = `/admin?tab=pages&editPageSlug=${encodeURIComponent(page.slug)}`;
    } else if (activeRecord) {
      editPageUrl = `/admin?tab=pages&editRecordType=${encodeURIComponent(activeRecord.contentType)}&editRecordId=${encodeURIComponent(activeRecord.id)}`;
    } else if (dynamicTemplate) {
      editPageUrl = `/admin?tab=pages&studioSubTab=dynamic-templates&editTemplateId=${encodeURIComponent(dynamicTemplate.id)}`;
    }

    const editContentUrl = activeRecord
      ? activeRecord.resource.startsWith("custom:")
        ? `/admin?tab=pages&studioSubTab=custom-types&typeKey=${encodeURIComponent(activeRecord.contentType)}&editEntryId=${encodeURIComponent(activeRecord.id)}`
        : `/admin?tab=content&resource=${encodeURIComponent(activeRecord.resource)}&editRecordId=${encodeURIComponent(activeRecord.id)}`
      : page?.slug === "about"
        ? `/admin?tab=content&resource=team`
        : page?.slug === "testimonials"
          ? `/admin?tab=content&resource=testimonials`
          : page?.slug === "services"
            ? `/admin?tab=content&resource=services`
            : page?.slug === "work"
              ? `/admin?tab=content&resource=projects`
              : page?.slug === "insights"
                ? `/admin?tab=content&resource=articles`
                : null;

    return NextResponse.json({
      path: normalizedPath,
      user,
      permissions,
      page: page
        ? {
            id: page.id,
            slug: page.slug,
            title: page.title,
            status: page.status,
            renderMode: page.renderMode,
            pageType: page.pageType,
            updatedAt: page.updatedAt.toISOString(),
          }
        : null,
      headerTemplate: headerTemplate
        ? {
            id: headerTemplate.id,
            name: headerTemplate.name,
            slug: headerTemplate.slug,
            type: headerTemplate.type,
            status: headerTemplate.status,
            isGlobal: true,
          }
        : null,
      footerTemplate: footerTemplate
        ? {
            id: footerTemplate.id,
            name: footerTemplate.name,
            slug: footerTemplate.slug,
            type: footerTemplate.type,
            status: footerTemplate.status,
            isGlobal: true,
          }
        : null,
      dynamicTemplate: dynamicTemplate
        ? {
            id: dynamicTemplate.id,
            name: dynamicTemplate.name,
            slug: dynamicTemplate.slug,
            type: dynamicTemplate.type,
            status: dynamicTemplate.status,
            isGlobal: true,
          }
        : null,
      activeRecord,
      is404,
      editTargets: {
        dashboardUrl: "/admin?tab=pages",
        editPageUrl,
        editHeaderUrl: headerTemplate
          ? `/admin?tab=pages&studioSubTab=theme&editTemplateId=${encodeURIComponent(headerTemplate.id)}`
          : `/admin?tab=pages&studioSubTab=theme`,
        editFooterUrl: footerTemplate
          ? `/admin?tab=pages&studioSubTab=theme&editTemplateId=${encodeURIComponent(footerTemplate.id)}`
          : `/admin?tab=pages&studioSubTab=theme`,
        editTemplateUrl: dynamicTemplate
          ? `/admin?tab=pages&studioSubTab=dynamic-templates&editTemplateId=${encodeURIComponent(dynamicTemplate.id)}`
          : null,
        editContentUrl,
      },
    });
  } catch (error) {
    console.error("Load admin route context error:", error);
    return NextResponse.json(
      { error: "Failed to resolve route editing context." },
      { status: 500 }
    );
  }
}
