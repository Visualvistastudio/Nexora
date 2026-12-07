import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { authorizeAdminAction, hasPermission, logBuilderAudit } from "@/lib/permissions";

export const DEFAULT_DESIGN_TOKENS = {
  colors: {
    brandBlack: "#000000",
    brandCharcoal: "#252525",
    brandLime: "#D5F36A",
    brandPeach: "#E7A17B",
    brandIvory: "#F7F5EF",
    surfaceWhite: "#FFFFFF",
  },
  typography: {
    displayFont: "Archivo",
    bodyFont: "Instrument Sans",
    accentFont: "Caveat",
    baseSizePx: 16,
    headingWeight: "700",
  },
  buttons: {
    borderRadiusPx: 9999,
    paddingX: 24,
    paddingY: 12,
  },
  radii: {
    cardRadiusPx: 20,
    inputRadiusPx: 12,
  },
  spacing: {
    containerMaxWidthPx: 1280,
    sectionPaddingYPx: 80,
  },
};

const patchTokensSchema = z.object({
  colors: z.record(z.string(), z.string()).optional(),
  typography: z.record(z.string(), z.unknown()).optional(),
  buttons: z.record(z.string(), z.unknown()).optional(),
  radii: z.record(z.string(), z.unknown()).optional(),
  spacing: z.record(z.string(), z.unknown()).optional(),
  customCss: z.string().max(40000).optional(),
  customJs: z.string().max(40000).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      tokens: {
        id: "global",
        ...DEFAULT_DESIGN_TOKENS,
        customCss: "",
        customJs: "",
      },
    });
  }

  try {
    const row = await prisma.globalDesignToken.findUnique({
      where: { id: "global" },
    });
    if (!row) {
      return NextResponse.json({
        tokens: {
          id: "global",
          ...DEFAULT_DESIGN_TOKENS,
          customCss: "",
          customJs: "",
        },
      });
    }

    return NextResponse.json({
      tokens: {
        id: row.id,
        colors: { ...DEFAULT_DESIGN_TOKENS.colors, ...JSON.parse(row.colorsJson || "{}") },
        typography: { ...DEFAULT_DESIGN_TOKENS.typography, ...JSON.parse(row.typographyJson || "{}") },
        buttons: { ...DEFAULT_DESIGN_TOKENS.buttons, ...JSON.parse(row.buttonsJson || "{}") },
        radii: { ...DEFAULT_DESIGN_TOKENS.radii, ...JSON.parse(row.radiiJson || "{}") },
        spacing: { ...DEFAULT_DESIGN_TOKENS.spacing, ...JSON.parse(row.spacingJson || "{}") },
        customCss: row.customCss || "",
        customJs: row.customJs || "",
        updatedAt: row.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Load global design tokens error:", error);
    return handleAdminMutationError(error, "Failed loading design tokens.");
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("page:publish", {
    entityType: "GLOBAL_DESIGN_TOKENS",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = patchTokensSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid design token payload." },
      { status: 400 }
    );
  }

  if (
    (parsed.data.customCss !== undefined || parsed.data.customJs !== undefined) &&
    !hasPermission(auth.session.role, "code:edit")
  ) {
    return NextResponse.json(
      { error: "Only Admins and Owners may edit global custom CSS or JavaScript." },
      { status: 403 }
    );
  }

  try {
    const existing = await prisma.globalDesignToken.findUnique({
      where: { id: "global" },
    });

    const data = {
      ...(parsed.data.colors ? { colorsJson: JSON.stringify(parsed.data.colors) } : {}),
      ...(parsed.data.typography ? { typographyJson: JSON.stringify(parsed.data.typography) } : {}),
      ...(parsed.data.buttons ? { buttonsJson: JSON.stringify(parsed.data.buttons) } : {}),
      ...(parsed.data.radii ? { radiiJson: JSON.stringify(parsed.data.radii) } : {}),
      ...(parsed.data.spacing ? { spacingJson: JSON.stringify(parsed.data.spacing) } : {}),
      ...(parsed.data.customCss !== undefined ? { customCss: parsed.data.customCss } : {}),
      ...(parsed.data.customJs !== undefined ? { customJs: parsed.data.customJs } : {}),
      updatedBy: auth.session.email,
    };

    const row = existing
      ? await prisma.globalDesignToken.update({ where: { id: "global" }, data })
      : await prisma.globalDesignToken.create({
          data: {
            id: "global",
            colorsJson: JSON.stringify(parsed.data.colors || DEFAULT_DESIGN_TOKENS.colors),
            typographyJson: JSON.stringify(parsed.data.typography || DEFAULT_DESIGN_TOKENS.typography),
            buttonsJson: JSON.stringify(parsed.data.buttons || DEFAULT_DESIGN_TOKENS.buttons),
            radiiJson: JSON.stringify(parsed.data.radii || DEFAULT_DESIGN_TOKENS.radii),
            spacingJson: JSON.stringify(parsed.data.spacing || DEFAULT_DESIGN_TOKENS.spacing),
            customCss: parsed.data.customCss || "",
            customJs: parsed.data.customJs || "",
            updatedBy: auth.session.email,
          },
        });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "PUBLISH",
      entityType: "GLOBAL_DESIGN_TOKENS",
      entityId: row.id,
      summary: "Updated Global Design System tokens & site code",
    });

    return NextResponse.json({ success: true, row });
  } catch (error) {
    console.error("Save global design tokens error:", error);
    return handleAdminMutationError(error, "Failed saving design tokens.");
  }
}
