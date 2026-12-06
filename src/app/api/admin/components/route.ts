import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { slugify } from "@/lib/json";
import { createStudioNode } from "@/lib/studio/registry";
import { extractExposedPropsFromNode } from "@/lib/studio/components-runtime";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";
import type { StudioNode } from "@/lib/studio/types";

const createComponentSchema = z.object({
  name: z.string().trim().min(2, "Component name is required.").max(120),
  category: z.string().trim().default("Cards"),
  description: z.string().trim().max(320).optional().default(""),
  masterNode: z.record(z.string(), z.unknown()).optional(),
  exposedProps: z.array(z.unknown()).optional(),
  variants: z.array(z.unknown()).optional().default([]),
});

const patchComponentSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().optional(),
  description: z.string().trim().max(320).optional(),
  masterNode: z.record(z.string(), z.unknown()).optional(),
  exposedProps: z.array(z.unknown()).optional(),
  variants: z.array(z.unknown()).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const components = await prisma.builderComponent.findMany({
      orderBy: [{ createdAt: "desc" }],
    });
    return NextResponse.json({ components });
  } catch (error) {
    console.error("Load components error:", error);
    return handleAdminMutationError(error, "Failed loading reusable components.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("page:edit", { entityType: "COMPONENT" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = createComponentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid component payload." },
      { status: 400 }
    );
  }

  const masterNode = (parsed.data.masterNode ||
    createStudioNode("card", parsed.data.name)) as unknown as StudioNode;
  const exposedProps = parsed.data.exposedProps?.length
    ? parsed.data.exposedProps
    : extractExposedPropsFromNode(masterNode);

  const baseSlug = slugify(parsed.data.name) || "component";
  const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  try {
    const component = await prisma.builderComponent.create({
      data: {
        name: parsed.data.name,
        slug: uniqueSlug,
        category: parsed.data.category,
        description: parsed.data.description,
        masterNodeJson: JSON.stringify(masterNode),
        exposedPropsJson: JSON.stringify(exposedProps),
        variantsJson: JSON.stringify(parsed.data.variants),
        status: "PUBLISHED",
      },
    });

    await prisma.builderRevision.create({
      data: {
        entityType: "COMPONENT",
        entityId: component.id,
        versionNumber: 1,
        label: "Initial master component",
        snapshotJson: component.masterNodeJson,
        createdByEmail: session.email,
      },
    });

    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "CREATE",
      entityType: "COMPONENT",
      entityId: component.id,
      summary: `Created reusable component "${component.name}"`,
    });

    return NextResponse.json({ component }, { status: 201 });
  } catch (error) {
    console.error("Create component error:", error);
    return handleAdminMutationError(error, "Failed saving reusable component.");
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("page:edit", { entityType: "COMPONENT" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = patchComponentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid component update." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.builderComponent.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Component not found." }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.category !== undefined) {
      updateData.category = parsed.data.category;
    }
    if (parsed.data.description !== undefined) {
      updateData.description = parsed.data.description;
    }
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
    if (parsed.data.masterNode !== undefined) {
      updateData.masterNodeJson = JSON.stringify(parsed.data.masterNode);
      if (!parsed.data.exposedProps) {
        updateData.exposedPropsJson = JSON.stringify(
          extractExposedPropsFromNode(
            parsed.data.masterNode as unknown as StudioNode
          )
        );
      }
    }
    if (parsed.data.exposedProps !== undefined) {
      updateData.exposedPropsJson = JSON.stringify(parsed.data.exposedProps);
    }
    if (parsed.data.variants !== undefined) {
      updateData.variantsJson = JSON.stringify(parsed.data.variants);
    }

    const component = await prisma.builderComponent.update({
      where: { id: existing.id },
      data: updateData,
    });

    if (parsed.data.masterNode !== undefined) {
      const latest = await prisma.builderRevision.findFirst({
        where: { entityType: "COMPONENT", entityId: existing.id },
        orderBy: [{ versionNumber: "desc" }],
        select: { versionNumber: true },
      });
      const v = (latest?.versionNumber || 0) + 1;
      await prisma.builderRevision.create({
        data: {
          entityType: "COMPONENT",
          entityId: existing.id,
          versionNumber: v,
          label: `Updated Master v${v}`,
          snapshotJson: component.masterNodeJson,
          createdByEmail: session.email,
        },
      });
    }

    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "UPDATE",
      entityType: "COMPONENT",
      entityId: component.id,
      summary: `Updated reusable component "${component.name}"`,
    });

    return NextResponse.json({ component });
  } catch (error) {
    console.error("Update component error:", error);
    return handleAdminMutationError(error, "Failed updating component.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("page:delete", { entityType: "COMPONENT" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing component id." }, { status: 400 });
  }

  try {
    await prisma.builderComponent.delete({ where: { id } });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "DELETE",
      entityType: "COMPONENT",
      entityId: id,
      summary: `Deleted reusable component (${id})`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete component error:", error);
    return handleAdminMutationError(error, "Failed deleting component.");
  }
}
