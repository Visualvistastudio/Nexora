import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { slugify } from "@/lib/json";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";

const createMenuSchema = z.object({
  name: z.string().trim().min(2, "Menu name is required.").max(100),
  slug: z.string().trim().optional().default(""),
  location: z.string().trim().default("CUSTOM"),
  items: z.array(z.unknown()).optional().default([]),
});

const patchMenuSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(100).optional(),
  location: z.string().trim().optional(),
  items: z.array(z.unknown()).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const menus = await prisma.navMenu.findMany({
      orderBy: [{ createdAt: "asc" }],
    });
    return NextResponse.json({ menus });
  } catch (error) {
    console.error("Load menus error:", error);
    return handleAdminMutationError(error, "Failed loading navigation menus.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("menu:edit", { entityType: "MENU" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = createMenuSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid menu data." },
      { status: 400 }
    );
  }

  const slug =
    slugify(parsed.data.slug || parsed.data.name) ||
    `menu-${Date.now().toString(36)}`;

  try {
    const existing = await prisma.navMenu.findUnique({ where: { slug } });
    const finalSlug = existing ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug;

    const menu = await prisma.navMenu.create({
      data: {
        name: parsed.data.name,
        slug: finalSlug,
        location: parsed.data.location,
        itemsJson: JSON.stringify(parsed.data.items),
      },
    });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "CREATE",
      entityType: "MENU",
      entityId: menu.id,
      summary: `Created navigation menu "${menu.name}"`,
    });
    return NextResponse.json({ menu }, { status: 201 });
  } catch (error) {
    console.error("Create menu error:", error);
    return handleAdminMutationError(error, "Failed creating navigation menu.");
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("menu:edit", { entityType: "MENU" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = patchMenuSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid menu update." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.navMenu.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Menu not found." }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.location !== undefined) {
      updateData.location = parsed.data.location;
    }
    if (parsed.data.items !== undefined) {
      updateData.itemsJson = JSON.stringify(parsed.data.items);
    }

    const menu = await prisma.navMenu.update({
      where: { id: existing.id },
      data: updateData,
    });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "UPDATE",
      entityType: "MENU",
      entityId: menu.id,
      summary: `Updated navigation menu "${menu.name}"`,
    });
    return NextResponse.json({ menu });
  } catch (error) {
    console.error("Update menu error:", error);
    return handleAdminMutationError(error, "Failed saving navigation menu.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("menu:edit", { entityType: "MENU" });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing menu id." }, { status: 400 });
  }

  try {
    const existing = await prisma.navMenu.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Menu not found." }, { status: 404 });
    }
    if (existing.slug === "primary-navigation") {
      return NextResponse.json(
        { error: "Primary Website Navigation cannot be deleted." },
        { status: 400 }
      );
    }
    await prisma.navMenu.delete({ where: { id } });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "DELETE",
      entityType: "MENU",
      entityId: id,
      summary: `Deleted navigation menu "${existing.name}"`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete menu error:", error);
    return handleAdminMutationError(error, "Failed deleting navigation menu.");
  }
}
