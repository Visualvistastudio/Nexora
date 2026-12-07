import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { saveUploadedMediaAsset } from "@/lib/media-library";
import { logBuilderAudit } from "@/lib/permissions";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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
      uploadedBy: session.email,
    });

    await logBuilderAudit({
      actorEmail: session.email,
      actorRole: session.role,
      action: "CREATE",
      entityType: "MEDIA",
      entityId: asset.id,
      summary: `Uploaded "${asset.title}" (${asset.kind}) via upload endpoint`,
    }).catch(() => undefined);

    return NextResponse.json({ url: asset.url, asset }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to upload file.";
    console.error("Upload error:", error);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
