import { NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { getAdminSession } from "@/lib/auth";

const ALLOWED_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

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

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 5 MB limit." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { error: "Unsupported file format. Use PNG, JPG, WEBP, SVG, or GIF." },
        { status: 400 }
      );
    }

    const safeBase = path
      .basename(file.name, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .slice(0, 40);
    const uniqueName = `${safeBase || "upload"}-${crypto
      .randomBytes(4)
      .toString("hex")}${ext}`;

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(uploadDir, uniqueName), bytes);

    return NextResponse.json({ url: `/uploads/${uniqueName}` }, { status: 201 });
  } catch (error) {
    console.error("Upload error:", error);
    const isReadOnly =
      error instanceof Error && error.message.includes("EROFS");
    return NextResponse.json(
      {
        error: isReadOnly
          ? "Local disk storage is read-only on this host; enter a hosted image URL instead."
          : "Failed to save file.",
      },
      { status: 500 }
    );
  }
}
