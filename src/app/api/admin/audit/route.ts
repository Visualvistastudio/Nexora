import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import {
  BUILT_IN_CONTENT_TYPES,
  WEBSITE_ROUTE_INVENTORY,
} from "@/lib/studio/universal-registry";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const canReadAudit = hasPermission(session.role, "audit:read");

  try {
    const customTypes = process.env.DATABASE_URL
      ? await prisma.dynamicContentType.findMany({
          orderBy: [{ createdAt: "asc" }],
        })
      : [];

    const logs =
      canReadAudit && process.env.DATABASE_URL
        ? await prisma.builderAuditLog.findMany({
            orderBy: [{ createdAt: "desc" }],
            take: 100,
          })
        : [];

    return NextResponse.json({
      auditRestricted: !canReadAudit,
      logs,
      routeInventory: WEBSITE_ROUTE_INVENTORY,
      builtInContentTypes: BUILT_IN_CONTENT_TYPES,
      customContentTypes: customTypes,
    });
  } catch (error) {
    console.error("Load audit & registry error:", error);
    return NextResponse.json(
      { error: "Failed to load editability registry & audit logs." },
      { status: 500 }
    );
  }
}
