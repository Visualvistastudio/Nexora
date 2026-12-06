import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";
import { slugify } from "@/lib/json";
import { buildDefaultDynamicTemplate } from "@/lib/studio/data-binding";

const fieldDefSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  type: z
    .enum(["text", "textarea", "image", "url", "boolean", "select", "list"])
    .default("text"),
  required: z.boolean().optional().default(false),
  options: z.array(z.string()).optional(),
});

const createTypeSchema = z.object({
  key: z.string().trim().optional().default(""),
  singularName: z.string().trim().min(2).max(80),
  pluralName: z.string().trim().min(2).max(80),
  description: z.string().trim().max(320).optional().default(""),
  icon: z.string().trim().max(40).optional().default("layers"),
  hasArchive: z.boolean().default(true),
  supportsVisualBuilder: z.boolean().default(true),
  fields: z.array(fieldDefSchema).optional().default([]),
});

const patchTypeSchema = z.object({
  id: z.string().min(1),
  singularName: z.string().trim().min(2).max(80).optional(),
  pluralName: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(320).optional(),
  icon: z.string().trim().max(40).optional(),
  hasArchive: z.boolean().optional(),
  supportsVisualBuilder: z.boolean().optional(),
  defaultTemplateId: z.string().optional(),
  fields: z.array(fieldDefSchema).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const types = await prisma.dynamicContentType.findMany({
      orderBy: [{ createdAt: "asc" }],
    });
    const counts = await prisma.dynamicContentEntry.groupBy({
      by: ["typeKey"],
      _count: { _all: true },
    });
    const countMap = new Map(counts.map((c) => [c.typeKey, c._count._all]));

    return NextResponse.json({
      dynamicTypes: types.map((t) => ({
        ...t,
        entryCount: countMap.get(t.key) || 0,
      })),
    });
  } catch (error) {
    console.error("Load dynamic content types error:", error);
    return handleAdminMutationError(error, "Failed to load dynamic content types.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("content_type:manage", {
    entityType: "DYNAMIC_TYPE",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid content type payload." },
      { status: 400 }
    );
  }

  const key = slugify(parsed.data.key || parsed.data.pluralName);
  if (key.length < 2) {
    return NextResponse.json(
      { error: "Content type key must be at least 2 valid characters." },
      { status: 400 }
    );
  }

  const defaultFields = parsed.data.fields.length
    ? parsed.data.fields
    : [
        { key: "subtitle", label: "Subtitle / Eyebrow", type: "text", required: false },
        { key: "body", label: "Body Copy", type: "textarea", required: false },
        { key: "ctaLabel", label: "CTA Label", type: "text", required: false },
        { key: "ctaHref", label: "CTA Link URL", type: "url", required: false },
      ];

  try {
    const tplSlug = `single-${key}-${Date.now().toString(36).slice(-4)}`;
    const defaultDoc = buildDefaultDynamicTemplate("CUSTOM_SINGLE");
    const docJson = JSON.stringify(defaultDoc);

    const tpl = await prisma.builderTemplate.create({
      data: {
        name: `${parsed.data.singularName} Single Template`,
        slug: tplSlug,
        type: "CUSTOM_SINGLE",
        isDefault: false,
        priority: 30,
        conditionsJson: JSON.stringify([
          { id: `cond-${key}`, mode: "INCLUDE", target: "PAGE", value: `/collections/${key}` },
        ]),
        draftConfigJson: docJson,
        publishedConfigJson: docJson,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    const created = await prisma.dynamicContentType.create({
      data: {
        key,
        singularName: parsed.data.singularName,
        pluralName: parsed.data.pluralName,
        description: parsed.data.description,
        icon: parsed.data.icon,
        hasArchive: parsed.data.hasArchive,
        archiveSlug: `/collections/${key}`,
        singleSlugPrefix: `/collections/${key}`,
        supportsVisualBuilder: parsed.data.supportsVisualBuilder,
        fieldsSchemaJson: JSON.stringify(defaultFields),
        defaultTemplateId: tpl.id,
        isSystem: false,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "CREATE",
      entityType: "DYNAMIC_TYPE",
      entityId: created.id,
      summary: `Created Custom Content Type "${created.pluralName}" (/collections/${created.key})`,
    });

    return NextResponse.json({ dynamicType: created, template: tpl }, { status: 201 });
  } catch (error) {
    console.error("Create dynamic content type error:", error);
    return handleAdminMutationError(error, "Failed to create dynamic content type.");
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("content_type:manage", {
    entityType: "DYNAMIC_TYPE",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = patchTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.dynamicContentType.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Dynamic content type not found." },
        { status: 404 }
      );
    }

    const updated = await prisma.dynamicContentType.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.singularName !== undefined
          ? { singularName: parsed.data.singularName }
          : {}),
        ...(parsed.data.pluralName !== undefined
          ? { pluralName: parsed.data.pluralName }
          : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.icon !== undefined ? { icon: parsed.data.icon } : {}),
        ...(parsed.data.hasArchive !== undefined
          ? { hasArchive: parsed.data.hasArchive }
          : {}),
        ...(parsed.data.supportsVisualBuilder !== undefined
          ? { supportsVisualBuilder: parsed.data.supportsVisualBuilder }
          : {}),
        ...(parsed.data.defaultTemplateId !== undefined
          ? { defaultTemplateId: parsed.data.defaultTemplateId }
          : {}),
        ...(parsed.data.fields !== undefined
          ? { fieldsSchemaJson: JSON.stringify(parsed.data.fields) }
          : {}),
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "UPDATE",
      entityType: "DYNAMIC_TYPE",
      entityId: updated.id,
      summary: `Updated Custom Content Type "${updated.pluralName}"`,
    });

    return NextResponse.json({ dynamicType: updated });
  } catch (error) {
    console.error("Update dynamic content type error:", error);
    return handleAdminMutationError(error, "Failed to update dynamic content type.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("content_type:manage", {
    entityType: "DYNAMIC_TYPE",
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing content type id." }, { status: 400 });
  }

  try {
    const existing = await prisma.dynamicContentType.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Dynamic content type not found." },
        { status: 404 }
      );
    }
    if (existing.isSystem) {
      return NextResponse.json(
        { error: "System content types cannot be deleted." },
        { status: 400 }
      );
    }

    await prisma.contentRecordLayout.deleteMany({
      where: { contentType: existing.key },
    });
    await prisma.dynamicContentEntry.deleteMany({
      where: { typeKey: existing.key },
    });
    await prisma.dynamicContentType.delete({ where: { id: existing.id } });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "DELETE",
      entityType: "DYNAMIC_TYPE",
      entityId: existing.id,
      summary: `Deleted Custom Content Type "${existing.pluralName}"`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete dynamic content type error:", error);
    return handleAdminMutationError(error, "Failed to delete dynamic content type.");
  }
}
