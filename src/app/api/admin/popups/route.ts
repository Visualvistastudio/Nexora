import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";
import { slugify } from "@/lib/json";

const createPopupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().optional().default(""),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  trigger: z
    .object({
      type: z.enum(["delay", "scroll", "exit-intent", "click"]).default("delay"),
      delaySeconds: z.number().min(0).max(120).optional().default(5),
      scrollPercent: z.number().min(5).max(100).optional().default(50),
      clickSelector: z.string().max(120).optional().default(""),
      showOncePerSession: z.boolean().optional().default(true),
    })
    .optional(),
  document: z.record(z.string(), z.unknown()).optional(),
});

const patchPopupSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  trigger: z.record(z.string(), z.unknown()).optional(),
  conditions: z.array(z.unknown()).optional(),
  document: z.record(z.string(), z.unknown()).optional(),
  pageCss: z.string().max(30000).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const popups = await prisma.builderPopup.findMany({
      orderBy: [{ updatedAt: "desc" }],
    });
    return NextResponse.json({ popups });
  } catch (error) {
    console.error("Load popups error:", error);
    return handleAdminMutationError(error, "Failed loading popups.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("page:edit", { entityType: "POPUP" });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createPopupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid popup details." },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.slug || parsed.data.name) || "popup";
  const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const starterDoc = parsed.data.document || {
    version: 2,
    root: [
      {
        id: `pop-sec-${Date.now().toString(36)}`,
        type: "section",
        name: "Popup Container",
        content: { backgroundPreset: "black", maxWidth: "narrow", paddingY: "normal" },
        styles: {
          display: "flex",
          flexDirection: "column",
          gapCss: "16px",
          backgroundMode: "solid",
          backgroundColor: "#000000",
          textColor: "#FFFFFF",
          borderRadius: "24px",
        },
        children: [
          {
            id: `pop-h-${Date.now().toString(36)}`,
            type: "heading",
            name: "Popup Headline",
            content: {
              tag: "h3",
              eyebrow: "FREE GROWTH AUDIT",
              text: "Want us to tear down your conversion funnel?",
            },
            styles: { fontFamily: "display", fontSize: "2xl", textColor: "#FFFFFF" },
            children: [],
          },
          {
            id: `pop-t-${Date.now().toString(36)}`,
            type: "text",
            name: "Popup Copy",
            content: {
              text: "Book a free 20-minute review with our conversion and engineering leads.",
            },
            styles: { fontSize: "sm", textColor: "#E5E7EB" },
            children: [],
          },
          {
            id: `pop-b-${Date.now().toString(36)}`,
            type: "button",
            name: "Popup CTA",
            content: {
              label: "Book Free Strategy Call",
              href: "/start-a-project",
              variant: "lime",
            },
            styles: {},
            children: [],
          },
        ],
      },
    ],
  };

  try {
    const popup = await prisma.builderPopup.create({
      data: {
        name: parsed.data.name,
        slug,
        status: parsed.data.status,
        documentJson: JSON.stringify(starterDoc),
        triggerJson: JSON.stringify(
          parsed.data.trigger || {
            type: "delay",
            delaySeconds: 6,
            scrollPercent: 50,
            clickSelector: "",
            showOncePerSession: true,
          }
        ),
        conditionsJson: JSON.stringify([
          { id: "pop-all", mode: "INCLUDE", target: "ALL" },
        ]),
        updatedBy: auth.session.email,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "CREATE",
      entityType: "POPUP",
      entityId: popup.id,
      summary: `Created popup "${popup.name}"`,
    });

    return NextResponse.json({ popup }, { status: 201 });
  } catch (error) {
    console.error("Create popup error:", error);
    return handleAdminMutationError(error, "Failed to create popup.");
  }
}

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = patchPopupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid popup update." },
      { status: 400 }
    );
  }

  const requiredAction =
    parsed.data.status === "PUBLISHED" ? "page:publish" : "page:edit";
  const auth = await authorizeAdminAction(requiredAction, {
    entityType: "POPUP",
    entityId: parsed.data.id,
  });
  if (!auth.ok) return auth.response;

  try {
    const popup = await prisma.builderPopup.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.trigger !== undefined
          ? { triggerJson: JSON.stringify(parsed.data.trigger) }
          : {}),
        ...(parsed.data.conditions !== undefined
          ? { conditionsJson: JSON.stringify(parsed.data.conditions) }
          : {}),
        ...(parsed.data.document !== undefined
          ? { documentJson: JSON.stringify(parsed.data.document) }
          : {}),
        ...(parsed.data.pageCss !== undefined ? { pageCss: parsed.data.pageCss } : {}),
        updatedBy: auth.session.email,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: parsed.data.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
      entityType: "POPUP",
      entityId: popup.id,
      summary: `Updated popup "${popup.name}" (${popup.status})`,
    });

    return NextResponse.json({ popup });
  } catch (error) {
    console.error("Update popup error:", error);
    return handleAdminMutationError(error, "Failed updating popup.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("page:delete", { entityType: "POPUP" });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing popup id." }, { status: 400 });
  }

  try {
    await prisma.builderPopup.delete({ where: { id } });
    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "DELETE",
      entityType: "POPUP",
      entityId: id,
      summary: `Deleted popup (${id})`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete popup error:", error);
    return handleAdminMutationError(error, "Failed deleting popup.");
  }
}
