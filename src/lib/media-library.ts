import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export type MediaAssetKind = "IMAGE" | "VIDEO" | "ICON" | "MODEL_3D" | "DOCUMENT";

export interface SafeMediaAsset {
  id: string;
  title: string;
  filename: string;
  mimeType: string;
  kind: string;
  sizeBytes: number;
  url: string;
  altText: string;
  caption: string;
  source: string;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

const EXT_INFO: Record<string, { mime: string; kind: MediaAssetKind }> = {
  ".png": { mime: "image/png", kind: "IMAGE" },
  ".jpg": { mime: "image/jpeg", kind: "IMAGE" },
  ".jpeg": { mime: "image/jpeg", kind: "IMAGE" },
  ".webp": { mime: "image/webp", kind: "IMAGE" },
  ".gif": { mime: "image/gif", kind: "IMAGE" },
  ".avif": { mime: "image/avif", kind: "IMAGE" },
  ".svg": { mime: "image/svg+xml", kind: "ICON" },
  ".ico": { mime: "image/x-icon", kind: "ICON" },
  ".mp4": { mime: "video/mp4", kind: "VIDEO" },
  ".webm": { mime: "video/webm", kind: "VIDEO" },
  ".mov": { mime: "video/quicktime", kind: "VIDEO" },
  ".glb": { mime: "model/gltf-binary", kind: "MODEL_3D" },
  ".gltf": { mime: "model/gltf+json", kind: "MODEL_3D" },
  ".pdf": { mime: "application/pdf", kind: "DOCUMENT" },
};

export const MAX_MEDIA_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB

const BUILTIN_PUBLIC_FILES = [
  { url: "/images/work/velora-beauty.jpg", title: "Velora Beauty Showcase", kind: "IMAGE" as const },
  { url: "/images/work/velora-beauty.svg", title: "Velora Beauty Artwork", kind: "IMAGE" as const },
  { url: "/images/work/aurelle-studio.jpg", title: "Aurelle Studio Showcase", kind: "IMAGE" as const },
  { url: "/images/work/aurelle-studio.svg", title: "Aurelle Studio Artwork", kind: "IMAGE" as const },
  { url: "/images/work/northstar-consulting.svg", title: "Northstar Consulting Artwork", kind: "IMAGE" as const },
  { url: "/images/insights/shopify-conversion.svg", title: "Shopify Conversion Article Visual", kind: "IMAGE" as const },
  { url: "/images/insights/klaviyo-lifecycle.svg", title: "Klaviyo Lifecycle Article Visual", kind: "IMAGE" as const },
  { url: "/images/insights/b2b-lead-system.svg", title: "B2B Lead System Article Visual", kind: "IMAGE" as const },
  { url: "/globe.svg", title: "Globe Vector Icon", kind: "ICON" as const },
  { url: "/file.svg", title: "File Vector Icon", kind: "ICON" as const },
  { url: "/window.svg", title: "Window Frame Icon", kind: "ICON" as const },
];

export const SAFE_MEDIA_SELECT = {
  id: true,
  title: true,
  filename: true,
  mimeType: true,
  kind: true,
  sizeBytes: true,
  url: true,
  altText: true,
  caption: true,
  source: true,
  uploadedBy: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function serializeMediaRow(row: {
  id: string;
  title: string;
  filename: string;
  mimeType: string;
  kind: string;
  sizeBytes: number;
  url: string;
  altText: string;
  caption: string;
  source: string;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}): SafeMediaAsset {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureBuiltInMediaIndexed(): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  try {
    for (const item of BUILTIN_PUBLIC_FILES) {
      const ext = path.extname(item.url).toLowerCase();
      const meta = EXT_INFO[ext] || { mime: "image/svg+xml", kind: item.kind };
      let sizeBytes = 0;
      try {
        const diskPath = path.join(process.cwd(), "public", item.url.replace(/^\//, ""));
        const st = await fs.stat(diskPath);
        sizeBytes = st.size;
      } catch {
        sizeBytes = 0;
      }
      await prisma.mediaAsset.upsert({
        where: { url: item.url },
        update: {},
        create: {
          title: item.title,
          filename: path.basename(item.url),
          mimeType: meta.mime,
          kind: item.kind,
          sizeBytes,
          url: item.url,
          altText: item.title,
          caption: "Built-in website media",
          dataBase64: "",
          source: "WEBSITE",
          uploadedBy: "system",
        },
      });
    }
  } catch {
    // Non-fatal fallback
  }
}

export async function listMediaAssets(params?: {
  kind?: string;
  q?: string;
}): Promise<SafeMediaAsset[]> {
  if (!process.env.DATABASE_URL) {
    return BUILTIN_PUBLIC_FILES.map((item, i) => ({
      id: `builtin-${i}`,
      title: item.title,
      filename: path.basename(item.url),
      mimeType: item.url.endsWith(".jpg") ? "image/jpeg" : "image/svg+xml",
      kind: item.kind,
      sizeBytes: 0,
      url: item.url,
      altText: item.title,
      caption: "Built-in website media",
      source: "WEBSITE",
      uploadedBy: "system",
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    }));
  }

  await ensureBuiltInMediaIndexed();
  const rows = await prisma.mediaAsset.findMany({
    select: SAFE_MEDIA_SELECT,
    orderBy: [{ source: "asc" }, { createdAt: "desc" }],
  });

  const q = params?.q?.trim().toLowerCase() || "";
  const kindFilter = params?.kind?.trim().toUpperCase() || "ALL";

  return rows
    .filter((r) => {
      if (kindFilter !== "ALL" && r.kind !== kindFilter) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.filename.toLowerCase().includes(q) &&
        !r.altText.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .map(serializeMediaRow);
}

export async function saveUploadedMediaAsset(params: {
  file: File;
  title?: string;
  altText?: string;
  uploadedBy: string;
}): Promise<SafeMediaAsset> {
  const { file } = params;
  if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
    throw new Error("File exceeds the 12 MB upload limit.");
  }

  const ext = path.extname(file.name).toLowerCase();
  const info = EXT_INFO[ext];
  if (!info) {
    throw new Error(
      "Unsupported file format. Upload PNG, JPG, WEBP, GIF, SVG, ICO, MP4, WEBM, MOV, GLB, GLTF, or PDF."
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || info.mime;
  const base64 = bytes.toString("base64");
  const cleanBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "media";
  const uniqueSuffix = crypto.randomBytes(4).toString("hex");
  const filename = `${cleanBase}-${uniqueSuffix}${ext}`;
  const displayTitle = params.title?.trim() || path.basename(file.name, ext);

  if (!process.env.DATABASE_URL) {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), bytes);
    const now = new Date().toISOString();
    return {
      id: `local-${uniqueSuffix}`,
      title: displayTitle,
      filename,
      mimeType,
      kind: info.kind,
      sizeBytes: file.size,
      url: `/uploads/${filename}`,
      altText: params.altText?.trim() || displayTitle,
      caption: "",
      source: "UPLOAD",
      uploadedBy: params.uploadedBy,
      createdAt: now,
      updatedAt: now,
    };
  }

  // Write DB-first URL so uploaded assets ALWAYS resolve across dev, production `next start`, and serverless hosts
  const pending = await prisma.mediaAsset.create({
    data: {
      title: displayTitle,
      filename,
      mimeType,
      kind: info.kind,
      sizeBytes: file.size,
      url: `/api/media/pending-${uniqueSuffix}`,
      altText: params.altText?.trim() || displayTitle,
      caption: "",
      dataBase64: base64,
      source: "UPLOAD",
      uploadedBy: params.uploadedBy,
    },
  });

  const finalUrl = `/api/media/${pending.id}`;
  const updated = await prisma.mediaAsset.update({
    where: { id: pending.id },
    data: { url: finalUrl },
    select: SAFE_MEDIA_SELECT,
  });

  // Also mirror to public/uploads on writable local filesystem as a convenience copy
  try {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), bytes);
  } catch {
    // Ignore on read-only serverless disks; /api/media/[id] serves directly from database
  }

  return serializeMediaRow(updated);
}
