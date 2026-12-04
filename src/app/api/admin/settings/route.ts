import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "global" },
    });
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Settings load error:", error);
    return handleAdminMutationError(error, "Failed to load site settings.");
  }
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const allowedStrings = [
    "agencyName",
    "tagline",
    "heroEyebrow",
    "heroHeadline",
    "heroSubheadline",
    "primaryCtaLabel",
    "secondaryCtaLabel",
    "announcementText",
    "announcementHref",
    "contactEmail",
    "notificationEmail",
    "contactPhone",
    "businessAddress",
    "footerDescription",
    "defaultSeoTitle",
    "defaultSeoDescription",
    "aboutStoryContent",
    "privacyPolicyContent",
    "termsContent",
    "cookiePolicyContent",
  ] as const;

  const data: Record<string, unknown> = {};
  for (const field of allowedStrings) {
    if (typeof body[field] === "string") {
      data[field] = body[field];
    }
  }
  if (typeof body.announcementEnabled === "boolean") {
    data.announcementEnabled = body.announcementEnabled;
  }
  if (body.socialLinks && typeof body.socialLinks === "object") {
    data.socialLinks = JSON.stringify(body.socialLinks);
  }
  if (Array.isArray(body.budgetOptions)) {
    data.budgetOptions = JSON.stringify(body.budgetOptions);
  }
  if (Array.isArray(body.timelineOptions)) {
    data.timelineOptions = JSON.stringify(body.timelineOptions);
  }

  try {
    const updated = await prisma.siteSettings.upsert({
      where: { id: "global" },
      update: data,
      create: { id: "global", ...data },
    });

    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error("Settings update error:", error);
    return handleAdminMutationError(error, "Failed to update site settings.");
  }
}
