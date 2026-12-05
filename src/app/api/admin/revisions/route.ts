import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import {
  createStarterPageSections,
  type BuilderSection,
} from "@/lib/page-builder";
import {
  resolveStudioDocument,
  v1SectionsToStudioDocument,
} from "@/lib/studio/convert";

const restoreSchema = z.object({
  action: z.literal("restore"),
  revisionId: z.string().min(1),
});

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const entityType = (searchParams.get("entityType") || "PAGE").toUpperCase();
  const entityId = searchParams.get("entityId");
  if (!entityId) {
    return NextResponse.json({ error: "Missing entityId." }, { status: 400 });
  }

  try {
    const revisions = await prisma.builderRevision.findMany({
      where: { entityType, entityId },
      orderBy: [{ versionNumber: "desc" }],
      take: 30,
      select: {
        id: true,
        entityType: true,
        entityId: true,
        versionNumber: true,
        label: true,
        snapshotJson: true,
        createdByEmail: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ revisions });
  } catch (error) {
    console.error("Load revisions error:", error);
    return handleAdminMutationError(error, "Failed to load revision history.");
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = restoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid revision restore payload." },
      { status: 400 }
    );
  }

  try {
    const revision = await prisma.builderRevision.findUnique({
      where: { id: parsed.data.revisionId },
    });
    if (!revision) {
      return NextResponse.json({ error: "Revision not found." }, { status: 404 });
    }

    if (revision.entityType !== "PAGE") {
      return NextResponse.json(
        { error: "Only page revisions are supported in this endpoint." },
        { status: 400 }
      );
    }

    const page = await prisma.cmsPage.findUnique({
      where: { id: revision.entityId },
    });
    if (!page) {
      return NextResponse.json({ error: "Target page not found." }, { status: 404 });
    }

    const latestRev = await prisma.builderRevision.findFirst({
      where: { entityType: "PAGE", entityId: page.id },
      orderBy: [{ versionNumber: "desc" }],
      select: { versionNumber: true },
    });
    const nextVersion = (latestRev?.versionNumber || 0) + 1;

    // Backup current draft cleanly before restoring prior snapshot
    const currentSnapshot = resolveStudioDocument({
      draftDocumentJson: page.draftDocumentJson,
      publishedDocumentJson: page.publishedDocumentJson,
      elementsJson: page.elementsJson,
      preferPublished: false,
    });
    const fallbackStarter =
      currentSnapshot.root.length > 0
        ? currentSnapshot
        : v1SectionsToStudioDocument(
            (page.elementsJson
              ? JSON.parse(page.elementsJson)
              : createStarterPageSections(page.title)) as BuilderSection[]
          );

    await prisma.builderRevision.create({
      data: {
        entityType: "PAGE",
        entityId: page.id,
        versionNumber: nextVersion,
        label: `Auto-backup before restoring v${revision.versionNumber}`,
        snapshotJson: JSON.stringify(fallbackStarter),
        createdByEmail: session.email,
      },
    });

    const updatedPage = await prisma.cmsPage.update({
      where: { id: page.id },
      data: {
        schemaVersion: 2,
        draftDocumentJson: revision.snapshotJson,
      },
    });

    return NextResponse.json({
      page: updatedPage,
      restoredVersion: revision.versionNumber,
    });
  } catch (error) {
    console.error("Restore revision error:", error);
    return handleAdminMutationError(error, "Failed to restore revision.");
  }
}
