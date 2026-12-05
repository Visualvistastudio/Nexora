import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { slugify } from "@/lib/json";
import {
  RESERVED_PAGE_SLUGS,
  createStarterPageSections,
} from "@/lib/page-builder";

const createPageSchema = z.object({
  title: z.string().trim().min(2, "Page title is required.").max(120),
  slug: z.string().trim().optional().default(""),
  duplicateFromId: z.string().trim().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  showInNav: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().default(""),
  seoDescription: z.string().trim().max(320).optional().default(""),
  useStarterTemplate: z.boolean().default(true),
});

const patchPageSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().optional(),
  renderMode: z
    .enum(["DEFAULT", "BUILDER_APPEND", "BUILDER_FULL"])
    .optional(),
  elements: z.array(z.unknown()).optional(),
  showInNav: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const pages = await prisma.cmsPage.findMany({
      orderBy: [{ pageType: "desc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ pages });
  } catch (error) {
    console.error("Load CMS pages error:", error);
    return handleAdminMutationError(error, "Failed to load pages.");
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createPageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid page details." },
      { status: 400 }
    );
  }

  const normalizedSlug = slugify(parsed.data.slug || parsed.data.title);
  if (normalizedSlug.length < 2) {
    return NextResponse.json(
      { error: "Page slug must be at least 2 valid characters." },
      { status: 400 }
    );
  }
  if (RESERVED_PAGE_SLUGS.has(normalizedSlug)) {
    return NextResponse.json(
      {
        error:
          "That URL slug is reserved by a built-in website route. Choose another slug.",
      },
      { status: 400 }
    );
  }

  try {
    let elementsJson = parsed.data.useStarterTemplate
      ? JSON.stringify(createStarterPageSections(parsed.data.title))
      : "[]";
    let seoTitle = parsed.data.seoTitle || `${parsed.data.title} | Nexora`;
    let seoDescription = parsed.data.seoDescription;

    if (parsed.data.duplicateFromId) {
      const source = await prisma.cmsPage.findUnique({
        where: { id: parsed.data.duplicateFromId },
      });
      if (source) {
        elementsJson = source.elementsJson;
        if (!parsed.data.seoTitle && source.seoTitle) {
          seoTitle = `${parsed.data.title} | Nexora`;
        }
        if (!parsed.data.seoDescription && source.seoDescription) {
          seoDescription = source.seoDescription;
        }
      }
    }

    const page = await prisma.cmsPage.create({
      data: {
        title: parsed.data.title,
        slug: normalizedSlug,
        routePath: `/${normalizedSlug}`,
        pageType: "CUSTOM",
        renderMode: "BUILDER_FULL",
        elementsJson,
        showInNav: parsed.data.showInNav,
        status: parsed.data.status,
        seoTitle,
        seoDescription,
      },
    });

    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    console.error("Create CMS page error:", error);
    return handleAdminMutationError(error, "Failed to create page.");
  }
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchPageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid page update." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.cmsPage.findUnique({
      where: { id: parsed.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
    if (parsed.data.elements !== undefined) {
      updateData.elementsJson = JSON.stringify(parsed.data.elements);
    }
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
    if (parsed.data.seoTitle !== undefined) {
      updateData.seoTitle = parsed.data.seoTitle;
    }
    if (parsed.data.seoDescription !== undefined) {
      updateData.seoDescription = parsed.data.seoDescription;
    }

    if (existing.pageType === "SYSTEM") {
      if (parsed.data.renderMode !== undefined) {
        updateData.renderMode = parsed.data.renderMode;
      }
    } else {
      updateData.renderMode = "BUILDER_FULL";
      if (parsed.data.showInNav !== undefined) {
        updateData.showInNav = parsed.data.showInNav;
      }
      if (parsed.data.slug !== undefined) {
        const nextSlug = slugify(parsed.data.slug);
        if (nextSlug.length < 2) {
          return NextResponse.json(
            { error: "Slug must be at least 2 valid characters." },
            { status: 400 }
          );
        }
        if (RESERVED_PAGE_SLUGS.has(nextSlug)) {
          return NextResponse.json(
            { error: "That URL slug is reserved by a built-in page." },
            { status: 400 }
          );
        }
        updateData.slug = nextSlug;
        updateData.routePath = `/${nextSlug}`;
      }
    }

    const page = await prisma.cmsPage.update({
      where: { id: existing.id },
      data: updateData,
    });

    return NextResponse.json({ page });
  } catch (error) {
    console.error("Update CMS page error:", error);
    return handleAdminMutationError(error, "Failed to save page changes.");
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
    return NextResponse.json({ error: "Missing page id." }, { status: 400 });
  }

  try {
    const existing = await prisma.cmsPage.findUnique({
      where: { id },
      select: { id: true, pageType: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Page not found." }, { status: 404 });
    }
    if (existing.pageType === "SYSTEM") {
      return NextResponse.json(
        {
          error:
            "Built-in website pages cannot be deleted. Switch Render Mode to DEFAULT to restore original layout.",
        },
        { status: 400 }
      );
    }

    await prisma.cmsPage.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete CMS page error:", error);
    return handleAdminMutationError(error, "Failed to delete page.");
  }
}
