import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authorizeAdminAction, logBuilderAudit } from "@/lib/permissions";
import { SECRET_CONFIG_KEYS } from "@/lib/plugins";
import {
  DEFAULT_SITE_ID,
  activateInstalledPlugin,
  deactivateInstalledPlugin,
  installPluginFromCatalog,
  rollbackInstalledPlugin,
  uninstallInstalledPlugin,
} from "@/lib/plugins-sdk/service";

const lifecycleSchema = z.object({
  action: z.enum([
    "install",
    "activate",
    "deactivate",
    "update",
    "rollback",
    "uninstall",
    "configure",
    "bulk",
  ]),
  pluginSlug: z.string().optional(),
  pluginSlugs: z.array(z.string()).optional(),
  bulkAction: z.enum(["activate", "deactivate", "uninstall"]).optional(),
  version: z.string().optional(),
  approvePermissions: z.boolean().optional(),
  preserveData: z.boolean().optional().default(true),
  config: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "PLUGIN_LIFECYCLE",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = lifecycleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lifecycle request." },
      { status: 400 }
    );
  }

  const { action, pluginSlug } = parsed.data;

  try {
    if (action === "bulk") {
      const slugs = parsed.data.pluginSlugs || [];
      const sub = parsed.data.bulkAction;
      if (!slugs.length || !sub) {
        return NextResponse.json(
          { error: "Select at least one plugin and a bulk operation." },
          { status: 400 }
        );
      }

      const results: Array<{ slug: string; ok: boolean; error?: string }> = [];
      for (const s of slugs) {
        try {
          if (sub === "activate") {
            await activateInstalledPlugin({
              pluginSlug: s,
              approvePermissions: Boolean(parsed.data.approvePermissions),
              actorEmail: auth.session.email,
              actorRole: auth.session.role,
            });
          } else if (sub === "deactivate") {
            await deactivateInstalledPlugin({
              pluginSlug: s,
              actorEmail: auth.session.email,
              actorRole: auth.session.role,
            });
          } else if (sub === "uninstall") {
            await uninstallInstalledPlugin({
              pluginSlug: s,
              preserveData: parsed.data.preserveData,
              actorEmail: auth.session.email,
              actorRole: auth.session.role,
            });
          }
          results.push({ slug: s, ok: true });
        } catch (err) {
          results.push({
            slug: s,
            ok: false,
            error: err instanceof Error ? err.message : "Operation failed.",
          });
        }
      }
      return NextResponse.json({ bulkResults: results });
    }

    if (!pluginSlug) {
      return NextResponse.json(
        { error: "pluginSlug is required." },
        { status: 400 }
      );
    }

    if (action === "install" || action === "update") {
      const installation = await installPluginFromCatalog({
        pluginSlug,
        version: parsed.data.version,
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
      });
      return NextResponse.json({ installation });
    }

    if (action === "activate") {
      const res = await activateInstalledPlugin({
        pluginSlug,
        approvePermissions: Boolean(parsed.data.approvePermissions),
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
      });
      if (res.requiresPermissionApproval) {
        return NextResponse.json(res, { status: 202 });
      }
      return NextResponse.json(res);
    }

    if (action === "deactivate") {
      const installation = await deactivateInstalledPlugin({
        pluginSlug,
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
      });
      return NextResponse.json({ installation });
    }

    if (action === "rollback") {
      const installation = await rollbackInstalledPlugin({
        pluginSlug,
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
      });
      return NextResponse.json({ installation });
    }

    if (action === "uninstall") {
      await uninstallInstalledPlugin({
        pluginSlug,
        preserveData: parsed.data.preserveData,
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
      });
      return NextResponse.json({ success: true });
    }

    if (action === "configure") {
      const inst = await prisma.pluginInstallation.findUnique({
        where: {
          siteId_pluginSlug: { siteId: DEFAULT_SITE_ID, pluginSlug },
        },
      });
      if (!inst) {
        return NextResponse.json(
          { error: "Plugin installation not found." },
          { status: 404 }
        );
      }
      let currentCfg: Record<string, unknown> = {};
      try {
        currentCfg = JSON.parse(inst.configJson || "{}");
      } catch {
        currentCfg = {};
      }
      const incoming = { ...(parsed.data.config || {}) };
      const clearPass = incoming.clearSmtpPass === true;
      const clearResend = incoming.clearResendApiKey === true;
      delete incoming.clearSmtpPass;
      delete incoming.clearResendApiKey;

      const merged: Record<string, unknown> = { ...currentCfg, ...incoming };
      for (const secretKey of SECRET_CONFIG_KEYS) {
        const val = typeof incoming[secretKey] === "string" ? incoming[secretKey].trim() : "";
        if ((secretKey === "smtpPass" && clearPass) || (secretKey === "resendApiKey" && clearResend)) {
          merged[secretKey] = "";
        } else if (!val) {
          merged[secretKey] = currentCfg[secretKey] || "";
        } else if (secretKey === "smtpPass" && String(merged.smtpHost || "").includes("gmail")) {
          merged[secretKey] = val.replace(/\s+/g, "");
        } else {
          merged[secretKey] = val;
        }
      }

      const nextJson = JSON.stringify(merged);
      const installation = await prisma.pluginInstallation.update({
        where: { id: inst.id },
        data: { configJson: nextJson },
      });
      await prisma.cmsPlugin
        .updateMany({
          where: { slug: pluginSlug },
          data: { configJson: nextJson },
        })
        .catch(() => undefined);

      await logBuilderAudit({
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: "UPDATE",
        entityType: "PLUGIN_CONFIG",
        entityId: installation.id,
        summary: `Updated configuration for plugin "${pluginSlug}"`,
      });

      return NextResponse.json({ installation });
    }

    return NextResponse.json({ error: "Unsupported lifecycle action." }, { status: 400 });
  } catch (error) {
    console.error("Plugin lifecycle error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed executing plugin operation.",
      },
      { status: 400 }
    );
  }
}
