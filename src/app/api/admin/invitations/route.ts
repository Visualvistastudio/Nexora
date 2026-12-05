import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getAdminSession,
  generateInviteToken,
  hashInviteToken,
} from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";
import { sendAdminInvitationEmail } from "@/lib/email";
import { getSafeSiteUrl } from "@/lib/site-url";

const INVITATION_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  invitedByEmail: true,
  invitedByName: true,
  expiresAt: true,
  acceptedAt: true,
  revokedAt: true,
  createdAt: true,
} as const;

const createInvitationSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email address."),
  name: z.string().trim().max(80).optional().default(""),
  role: z.enum(["ADMIN", "EDITOR"]).default("ADMIN"),
});

function resolveRequestOrigin(req: Request): string {
  const originHeader = req.headers.get("origin")?.trim();
  if (originHeader && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/+$/, "");
  }
  const forwardedHost = req.headers.get("x-forwarded-host")?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim();
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto")?.trim() ||
      (host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");
    return `${proto}://${host}`;
  }
  return getSafeSiteUrl();
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const invitations = await prisma.adminInvitation.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: INVITATION_SELECT,
    });
    return NextResponse.json({ invitations });
  } catch (error) {
    console.error("Admin invitations list error:", error);
    return handleAdminMutationError(error, "Failed to load admin invitations.");
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "EDITOR") {
    return NextResponse.json(
      { error: "Only Owners and Admins can send team invitations." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid invitation details." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name;
  const role = parsed.data.role;

  try {
    const existingAdmin = await prisma.adminUser.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingAdmin) {
      return NextResponse.json(
        { error: "An admin account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date();
    // Revoke previous pending invites for the same email so only the newest invite token works.
    await prisma.adminInvitation.updateMany({
      where: {
        email,
        acceptedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });

    const rawToken = generateInviteToken();
    const tokenHash = hashInviteToken(rawToken);
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await prisma.adminInvitation.create({
      data: {
        email,
        name,
        role,
        tokenHash,
        invitedByEmail: session.email,
        invitedByName: session.name,
        expiresAt,
      },
      select: INVITATION_SELECT,
    });

    const inviteUrl = `${resolveRequestOrigin(req)}/admin/accept-invite?token=${encodeURIComponent(
      rawToken
    )}`;

    const emailResult = await sendAdminInvitationEmail({
      recipientEmail: email,
      recipientName: name,
      invitedByName: session.name,
      invitedByEmail: session.email,
      role,
      inviteUrl,
      expiresAt,
    });

    return NextResponse.json(
      { invitation, inviteUrl, emailResult },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create admin invitation error:", error);
    return handleAdminMutationError(
      error,
      "Failed to create admin invitation."
    );
  }
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "EDITOR") {
    return NextResponse.json(
      { error: "Only Owners and Admins can regenerate invitations." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) {
    return NextResponse.json(
      { error: "Missing invitation id." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.adminInvitation.findUnique({
      where: { id: body.id },
      select: INVITATION_SELECT,
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 }
      );
    }
    if (existing.acceptedAt) {
      return NextResponse.json(
        { error: "This invitation has already been accepted." },
        { status: 400 }
      );
    }
    if (existing.revokedAt) {
      return NextResponse.json(
        { error: "This invitation has been revoked. Send a fresh invite instead." },
        { status: 400 }
      );
    }

    const rawToken = generateInviteToken();
    const tokenHash = hashInviteToken(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await prisma.adminInvitation.update({
      where: { id: existing.id },
      data: {
        tokenHash,
        expiresAt,
        invitedByEmail: session.email,
        invitedByName: session.name,
      },
      select: INVITATION_SELECT,
    });

    const inviteUrl = `${resolveRequestOrigin(req)}/admin/accept-invite?token=${encodeURIComponent(
      rawToken
    )}`;

    const emailResult = await sendAdminInvitationEmail({
      recipientEmail: invitation.email,
      recipientName: invitation.name,
      invitedByName: session.name,
      invitedByEmail: session.email,
      role: invitation.role,
      inviteUrl,
      expiresAt,
    });

    return NextResponse.json({ invitation, inviteUrl, emailResult });
  } catch (error) {
    console.error("Resend admin invitation error:", error);
    return handleAdminMutationError(error, "Failed to refresh invitation.");
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "EDITOR") {
    return NextResponse.json(
      { error: "Only Owners and Admins can revoke invitations." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing invitation id." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.adminInvitation.findUnique({
      where: { id },
      select: { id: true, acceptedAt: true, revokedAt: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 }
      );
    }

    if (!existing.acceptedAt && !existing.revokedAt) {
      await prisma.adminInvitation.update({
        where: { id },
        data: { revokedAt: new Date() },
      });
    } else {
      await prisma.adminInvitation.delete({ where: { id } });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Revoke admin invitation error:", error);
    return handleAdminMutationError(error, "Failed to update invitation.");
  }
}
