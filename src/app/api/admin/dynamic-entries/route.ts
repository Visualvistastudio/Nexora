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
import { slugify } from "@/lib/json";

const createEntrySchema = z.object({
  typeKey: z.string().trim().min(2),
  title: z.string().trim().min(2, "Title is required.").max(160),
  slug: z.string().trim().optional().default(""),
  summary: z.string().trim().max(1000).optional().default(""),
  featuredImage: z.string().trim().max(500).optional().default(""),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  displayOrder: z.number().int().min(0).max(999).default(0),
  data: z.record(z.string(), z.unknown()).optional().default({}),
  seoTitle: z.string().trim().max(160).optional().default(""),
  seoDescription: z.string().trim().max(320).optional().default(""),
});

const patchEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().optional(),
  summary: z.string().trim().max(1000).optional(),
  featuredImage: z.string().trim().max(500).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  displayOrder: z.number().int().min(0).max(999).optional(),
  useCustomLayout: z.boolean().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  expectedUpdatedAt: z.string().optional(),
  forceOverwrite: z.boolean().optional(),
});

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const typeKey = searchParams.get("typeKey");
  const id = searchParams.get("id");

  try {
    if (id) {
      const entry = await prisma.dynamicContentEntry.findUnique({ where: { id } });
      if (!entry) {
        return NextResponse.json({ error: "Entry not found." }, { status: 404 });
      }
      return NextResponse.json({ entry });
    }

    const entries = await prisma.dynamicContentEntry.findMany({
      where: typeKey ? { typeKey } : undefined,
      orderBy: [{ displayOrder: "asc" }, { updatedAt: "desc" }],
    });
    return NextResponse.json({ entries });
  } catch (error) {
    console.error("Load dynamic entries error:", error);
    return handleAdminMutationError(error, "Failed to load dynamic entries.");
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = createEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid entry payload." },
      { status: 400 }
    );
  }

  const action =
    parsed.data.status === "PUBLISHED" ? "content:publish" : "content:edit";
  const auth = await authorizeAdminAction(action, {
    entityType: `CUSTOM_ENTRY:${parsed.data.typeKey}`,
  });
  if (!auth.ok) return auth.response;

  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (slug.length < 2) {
    return NextResponse.json(
      { error: "Entry slug must contain at least 2 valid characters." },
      { status: 400 }
    );
  }

  try {
    const contentType = await prisma.dynamicContentType.findUnique({
      where: { key: parsed.data.typeKey },
      select: { key: true },
    });
    if (!contentType) {
      return NextResponse.json(
        { error: "Dynamic content type does not exist." },
        { status: 404 }
      );
    }

    const created = await prisma.dynamicContentEntry.create({
      data: {
        typeKey: parsed.data.typeKey,
        title: parsed.data.title,
        slug,
        summary: parsed.data.summary,
        featuredImage: parsed.data.featuredImage,
        status: parsed.data.status,
        displayOrder: parsed.data.displayOrder,
        dataJson: JSON.stringify(parsed.data.data),
        seoTitle: parsed.data.seoTitle,
        seoDescription: parsed.data.seoDescription,
        publishedAt: parsed.data.status === "PUBLISHED" ? new Date() : null,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: parsed.data.status === "PUBLISHED" ? "PUBLISH" : "CREATE",
      entityType: `CUSTOM_ENTRY:${created.typeKey}`,
      entityId: created.id,
      summary: `Created "${created.title}" in ${created.typeKey}`,
    });

    return NextResponse.json({ entry: created }, { status: 201 });
  } catch (error) {
    console.error("Create dynamic entry error:", error);
    return handleAdminMutationError(error, "Failed to create entry.");
  }
}

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = patchEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid entry update." },
      { status: 400 }
    );
  }

  const action =
    parsed.data.status === "PUBLISHED" ? "content:publish" : "content:edit";
  const auth = await authorizeAdminAction(action, {
    entityType: "CUSTOM_ENTRY",
    entityId: parsed.data.id,
  });
  if (!auth.ok) return auth.response;

  try {
    const existing = await prisma.dynamicContentEntry.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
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
            "Concurrent modification detected: this entry was updated elsewhere since you opened it.",
          conflict: true,
          latestRecord: existing,
        },
        { status: 409 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
    if (parsed.data.slug !== undefined) updateData.slug = slugify(parsed.data.slug);
    if (parsed.data.summary !== undefined) updateData.summary = parsed.data.summary;
    if (parsed.data.featuredImage !== undefined) {
      updateData.featuredImage = parsed.data.featuredImage;
    }
    if (parsed.data.status !== undefined) {
      updateData.status = parsed.data.status;
      if (parsed.data.status === "PUBLISHED") {
        updateData.publishedAt = existing.publishedAt || new Date();
      }
    }
    if (parsed.data.displayOrder !== undefined) {
      updateData.displayOrder = parsed.data.displayOrder;
    }
    if (parsed.data.useCustomLayout !== undefined) {
      updateData.useCustomLayout = parsed.data.useCustomLayout;
    }
    if (parsed.data.data !== undefined) {
      updateData.dataJson = JSON.stringify(parsed.data.data);
    }
    if (parsed.data.seoTitle !== undefined) updateData.seoTitle = parsed.data.seoTitle;
    if (parsed.data.seoDescription !== undefined) {
      updateData.seoDescription = parsed.data.seoDescription;
    }

    const updated = await prisma.dynamicContentEntry.update({
      where: { id: existing.id },
      data: updateData,
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: parsed.data.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
      entityType: `CUSTOM_ENTRY:${updated.typeKey}`,
      entityId: updated.id,
      summary: `Updated "${updated.title}" in ${updated.typeKey}`,
    });

    return NextResponse.json({ entry: updated });
  } catch (error) {
    console.error("Update dynamic entry error:", error);
    return handleAdminMutationError(error, "Failed to update entry.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("content:delete", {
    entityType: "CUSTOM_ENTRY",
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing entry id." }, { status: 400 });
  }

  try {
    const existing = await prisma.dynamicContentEntry.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }

    await prisma.contentRecordLayout.deleteMany({
      where: { contentType: existing.typeKey, recordId: existing.id },
    });
    await prisma.dynamicContentEntry.delete({ where: { id: existing.id } });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "DELETE",
      entityType: `CUSTOM_ENTRY:${existing.typeKey}`,
      entityId: existing.id,
      summary: `Deleted "${existing.title}" from ${existing.typeKey}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete dynamic entry error:", error);
    return handleAdminMutationError(error, "Failed to delete entry.");
  }
}
