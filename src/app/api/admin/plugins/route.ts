import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import { slugify } from "@/lib/json";
import { SECRET_CONFIG_KEYS, sanitizePluginForClient } from "@/lib/plugins";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";

const createPluginSchema = z.object({
  name: z.string().trim().min(2, "Plugin name is required.").max(80),
  slug: z.string().trim().optional().default(""),
  description: z.string().trim().max(300).optional().default(""),
  category: z
    .enum(["EMAIL", "PAGE_BUILDER", "ANALYTICS", "SEO", "CUSTOM"])
    .default("CUSTOM"),
  version: z.string().trim().max(24).optional().default("1.0.0"),
  author: z.string().trim().max(80).optional().default("Custom"),
  enabled: z.boolean().default(true),
  config: z.record(z.string(), z.unknown()).optional().default({}),
});

const patchPluginSchema = z.object({
  id: z.string().optional(),
  slug: z.string().optional(),
  enabled: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional(),
  config: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const rows = await prisma.cmsPlugin.findMany({
      orderBy: [{ isBuiltIn: "desc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({
      plugins: rows.map(sanitizePluginForClient),
    });
  } catch (error) {
    console.error("Load plugins error:", error);
    return handleAdminMutationError(error, "Failed to load plugins.");
  }
}

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "PLUGIN",
  });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = createPluginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid plugin payload." },
      { status: 400 }
    );
  }

  const pluginSlug = slugify(parsed.data.slug || parsed.data.name);
  if (pluginSlug.length < 2) {
    return NextResponse.json(
      { error: "Plugin slug must contain at least 2 valid characters." },
      { status: 400 }
    );
  }

  try {
    const row = await prisma.cmsPlugin.create({
      data: {
        slug: pluginSlug,
        name: parsed.data.name,
        description: parsed.data.description,
        category: parsed.data.category,
        version: parsed.data.version,
        author: parsed.data.author,
        isBuiltIn: false,
        enabled: parsed.data.enabled,
        configJson: JSON.stringify(parsed.data.config),
      },
    });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "CREATE",
      entityType: "PLUGIN",
      entityId: row.id,
      summary: `Installed plugin "${row.name}"`,
    });
    return NextResponse.json(
      { plugin: sanitizePluginForClient(row) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create plugin error:", error);
    return handleAdminMutationError(error, "Failed to install plugin.");
  }
}

export async function PATCH(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "PLUGIN",
  });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const body = await req.json().catch(() => null);
  const parsed = patchPluginSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.id && !parsed.data.slug)) {
    return NextResponse.json(
      { error: "Valid plugin id or slug is required." },
      { status: 400 }
    );
  }

  try {
    await ensureDatabaseSeededIfEmpty();
    const existing = await prisma.cmsPlugin.findUnique({
      where: parsed.data.id
        ? { id: parsed.data.id }
        : { slug: parsed.data.slug! },
    });
    if (!existing) {
      return NextResponse.json({ error: "Plugin not found." }, { status: 404 });
    }

    let nextConfigJson = existing.configJson;
    if (parsed.data.config) {
      let currentConfig: Record<string, unknown> = {};
      try {
        const oldParsed = JSON.parse(existing.configJson || "{}");
        if (oldParsed && typeof oldParsed === "object" && !Array.isArray(oldParsed)) {
          currentConfig = oldParsed as Record<string, unknown>;
        }
      } catch {
        currentConfig = {};
      }

      const incoming = { ...parsed.data.config };
      const clearSmtpPass = incoming.clearSmtpPass === true;
      const clearResendKey = incoming.clearResendApiKey === true;
      delete incoming.clearSmtpPass;
      delete incoming.clearResendApiKey;

      const merged: Record<string, unknown> = {
        ...currentConfig,
        ...incoming,
      };

      const hostLower = String(merged.smtpHost || "").toLowerCase();

      // Preserve stored secrets when UI submits blank unless explicit clear flag passed
      for (const secretKey of SECRET_CONFIG_KEYS) {
        const val = typeof incoming[secretKey] === "string" ? incoming[secretKey].trim() : "";
        if (
          (secretKey === "smtpPass" && clearSmtpPass) ||
          (secretKey === "resendApiKey" && clearResendKey)
        ) {
          merged[secretKey] = "";
        } else if (!val) {
          merged[secretKey] = currentConfig[secretKey] || "";
        } else if (secretKey === "smtpPass" && hostLower.includes("gmail.com")) {
          merged[secretKey] = val.replace(/\s+/g, "");
        } else {
          merged[secretKey] = val;
        }
      }

      nextConfigJson = JSON.stringify(merged);
    }

    const updated = await prisma.cmsPlugin.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.enabled !== undefined
          ? { enabled: parsed.data.enabled }
          : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        configJson: nextConfigJson,
      },
    });

    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "UPDATE",
      entityType: "PLUGIN",
      entityId: updated.id,
      summary: `Updated plugin "${updated.name}" (${updated.enabled ? "enabled" : "disabled"})`,
    });

    return NextResponse.json({ plugin: sanitizePluginForClient(updated) });
  } catch (error) {
    console.error("Update plugin error:", error);
    return handleAdminMutationError(error, "Failed to update plugin.");
  }
}

export async function DELETE(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "PLUGIN",
  });
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing plugin id." }, { status: 400 });
  }

  try {
    const existing = await prisma.cmsPlugin.findUnique({
      where: { id },
      select: { id: true, isBuiltIn: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Plugin not found." }, { status: 404 });
    }
    if (existing.isBuiltIn) {
      return NextResponse.json(
        { error: "Built-in plugins cannot be uninstalled; deactivate instead." },
        { status: 400 }
      );
    }

    await prisma.cmsPlugin.delete({ where: { id } });
    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "DELETE",
      entityType: "PLUGIN",
      entityId: id,
      summary: `Uninstalled plugin (${id})`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete plugin error:", error);
    return handleAdminMutationError(error, "Failed to delete plugin.");
  }
}
