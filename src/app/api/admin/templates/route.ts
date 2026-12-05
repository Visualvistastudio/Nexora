import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { slugify } from "@/lib/json";
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
} from "@/lib/studio/theme-defaults";

const createTemplateSchema = z.object({
  name: z.string().trim().min(2, "Template name is required.").max(120),
  slug: z.string().trim().optional().default(""),
  type: z.enum([
    "HEADER",
    "FOOTER",
    "SINGLE_POST",
    "ARCHIVE",
    "ERROR_404",
    "BANNER",
  ]),
  isDefault: z.boolean().default(false),
  priority: z.number().int().min(1).max(1000).default(20),
  conditions: z.array(z.unknown()).optional().default([]),
  config: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
});

const patchTemplateSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["save-draft", "publish", "unpublish"]).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  isDefault: z.boolean().optional(),
  priority: z.number().int().min(1).max(1000).optional(),
  conditions: z.array(z.unknown()).optional(),
  draftConfig: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const templates = await prisma.builderTemplate.findMany({
      orderBy: [{ type: "asc" }, { priority: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Load templates error:", error);
    return handleAdminMutationError(error, "Failed loading theme templates.");
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid template details." },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.slug || parsed.data.name) || "template";
  const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  try {
    const defaultConfig =
      parsed.data.config ||
      (parsed.data.type === "HEADER"
        ? DEFAULT_HEADER_CONFIG
        : parsed.data.type === "FOOTER"
        ? DEFAULT_FOOTER_CONFIG
        : {});
    const draftJson = JSON.stringify(defaultConfig);
    const isPub = parsed.data.status === "PUBLISHED";

    if (parsed.data.isDefault) {
      await prisma.builderTemplate.updateMany({
        where: { type: parsed.data.type, isDefault: true },
        data: { isDefault: false },
      });
    }

    const template = await prisma.builderTemplate.create({
      data: {
        name: parsed.data.name,
        slug: uniqueSlug,
        type: parsed.data.type,
        isDefault: parsed.data.isDefault,
        priority: parsed.data.priority,
        conditionsJson: JSON.stringify(parsed.data.conditions),
        draftConfigJson: draftJson,
        publishedConfigJson: isPub ? draftJson : "{}",
        status: parsed.data.status,
        publishedAt: isPub ? new Date() : null,
      },
    });

    await prisma.builderRevision.create({
      data: {
        entityType: parsed.data.type === "HEADER" || parsed.data.type === "FOOTER"
          ? parsed.data.type
          : "TEMPLATE",
        entityId: template.id,
        versionNumber: 1,
        label: isPub ? "Initial published template" : "Initial template draft",
        snapshotJson: draftJson,
        createdByEmail: session.email,
      },
    });

    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    console.error("Create template error:", error);
    return handleAdminMutationError(error, "Failed creating theme template.");
  }
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid template update." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.builderTemplate.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Template not found." }, { status: 404 });
    }

    if (parsed.data.isDefault) {
      await prisma.builderTemplate.updateMany({
        where: { type: existing.type, isDefault: true, NOT: { id: existing.id } },
        data: { isDefault: false },
      });
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.isDefault !== undefined) {
      updateData.isDefault = parsed.data.isDefault;
    }
    if (parsed.data.priority !== undefined) {
      updateData.priority = parsed.data.priority;
    }
    if (parsed.data.conditions !== undefined) {
      updateData.conditionsJson = JSON.stringify(parsed.data.conditions);
    }

    const nextDraftJson = parsed.data.draftConfig
      ? JSON.stringify(parsed.data.draftConfig)
      : existing.draftConfigJson;
    if (parsed.data.draftConfig) {
      updateData.draftConfigJson = nextDraftJson;
    }

    if (parsed.data.action === "publish") {
      updateData.draftConfigJson = nextDraftJson;
      updateData.publishedConfigJson = nextDraftJson;
      updateData.status = "PUBLISHED";
      updateData.publishedAt = new Date();
    } else if (parsed.data.action === "unpublish") {
      updateData.status = "DRAFT";
    } else if (parsed.data.status !== undefined) {
      updateData.status = parsed.data.status;
      if (parsed.data.status === "PUBLISHED") {
        updateData.publishedConfigJson = nextDraftJson;
        updateData.publishedAt = new Date();
      }
    }

    const template = await prisma.builderTemplate.update({
      where: { id: existing.id },
      data: updateData,
    });

    if (parsed.data.action === "publish") {
      const entityType =
        existing.type === "HEADER" || existing.type === "FOOTER"
          ? existing.type
          : "TEMPLATE";
      const latest = await prisma.builderRevision.findFirst({
        where: { entityType, entityId: existing.id },
        orderBy: [{ versionNumber: "desc" }],
        select: { versionNumber: true },
      });
      const v = (latest?.versionNumber || 0) + 1;
      await prisma.builderRevision.create({
        data: {
          entityType,
          entityId: existing.id,
          versionNumber: v,
          label: `Published v${v}`,
          snapshotJson: nextDraftJson,
          createdByEmail: session.email,
        },
      });
    }

    return NextResponse.json({ template });
  } catch (error) {
    console.error("Update template error:", error);
    return handleAdminMutationError(error, "Failed saving template.");
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing template id." }, { status: 400 });
  }

  try {
    const existing = await prisma.builderTemplate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Template not found." }, { status: 404 });
    }
    if (existing.isDefault) {
      return NextResponse.json(
        { error: "Cannot delete active default template. Set another template as default first." },
        { status: 400 }
      );
    }
    await prisma.builderTemplate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete template error:", error);
    return handleAdminMutationError(error, "Failed deleting template.");
  }
}
