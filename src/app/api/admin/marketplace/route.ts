import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";
import { getDefaultSafePlugins } from "@/lib/plugins";
import { MARKETPLACE_PLUGIN_SEEDS } from "@/lib/plugins-sdk/catalog-seed";
import { getFullPluginsWorkspaceState } from "@/lib/plugins-sdk/service";
import { buildSamplePluginZip } from "@/lib/plugins-sdk/zip-validator";

const createCatalogSchema = z.object({
  slug: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(220).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  developerName: z.string().trim().max(120).optional().default("Nexora Studio"),
  category: z.string().trim().min(2).max(80),
  pricingTier: z.enum(["FREE", "PREMIUM"]).default("FREE"),
  priceLabel: z.string().trim().max(40).optional().default("Free"),
  isFeatured: z.boolean().default(false),
  isRecommended: z.boolean().default(false),
  isPrivate: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  docsMarkdown: z.string().max(20000).optional().default(""),
});

const patchCatalogSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().max(220).optional(),
  description: z.string().trim().max(4000).optional(),
  category: z.string().trim().optional(),
  pricingTier: z.enum(["FREE", "PREMIUM"]).optional(),
  priceLabel: z.string().trim().max(40).optional(),
  isFeatured: z.boolean().optional(),
  isRecommended: z.boolean().optional(),
  isPrivate: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  docsMarkdown: z.string().max(20000).optional(),
});

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const sample = searchParams.get("downloadSample");
  if (
    sample === "starter" ||
    sample === "ea-3d-v1" ||
    sample === "ea-3d-v1.1" ||
    sample === "wp-sample"
  ) {
    const { filename, buffer } = await buildSamplePluginZip(sample);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      catalog: MARKETPLACE_PLUGIN_SEEDS.map((s) => ({
        id: `seed-${s.manifest.slug}`,
        slug: s.manifest.slug,
        name: s.manifest.name,
        tagline: s.manifest.tagline || "",
        description: s.manifest.description,
        developerName: s.manifest.author,
        developerSlug: s.manifest.authorSlug || "nexora-studio",
        category: s.manifest.category,
        pricingTier: s.manifest.pricingTier || "FREE",
        priceLabel: s.manifest.priceLabel || "Free",
        minStudioVersion: s.manifest.minStudioVersion,
        testedUpToVersion: s.manifest.testedUpToVersion || "2.5.0",
        isFeatured: s.isFeatured,
        isRecommended: s.isRecommended,
        isBuiltIn: s.isBuiltIn,
        isPrivate: false,
        isPublished: true,
      })),
      versions: MARKETPLACE_PLUGIN_SEEDS.map((s) => ({
        id: `ver-${s.manifest.slug}`,
        pluginSlug: s.manifest.slug,
        version: s.manifest.version,
        changelog: s.manifest.changelog || "",
        manifestJson: JSON.stringify(s.manifest),
        dependenciesJson: JSON.stringify(s.manifest.dependencies || []),
        permissionsJson: JSON.stringify(s.manifest.permissions || []),
        compatibilityStatus: "COMPATIBLE",
      })),
      installations: [],
      extensions: [],
      legacyPlugins: getDefaultSafePlugins(),
    });
  }

  try {
    const state = await getFullPluginsWorkspaceState();
    return NextResponse.json(state);
  } catch (error) {
    console.error("Load marketplace error:", error);
    return handleAdminMutationError(error, "Failed loading Plugin Marketplace.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "MARKETPLACE_PLUGIN",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createCatalogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid catalog item." },
      { status: 400 }
    );
  }

  try {
    const item = await prisma.marketplacePlugin.create({
      data: {
        slug: parsed.data.slug,
        name: parsed.data.name,
        tagline: parsed.data.tagline,
        description: parsed.data.description,
        developerName: parsed.data.developerName,
        developerSlug: parsed.data.developerName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        category: parsed.data.category,
        pricingTier: parsed.data.pricingTier,
        priceLabel: parsed.data.priceLabel,
        isFeatured: parsed.data.isFeatured,
        isRecommended: parsed.data.isRecommended,
        isPrivate: parsed.data.isPrivate,
        isPublished: parsed.data.isPublished,
        docsMarkdown: parsed.data.docsMarkdown,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "CREATE",
      entityType: "MARKETPLACE_PLUGIN",
      entityId: item.id,
      summary: `Added marketplace listing "${item.name}"`,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Create catalog entry error:", error);
    return handleAdminMutationError(error, "Failed to add marketplace entry.");
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "MARKETPLACE_PLUGIN",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = patchCatalogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  try {
    const item = await prisma.marketplacePlugin.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.tagline !== undefined ? { tagline: parsed.data.tagline } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.pricingTier !== undefined ? { pricingTier: parsed.data.pricingTier } : {}),
        ...(parsed.data.priceLabel !== undefined ? { priceLabel: parsed.data.priceLabel } : {}),
        ...(parsed.data.isFeatured !== undefined ? { isFeatured: parsed.data.isFeatured } : {}),
        ...(parsed.data.isRecommended !== undefined ? { isRecommended: parsed.data.isRecommended } : {}),
        ...(parsed.data.isPrivate !== undefined ? { isPrivate: parsed.data.isPrivate } : {}),
        ...(parsed.data.isPublished !== undefined ? { isPublished: parsed.data.isPublished } : {}),
        ...(parsed.data.docsMarkdown !== undefined ? { docsMarkdown: parsed.data.docsMarkdown } : {}),
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "UPDATE",
      entityType: "MARKETPLACE_PLUGIN",
      entityId: item.id,
      summary: `Updated marketplace plugin listing "${item.name}"`,
    });

    return NextResponse.json({ item });
  } catch (error) {
    console.error("Update catalog entry error:", error);
    return handleAdminMutationError(error, "Failed to update marketplace entry.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "MARKETPLACE_PLUGIN",
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing listing id." }, { status: 400 });
  }

  try {
    const existing = await prisma.marketplacePlugin.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if (existing.isBuiltIn) {
      return NextResponse.json(
        { error: "Built-in catalog listings cannot be deleted." },
        { status: 400 }
      );
    }
    await prisma.marketplacePlugin.delete({ where: { id } });
    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "DELETE",
      entityType: "MARKETPLACE_PLUGIN",
      entityId: id,
      summary: `Removed marketplace listing "${existing.name}"`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete catalog entry error:", error);
    return handleAdminMutationError(error, "Failed to delete listing.");
  }
}
