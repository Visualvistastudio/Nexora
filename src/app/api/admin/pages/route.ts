import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { slugify } from "@/lib/json";
import {
  authorizeAdminAction,
  hasConcurrentConflict,
  hasPermission,
  logBuilderAudit,
} from "@/lib/permissions";
import {
  RESERVED_PAGE_SLUGS,
  createStarterPageSections,
  type BuilderSection,
} from "@/lib/page-builder";
import {
  parseStudioDocumentJson,
  resolveStudioDocument,
  v1SectionsToStudioDocument,
} from "@/lib/studio/convert";
import { createFullStudioDocumentForSystemPage } from "@/lib/studio/system-templates";

const createPageSchema = z.object({
  title: z.string().trim().min(2, "Page title is required.").max(120),
  slug: z.string().trim().optional().default(""),
  duplicateFromId: z.string().trim().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  showInNav: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().default(""),
  seoDescription: z.string().trim().max(320).optional().default(""),
  useStarterTemplate: z.boolean().default(true),
});

const patchPageSchema = z.object({
  id: z.string().min(1),
  action: z
    .enum(["save-draft", "publish", "unpublish", "restore-default"])
    .optional(),
  createRevision: z.boolean().optional(),
  revisionLabel: z.string().trim().max(120).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().optional(),
  renderMode: z
    .enum(["DEFAULT", "BUILDER_APPEND", "BUILDER_FULL"])
    .optional(),
  elements: z.array(z.unknown()).optional(),
  draftDocument: z
    .object({
      version: z.literal(2),
      root: z.array(z.unknown()),
      pageSettings: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
  pageCss: z.string().max(40000).optional(),
  showInNav: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  headerTemplateId: z.string().nullable().optional(),
  footerTemplateId: z.string().nullable().optional(),
  pageRole: z.string().trim().max(60).optional(),
  contentTypeKey: z.string().trim().max(60).optional(),
  expectedUpdatedAt: z.string().optional(),
  forceOverwrite: z.boolean().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const pages = await prisma.cmsPage.findMany({
      orderBy: [{ pageType: "desc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ pages });
  } catch (error) {
    console.error("Load CMS pages error:", error);
    return handleAdminMutationError(error, "Failed to load pages.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("page:edit", { entityType: "PAGE" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = createPageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid page details." },
      { status: 400 }
    );
  }

  const normalizedSlug = slugify(parsed.data.slug || parsed.data.title);
  if (normalizedSlug.length < 2) {
    return NextResponse.json(
      { error: "Page slug must be at least 2 valid characters." },
      { status: 400 }
    );
  }
  if (RESERVED_PAGE_SLUGS.has(normalizedSlug)) {
    return NextResponse.json(
      {
        error:
          "That URL slug is reserved by a built-in website route. Choose another slug.",
      },
      { status: 400 }
    );
  }

  try {
    const starterSections = parsed.data.useStarterTemplate
      ? createStarterPageSections(parsed.data.title)
      : [];
    let elementsJson = JSON.stringify(starterSections);
    let draftDocumentJson = JSON.stringify(
      v1SectionsToStudioDocument(starterSections)
    );
    let pageCss = "";
    let seoTitle = parsed.data.seoTitle || `${parsed.data.title} | Nexora`;
    let seoDescription = parsed.data.seoDescription;

    if (parsed.data.duplicateFromId) {
      const source = await prisma.cmsPage.findUnique({
        where: { id: parsed.data.duplicateFromId },
      });
      if (source) {
        elementsJson = source.elementsJson;
        const resolved = resolveStudioDocument({
          draftDocumentJson: source.draftDocumentJson,
          publishedDocumentJson: source.publishedDocumentJson,
          elementsJson: source.elementsJson,
          preferPublished: false,
        });
        draftDocumentJson = JSON.stringify(resolved);
        pageCss = source.pageCss || "";
        if (!parsed.data.seoTitle && source.seoTitle) {
          seoTitle = `${parsed.data.title} | Nexora`;
        }
        if (!parsed.data.seoDescription && source.seoDescription) {
          seoDescription = source.seoDescription;
        }
      }
    }

    const isPublished = parsed.data.status === "PUBLISHED";
    const page = await prisma.cmsPage.create({
      data: {
        title: parsed.data.title,
        slug: normalizedSlug,
        routePath: `/${normalizedSlug}`,
        pageType: "CUSTOM",
        renderMode: "BUILDER_FULL",
        schemaVersion: 2,
        elementsJson,
        draftDocumentJson,
        publishedDocumentJson: isPublished ? draftDocumentJson : "",
        pageCss,
        showInNav: parsed.data.showInNav,
        status: parsed.data.status,
        seoTitle,
        seoDescription,
        publishedAt: isPublished ? new Date() : null,
      },
    });

    await prisma.builderRevision.create({
      data: {
        entityType: "PAGE",
        entityId: page.id,
        versionNumber: 1,
        label: isPublished ? "Initial published version" : "Initial draft",
        snapshotJson: draftDocumentJson,
        createdByEmail: session.email,
      },
    });

    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "CREATE",
      entityType: "PAGE",
      entityId: page.id,
      summary: `Created page "${page.title}" (${page.routePath})`,
    });

    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    console.error("Create CMS page error:", error);
    return handleAdminMutationError(error, "Failed to create page.");
  }
}

export async function PATCH(req: Request) {
  const preSession = await getAdminSession();
  if (!preSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchPageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid page update." },
      { status: 400 }
    );
  }

  const requiredAction =
    parsed.data.action === "publish" ? "page:publish" : "page:edit";
  const auth = await authorizeAdminAction(requiredAction, {
    entityType: "PAGE",
    entityId: parsed.data.id,
  });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  if (
    parsed.data.pageCss !== undefined &&
    !hasPermission(session.role, "code:edit")
  ) {
    return NextResponse.json(
      {
        error:
          "Permission denied: custom page CSS/code editing requires ADMIN or OWNER permissions.",
      },
      { status: 403 }
    );
  }

  try {
    const existing = await prisma.cmsPage.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }

    if (
      hasConcurrentConflict(
        parsed.data.expectedUpdatedAt,
        existing.updatedAt,
        parsed.data.forceOverwrite
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Concurrent modification detected: this page was modified in another tab or session.",
          conflict: true,
          latestRecord: existing,
        },
        { status: 409 }
      );
    }

    const updateData: Record<string, unknown> = {
      schemaVersion: 2,
      lastEditedBy: session.email,
    };
    if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
    if (parsed.data.pageCss !== undefined) updateData.pageCss = parsed.data.pageCss;
    if (parsed.data.headerTemplateId !== undefined) {
      updateData.headerTemplateId = parsed.data.headerTemplateId ?? "";
    }
    if (parsed.data.footerTemplateId !== undefined) {
      updateData.footerTemplateId = parsed.data.footerTemplateId ?? "";
    }
    if (parsed.data.pageRole !== undefined) {
      updateData.pageRole = parsed.data.pageRole;
    }
    if (parsed.data.contentTypeKey !== undefined) {
      updateData.contentTypeKey = parsed.data.contentTypeKey;
    }

    let latestDraftJson =
      parseStudioDocumentJson(existing.draftDocumentJson) !== null
        ? existing.draftDocumentJson
        : JSON.stringify(
            resolveStudioDocument({
              draftDocumentJson: existing.draftDocumentJson,
              publishedDocumentJson: existing.publishedDocumentJson,
              elementsJson: existing.elementsJson,
              preferPublished: false,
            })
          );

    if (parsed.data.action === "restore-default") {
      if (existing.pageType !== "SYSTEM") {
        return NextResponse.json(
          { error: "Only built-in website pages can restore default system sections." },
          { status: 400 }
        );
      }
      const fullDoc = createFullStudioDocumentForSystemPage(existing.slug);
      latestDraftJson = JSON.stringify(fullDoc);
      updateData.draftDocumentJson = latestDraftJson;
    } else if (parsed.data.draftDocument !== undefined) {
      latestDraftJson = JSON.stringify(parsed.data.draftDocument);
      updateData.draftDocumentJson = latestDraftJson;
    } else if (parsed.data.elements !== undefined) {
      updateData.elementsJson = JSON.stringify(parsed.data.elements);
      const upgraded = v1SectionsToStudioDocument(
        parsed.data.elements as BuilderSection[]
      );
      latestDraftJson = JSON.stringify(upgraded);
      updateData.draftDocumentJson = latestDraftJson;
      // Preserve immediate live updates for legacy elements payload unless saving draft-only
      if (parsed.data.action !== "save-draft") {
        updateData.publishedDocumentJson = latestDraftJson;
      }
    }

    if (parsed.data.action === "publish") {
      updateData.draftDocumentJson = latestDraftJson;
      updateData.publishedDocumentJson = latestDraftJson;
      updateData.status = "PUBLISHED";
      updateData.publishedAt = new Date();
    } else if (parsed.data.action === "unpublish") {
      updateData.status = "DRAFT";
    } else if (parsed.data.status !== undefined) {
      updateData.status = parsed.data.status;
      if (
        parsed.data.status === "PUBLISHED" &&
        !existing.publishedDocumentJson
      ) {
        updateData.publishedDocumentJson = latestDraftJson;
        updateData.publishedAt = new Date();
      }
    }

    if (parsed.data.seoTitle !== undefined) {
      updateData.seoTitle = parsed.data.seoTitle;
    }
    if (parsed.data.seoDescription !== undefined) {
      updateData.seoDescription = parsed.data.seoDescription;
    }

    if (existing.pageType === "SYSTEM") {
      if (parsed.data.renderMode !== undefined) {
        updateData.renderMode = parsed.data.renderMode;
      }
    } else {
      updateData.renderMode = "BUILDER_FULL";
      if (parsed.data.showInNav !== undefined) {
        updateData.showInNav = parsed.data.showInNav;
      }
      if (parsed.data.slug !== undefined) {
        const nextSlug = slugify(parsed.data.slug);
        if (nextSlug.length < 2) {
          return NextResponse.json(
            { error: "Slug must be at least 2 valid characters." },
            { status: 400 }
          );
        }
        if (RESERVED_PAGE_SLUGS.has(nextSlug)) {
          return NextResponse.json(
            { error: "That URL slug is reserved by a built-in page." },
            { status: 400 }
          );
        }
        updateData.slug = nextSlug;
        updateData.routePath = `/${nextSlug}`;
      }
    }

    const page = await prisma.cmsPage.update({
      where: { id: existing.id },
      data: updateData,
    });

    if (
      parsed.data.action === "publish" ||
      parsed.data.action === "restore-default" ||
      parsed.data.createRevision
    ) {
      const latestRev = await prisma.builderRevision.findFirst({
        where: { entityType: "PAGE", entityId: existing.id },
        orderBy: [{ versionNumber: "desc" }],
        select: { versionNumber: true },
      });
      const nextVersion = (latestRev?.versionNumber || 0) + 1;
      await prisma.builderRevision.create({
        data: {
          entityType: "PAGE",
          entityId: existing.id,
          versionNumber: nextVersion,
          label:
            parsed.data.revisionLabel ||
            (parsed.data.action === "publish"
              ? `Published v${nextVersion}`
              : parsed.data.action === "restore-default"
                ? `Restored full website content v${nextVersion}`
                : `Saved draft v${nextVersion}`),
          snapshotJson: latestDraftJson,
          createdByEmail: session.email,
        },
      });
    }

    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action:
        parsed.data.action === "publish"
          ? "PUBLISH"
          : parsed.data.action === "unpublish"
            ? "UNPUBLISH"
            : "UPDATE",
      entityType: "PAGE",
      entityId: page.id,
      summary: `${parsed.data.action || "Updated"} page "${page.title}" (${page.routePath})`,
    });

    return NextResponse.json({ page });
  } catch (error) {
    console.error("Update CMS page error:", error);
    return handleAdminMutationError(error, "Failed to save page changes.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("page:delete", { entityType: "PAGE" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing page id." }, { status: 400 });
  }

  try {
    const existing = await prisma.cmsPage.findUnique({
      where: { id },
      select: { id: true, pageType: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }
    if (existing.pageType === "SYSTEM") {
      return NextResponse.json(
        {
          error:
            "Built-in website pages cannot be deleted. Switch Render Mode to DEFAULT to restore original layout.",
        },
        { status: 400 }
      );
    }

    await prisma.builderRevision.deleteMany({
      where: { entityType: "PAGE", entityId: id },
    });
    await prisma.cmsPage.delete({ where: { id } });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "DELETE",
      entityType: "PAGE",
      entityId: id,
      summary: `Deleted custom page (${id})`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete CMS page error:", error);
    return handleAdminMutationError(error, "Failed to delete page.");
  }
}
