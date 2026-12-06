import { NextResponse } from "next/server";
import { getAdminSession, type SessionPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type BuilderRole = "OWNER" | "ADMIN" | "EDITOR";

export type BuilderAction =
  | "page:read"
  | "page:edit"
  | "page:publish"
  | "page:delete"
  | "content:edit"
  | "content:publish"
  | "content:delete"
  | "content_type:manage"
  | "template:dynamic_edit"
  | "template:global_edit"
  | "menu:edit"
  | "code:edit"
  | "users:manage"
  | "plugins:manage"
  | "audit:read";

const ROLE_MATRIX: Record<BuilderRole, Record<BuilderAction, boolean>> = {
  OWNER: {
    "page:read": true,
    "page:edit": true,
    "page:publish": true,
    "page:delete": true,
    "content:edit": true,
    "content:publish": true,
    "content:delete": true,
    "content_type:manage": true,
    "template:dynamic_edit": true,
    "template:global_edit": true,
    "menu:edit": true,
    "code:edit": true,
    "users:manage": true,
    "plugins:manage": true,
    "audit:read": true,
  },
  ADMIN: {
    "page:read": true,
    "page:edit": true,
    "page:publish": true,
    "page:delete": true,
    "content:edit": true,
    "content:publish": true,
    "content:delete": true,
    "content_type:manage": true,
    "template:dynamic_edit": true,
    "template:global_edit": true,
    "menu:edit": true,
    "code:edit": true,
    "users:manage": true,
    "plugins:manage": true,
    "audit:read": true,
  },
  EDITOR: {
    "page:read": true,
    "page:edit": true,
    "page:publish": true,
    "page:delete": false,
    "content:edit": true,
    "content:publish": true,
    "content:delete": false,
    "content_type:manage": false,
    "template:dynamic_edit": false,
    "template:global_edit": false,
    "menu:edit": false,
    "code:edit": false,
    "users:manage": false,
    "plugins:manage": false,
    "audit:read": false,
  },
};

export function normalizeRole(role?: string | null): BuilderRole {
  const upper = String(role || "ADMIN").toUpperCase();
  if (upper === "OWNER") return "OWNER";
  if (upper === "EDITOR") return "EDITOR";
  return "ADMIN";
}

export function hasPermission(
  role: string | undefined,
  action: BuilderAction
): boolean {
  const normalized = normalizeRole(role);
  return Boolean(ROLE_MATRIX[normalized]?.[action]);
}

export function getPermissionsMap(role?: string): Record<BuilderAction, boolean> {
  return { ...ROLE_MATRIX[normalizeRole(role)] };
}

export async function logBuilderAudit(params: {
  actorEmail: string;
  actorRole: string;
  action:
    | "CREATE"
    | "UPDATE"
    | "PUBLISH"
    | "UNPUBLISH"
    | "RESTORE"
    | "DELETE"
    | "PERMISSION_DENIED";
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  try {
    await prisma.builderAuditLog.create({
      data: {
        actorEmail: params.actorEmail,
        actorRole: normalizeRole(params.actorRole),
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        summary: params.summary.slice(0, 300),
        metadataJson: JSON.stringify(params.metadata || {}),
      },
    });
  } catch (err) {
    console.warn("Audit log write skipped:", err);
  }
}

export async function authorizeAdminAction(
  action: BuilderAction,
  context?: { entityType?: string; entityId?: string; allowedRoles?: string[] }
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const role = normalizeRole(session.role);
  const roleAllowed =
    hasPermission(role, action) &&
    (!context?.allowedRoles?.length || context.allowedRoles.includes(role));

  if (!roleAllowed) {
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: role,
      action: "PERMISSION_DENIED",
      entityType: context?.entityType || action,
      entityId: context?.entityId || "",
      summary: `Blocked ${role} user from ${action}`,
    });
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Permission denied: role "${role}" does not allow "${action}". Global templates, menus, code, and deletion require ADMIN or OWNER permissions.`,
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

/**
 * Checks ISO updatedAt concurrency token to prevent silent overwrites between
 * Standard Form Editor, Studio Visual Builder, and Front-End Quick Edit.
 */
export function hasConcurrentConflict(
  expectedUpdatedAt: string | undefined,
  currentUpdatedAt: Date | string | null | undefined,
  forceOverwrite = false
): boolean {
  if (forceOverwrite || !expectedUpdatedAt || !currentUpdatedAt) return false;
  const expectedMs = new Date(expectedUpdatedAt).getTime();
  const actualMs = new Date(currentUpdatedAt).getTime();
  if (Number.isNaN(expectedMs) || Number.isNaN(actualMs)) return false;
  return actualMs - expectedMs > 1000;
}
