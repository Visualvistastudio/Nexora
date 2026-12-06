import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import {
  authorizeAdminAction,
  hasConcurrentConflict,
  logBuilderAudit,
} from "@/lib/permissions";
import {
  buildDefaultDynamicTemplate,
  recordToFlatFields,
  type DynamicActiveRecord,
} from "@/lib/studio/data-binding";
import { resolveStudioDocument } from "@/lib/studio/convert";

const saveRecordLayoutSchema = z.object({
  contentType: z.string().min(1),
  recordId: z.string().min(1),
  action: z.enum(["save-draft", "publish", "reset-to-template"]).default("save-draft"),
  useCustomLayout: z.boolean().optional(),
  draftDocument: z
    .object({
      version: z.literal(2),
      root: z.array(z.unknown()),
      pageSettings: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
  pageCss: z.string().max(40000).optional(),
  expectedUpdatedAt: z.string().optional(),
  forceOverwrite: z.boolean().optional(),
});

async function loadAuthoritativeRecord(
  contentType: string,
  recordId: string
): Promise<DynamicActiveRecord | null> {
  if (contentType === "projects") {
    const r = await prisma.project.findUnique({ where: { id: recordId } });
    if (!r) return null;
    return {
      contentType,
      id: r.id,
      slug: r.slug,
      title: r.name,
      fields: recordToFlatFields(contentType, r as unknown as Record<string, unknown>),
    };
  }
  if (contentType === "services") {
    const r = await prisma.service.findUnique({ where: { id: recordId } });
    if (!r) return null;
    return {
      contentType,
      id: r.id,
      slug: r.slug,
      title: r.name,
      fields: recordToFlatFields(contentType, r as unknown as Record<string, unknown>),
    };
  }
  if (contentType === "solutions") {
    const r = await prisma.solution.findUnique({ where: { id: recordId } });
    if (!r) return null;
    return {
      contentType,
      id: r.id,
      slug: r.slug,
      title: r.name,
      fields: recordToFlatFields(contentType, r as unknown as Record<string, unknown>),
    };
  }
  if (contentType === "articles") {
    const r = await prisma.article.findUnique({ where: { id: recordId } });
    if (!r) return null;
    return {
      contentType,
      id: r.id,
      slug: r.slug,
      title: r.title,
      fields: recordToFlatFields(contentType, r as unknown as Record<string, unknown>),
    };
  }
  if (contentType === "testimonials") {
    const r = await prisma.testimonial.findUnique({ where: { id: recordId } });
    if (!r) return null;
    return {
      contentType,
      id: r.id,
      slug: r.id,
      title: r.customerName,
      fields: recordToFlatFields(contentType, r as unknown as Record<string, unknown>),
    };
  }
  if (contentType === "team") {
    const r = await prisma.teamMember.findUnique({ where: { id: recordId } });
    if (!r) return null;
    return {
      contentType,
      id: r.id,
      slug: r.id,
      title: r.name,
      fields: recordToFlatFields(contentType, r as unknown as Record<string, unknown>),
    };
  }
  const entry = await prisma.dynamicContentEntry.findUnique({
    where: { id: recordId },
  });
  if (!entry) return null;
  return {
    contentType,
    id: entry.id,
    slug: entry.slug,
    title: entry.title,
    fields: recordToFlatFields(contentType, entry as unknown as Record<string, unknown>),
  };
}

function getTemplateTypeForContentType(contentType: string): string {
  if (contentType === "projects") return "SINGLE_PROJECT";
  if (contentType === "services") return "SINGLE_SERVICE";
  if (contentType === "solutions") return "SINGLE_SOLUTION";
  if (contentType === "articles") return "SINGLE_POST";
  return "CUSTOM_SINGLE";
}

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const contentType = searchParams.get("contentType");
  const recordId = searchParams.get("recordId");
  if (!contentType || !recordId) {
    return NextResponse.json(
      { error: "contentType and recordId are required." },
      { status: 400 }
    );
  }

  try {
    const activeRecord = await loadAuthoritativeRecord(contentType, recordId);
    if (!activeRecord) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const existing = await prisma.contentRecordLayout.findUnique({
      where: { contentType_recordId: { contentType, recordId } },
    });

    if (existing) {
      return NextResponse.json({
        layout: existing,
        activeRecord,
        document: resolveStudioDocument({
          draftDocumentJson: existing.draftDocumentJson,
          publishedDocumentJson: existing.publishedDocumentJson,
          preferPublished: false,
        }),
      });
    }

    const tplType = getTemplateTypeForContentType(contentType);
    const tpl = await prisma.builderTemplate.findFirst({
      where: { type: tplType },
      orderBy: [{ status: "desc" }, { updatedAt: "desc" }],
    });

    const seedDoc = tpl?.draftConfigJson
      ? resolveStudioDocument({
          draftDocumentJson: tpl.draftConfigJson,
          preferPublished: false,
        })
      : buildDefaultDynamicTemplate(tplType);

    return NextResponse.json({
      layout: null,
      activeRecord,
      document: seedDoc,
    });
  } catch (error) {
    console.error("Load record layout error:", error);
    return handleAdminMutationError(error, "Failed to load record layout.");
  }
}

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = saveRecordLayoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid record layout payload." },
      { status: 400 }
    );
  }

  const actionNeeded =
    parsed.data.action === "publish" ? "content:publish" : "content:edit";
  const auth = await authorizeAdminAction(actionNeeded, {
    entityType: "RECORD_LAYOUT",
    entityId: `${parsed.data.contentType}:${parsed.data.recordId}`,
  });
  if (!auth.ok) return auth.response;

  try {
    const activeRecord = await loadAuthoritativeRecord(
      parsed.data.contentType,
      parsed.data.recordId
    );
    if (!activeRecord) {
      return NextResponse.json(
        { error: "Target content record does not exist." },
        { status: 404 }
      );
    }

    const existing = await prisma.contentRecordLayout.findUnique({
      where: {
        contentType_recordId: {
          contentType: parsed.data.contentType,
          recordId: parsed.data.recordId,
        },
      },
    });

    if (
      existing &&
      hasConcurrentConflict(
        parsed.data.expectedUpdatedAt,
        existing.updatedAt,
        parsed.data.forceOverwrite
      )
    ) {
      return NextResponse.json(
        {
          error: "This visual layout was edited concurrently elsewhere.",
          conflict: true,
          latestRecord: existing,
        },
        { status: 409 }
      );
    }

    if (parsed.data.action === "reset-to-template") {
      if (existing) {
        const reset = await prisma.contentRecordLayout.update({
          where: { id: existing.id },
          data: {
            useCustomLayout: false,
            updatedBy: auth.session.email,
          },
        });
        await logBuilderAudit({
          actorEmail: auth.session.email,
          actorRole: auth.session.role,
          action: "RESTORE",
          entityType: "RECORD_LAYOUT",
          entityId: reset.id,
          summary: `Reset "${activeRecord.title}" back to shared dynamic template`,
        });
        return NextResponse.json({ layout: reset });
      }
      return NextResponse.json({ layout: null });
    }

    const nextJson = parsed.data.draftDocument
      ? JSON.stringify(parsed.data.draftDocument)
      : existing?.draftDocumentJson ||
        JSON.stringify(
          buildDefaultDynamicTemplate(
            getTemplateTypeForContentType(parsed.data.contentType)
          )
        );

    const nextUseCustom =
      parsed.data.useCustomLayout !== undefined
        ? parsed.data.useCustomLayout
        : true;

    const layout = existing
      ? await prisma.contentRecordLayout.update({
          where: { id: existing.id },
          data: {
            useCustomLayout: nextUseCustom,
            draftDocumentJson: nextJson,
            ...(parsed.data.action === "publish"
              ? { publishedDocumentJson: nextJson }
              : {}),
            ...(parsed.data.pageCss !== undefined
              ? { pageCss: parsed.data.pageCss }
              : {}),
            updatedBy: auth.session.email,
          },
        })
      : await prisma.contentRecordLayout.create({
          data: {
            contentType: parsed.data.contentType,
            recordId: parsed.data.recordId,
            useCustomLayout: nextUseCustom,
            draftDocumentJson: nextJson,
            publishedDocumentJson:
              parsed.data.action === "publish" ? nextJson : "",
            pageCss: parsed.data.pageCss || "",
            updatedBy: auth.session.email,
          },
        });

    const latestRev = await prisma.builderRevision.findFirst({
      where: { entityType: "RECORD_LAYOUT", entityId: layout.id },
      orderBy: [{ versionNumber: "desc" }],
      select: { versionNumber: true },
    });
    const nextVersion = (latestRev?.versionNumber || 0) + 1;
    await prisma.builderRevision.create({
      data: {
        entityType: "RECORD_LAYOUT",
        entityId: layout.id,
        versionNumber: nextVersion,
        label:
          parsed.data.action === "publish"
            ? `Published Custom Record Layout v${nextVersion}`
            : `Saved Record Draft v${nextVersion}`,
        snapshotJson: nextJson,
        createdByEmail: auth.session.email,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: parsed.data.action === "publish" ? "PUBLISH" : "UPDATE",
      entityType: "RECORD_LAYOUT",
      entityId: layout.id,
      summary: `${parsed.data.action === "publish" ? "Published" : "Saved"} custom Studio layout for "${activeRecord.title}"`,
    });

    return NextResponse.json({ layout, activeRecord });
  } catch (error) {
    console.error("Save record layout error:", error);
    return handleAdminMutationError(error, "Failed to save record layout.");
  }
}

export async function POST(req: Request) {
  return PATCH(req);
}
