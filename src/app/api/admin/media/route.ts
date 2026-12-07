import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleAdminMutationError } from "@/lib/api-errors";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";
import {
  listMediaAssets,
  SAFE_MEDIA_SELECT,
  saveUploadedMediaAsset,
  serializeMediaRow,
} from "@/lib/media-library";

const registerExternalUrlSchema = z.object({
  title: z.string().trim().min(1).max(160),
  url: z.string().trim().min(1).max(1000),
  kind: z.enum(["IMAGE", "VIDEO", "ICON", "MODEL_3D", "DOCUMENT"]).default("IMAGE"),
  altText: z.string().trim().max(240).optional().default(""),
  caption: z.string().trim().max(400).optional().default(""),
});

const patchMediaSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(160).optional(),
  altText: z.string().trim().max(240).optional(),
  caption: z.string().trim().max(400).optional(),
});

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get("kind") || "ALL";
    const q = searchParams.get("q") || "";
    const assets = await listMediaAssets({ kind, q });
    return NextResponse.json({ assets });
  } catch (error) {
    console.error("List media assets error:", error);
    return handleAdminMutationError(error, "Failed loading media library.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("content:edit", { entityType: "MEDIA" });
  if (!auth.ok) return auth.response;

  const contentType = req.headers.get("content-type") || "";
  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No file provided." }, { status: 400 });
      }
      const title = String(formData.get("title") || "");
      const altText = String(formData.get("altText") || "");
      const asset = await saveUploadedMediaAsset({
        file,
        title,
        altText,
        uploadedBy: auth.session.email,
      });

      await logBuilderAudit({
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: "CREATE",
        entityType: "MEDIA",
        entityId: asset.id,
        summary: `Uploaded "${asset.title}" (${asset.kind}) to Media Library`,
      });

      return NextResponse.json({ asset, url: asset.url }, { status: 201 });
    }

    const body = await req.json().catch(() => null);
    const parsed = registerExternalUrlSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid media details." },
        { status: 400 }
      );
    }

    if (!parsed.data.url.startsWith("/") && !/^https?:\/\//i.test(parsed.data.url)) {
      return NextResponse.json(
        { error: "Media URL must start with https://, http://, or /." },
        { status: 400 }
      );
    }

    const created = await prisma.mediaAsset.create({
      data: {
        title: parsed.data.title,
        filename: parsed.data.url.split("/").pop() || parsed.data.title,
        mimeType:
          parsed.data.kind === "VIDEO"
            ? "video/mp4"
            : parsed.data.kind === "ICON"
            ? "image/svg+xml"
            : "image/jpeg",
        kind: parsed.data.kind,
        sizeBytes: 0,
        url: parsed.data.url,
        altText: parsed.data.altText || parsed.data.title,
        caption: parsed.data.caption || "",
        dataBase64: "",
        source: "EXTERNAL",
        uploadedBy: auth.session.email,
      },
      select: SAFE_MEDIA_SELECT,
    });

    return NextResponse.json(
      { asset: serializeMediaRow(created), url: created.url },
      { status: 201 }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed saving media asset.";
    console.error("Create media error:", error);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("content:edit", { entityType: "MEDIA" });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = patchMediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update." },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.mediaAsset.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.altText !== undefined ? { altText: parsed.data.altText } : {}),
        ...(parsed.data.caption !== undefined ? { caption: parsed.data.caption } : {}),
      },
      select: SAFE_MEDIA_SELECT,
    });
    return NextResponse.json({ asset: serializeMediaRow(updated) });
  } catch (error) {
    return handleAdminMutationError(error, "Failed updating media asset.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("content:delete", { entityType: "MEDIA" });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing media id." }, { status: 400 });
  }

  try {
    const existing = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Media item not found." }, { status: 404 });
    }
    if (existing.source === "WEBSITE") {
      return NextResponse.json(
        { error: "Built-in website media files cannot be deleted here." },
        { status: 400 }
      );
    }
    await prisma.mediaAsset.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAdminMutationError(error, "Failed deleting media asset.");
  }
}
