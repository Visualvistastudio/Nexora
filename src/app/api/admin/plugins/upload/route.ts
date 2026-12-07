import { NextResponse } from "next/server";
import { authorizeAdminAction } from "@/lib/permissions";
import { handleAdminMutationError } from "@/lib/api-errors";
import { validateUploadedPluginZip } from "@/lib/plugins-sdk/zip-validator";
import {
  installPluginFromCatalog,
  registerValidatedZipPackage,
} from "@/lib/plugins-sdk/service";

export async function POST(req: Request) {
  const auth = await authorizeAdminAction("plugins:manage", {
    entityType: "PLUGIN_UPLOAD",
  });
  if (!auth.ok) return auth.response;

  let buffer: Buffer | null = null;
  let dryRun = false;
  let autoInstall = false;
  let isPrivate = true;

  const contentType = req.headers.get("content-type") || "";
  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      dryRun = String(formData.get("dryRun") || "false") === "true";
      autoInstall = String(formData.get("autoInstall") || "false") === "true";
      isPrivate = String(formData.get("isPrivate") || "true") !== "false";

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Please attach a valid .zip plugin archive." },
          { status: 400 }
        );
      }
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      const body = (await req.json().catch(() => null)) as {
        base64Zip?: string;
        dryRun?: boolean;
        autoInstall?: boolean;
        isPrivate?: boolean;
      } | null;
      if (!body?.base64Zip) {
        return NextResponse.json(
          { error: "ZIP payload is required." },
          { status: 400 }
        );
      }
      dryRun = Boolean(body.dryRun);
      autoInstall = Boolean(body.autoInstall);
      isPrivate = body.isPrivate !== false;
      buffer = Buffer.from(body.base64Zip, "base64");
    }

    const report = await validateUploadedPluginZip(buffer);

    if (dryRun) {
      return NextResponse.json({
        dryRun: true,
        report,
        registered: null,
      });
    }

    if (report.packageKind === "WORDPRESS_PHP") {
      const registered = await registerValidatedZipPackage({
        report,
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        isPrivate: true,
      });
      return NextResponse.json({
        dryRun: false,
        report,
        registered,
        installation: null,
      });
    }

    if (!report.ok) {
      return NextResponse.json(
        {
          error: report.errors[0] || "Uploaded plugin package failed security or manifest checks.",
          report,
        },
        { status: 422 }
      );
    }

    const registered = await registerValidatedZipPackage({
      report,
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      isPrivate,
    });

    let installation = null;
    if (autoInstall && registered.ok) {
      installation = await installPluginFromCatalog({
        pluginSlug: registered.slug,
        version: registered.version,
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
      });
    }

    return NextResponse.json(
      {
        dryRun: false,
        report,
        registered,
        installation,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Plugin ZIP upload error:", error);
    return handleAdminMutationError(error, "Failed processing plugin ZIP package.");
  }
}
