import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const asset = await prisma.mediaAsset.findUnique({
      where: { id },
      select: {
        id: true,
        filename: true,
        mimeType: true,
        dataBase64: true,
        url: true,
      },
    });

    if (!asset || !asset.dataBase64) {
      return NextResponse.json({ error: "Media binary not found" }, { status: 404 });
    }

    const buffer = Buffer.from(asset.dataBase64, "base64");
    const isSvg = asset.mimeType.includes("svg");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType || "application/octet-stream",
        "Content-Length": String(buffer.length),
        "Content-Disposition": `inline; filename="${asset.filename.replace(/"/g, "")}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(isSvg ? { "Content-Security-Policy": "default-src 'none'; sandbox" } : {}),
      },
    });
  } catch (err) {
    console.error("Serve media binary error:", err);
    return NextResponse.json({ error: "Failed loading media" }, { status: 500 });
  }
}
