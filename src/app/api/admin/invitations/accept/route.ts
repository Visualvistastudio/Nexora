import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashInviteToken,
  hashPassword,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";

const acceptSchema = z.object({
  token: z.string().trim().min(10, "Invalid invitation link."),
  name: z.string().trim().min(2, "Please enter your full name.").max(80),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
});

async function loadValidInvitation(token: string) {
  const tokenHash = hashInviteToken(token);
  const invitation = await prisma.adminInvitation.findUnique({
    where: { tokenHash },
  });

  if (!invitation) {
    return { ok: false as const, status: 404, error: "Invitation link is invalid or no longer exists." };
  }
  if (invitation.revokedAt) {
    return { ok: false as const, status: 410, error: "This invitation has been revoked by an administrator." };
  }
  if (invitation.acceptedAt) {
    return { ok: false as const, status: 410, error: "This invitation has already been accepted. Please sign in at /admin/login." };
  }
  if (invitation.expiresAt.getTime() < Date.now()) {
    return { ok: false as const, status: 410, error: "This invitation link has expired. Ask an admin to resend a fresh invitation." };
  }

  const existingUser = await prisma.adminUser.findUnique({
    where: { email: invitation.email.toLowerCase() },
    select: { id: true },
  });
  if (existingUser) {
    return { ok: false as const, status: 409, error: "An admin account for this email already exists." };
  }

  return { ok: true as const, invitation };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token")?.trim() || "";
  if (!token) {
    return NextResponse.json(
      { valid: false, error: "Missing invitation token." },
      { status: 400 }
    );
  }

  try {
    const check = await loadValidInvitation(token);
    if (!check.ok) {
      return NextResponse.json(
        { valid: false, error: check.error },
        { status: check.status }
      );
    }

    return NextResponse.json({
      valid: true,
      invitation: {
        email: check.invitation.email,
        name: check.invitation.name,
        role: check.invitation.role,
        invitedByName: check.invitation.invitedByName,
        invitedByEmail: check.invitation.invitedByEmail,
        expiresAt: check.invitation.expiresAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Verify invitation error:", error);
    return handleAdminMutationError(error, "Unable to validate invitation.");
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid submission." },
      { status: 400 }
    );
  }

  try {
    const check = await loadValidInvitation(parsed.data.token);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const invite = check.invitation;
    const now = new Date();
    const email = invite.email.toLowerCase();
    const passwordHash = hashPassword(parsed.data.password);

    const createdUser = await prisma.$transaction(async (tx) => {
      const freshInvite = await tx.adminInvitation.findUnique({
        where: { id: invite.id },
      });
      if (
        !freshInvite ||
        freshInvite.acceptedAt ||
        freshInvite.revokedAt ||
        freshInvite.expiresAt.getTime() < Date.now()
      ) {
        throw new Error("INVITE_NO_LONGER_VALID");
      }

      const duplicate = await tx.adminUser.findUnique({
        where: { email },
        select: { id: true },
      });
      if (duplicate) {
        throw new Error("ADMIN_ALREADY_EXISTS");
      }

      const admin = await tx.adminUser.create({
        data: {
          email,
          name: parsed.data.name,
          passwordHash,
          role: invite.role,
          isActive: true,
          invitedByEmail: invite.invitedByEmail,
          joinedAt: now,
          lastLoginAt: now,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      });

      await tx.adminInvitation.update({
        where: { id: invite.id },
        data: { acceptedAt: now },
      });

      return admin;
    });

    const sessionToken = createSessionToken({
      userId: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      role: createdUser.role,
    });

    const response = NextResponse.json(
      {
        success: true,
        user: {
          email: createdUser.email,
          name: createdUser.name,
          role: createdUser.role,
        },
      },
      { status: 201 }
    );

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.url.startsWith("https://");

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: "/",
    });

    return response;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVITE_NO_LONGER_VALID") {
        return NextResponse.json(
          { error: "This invitation is no longer valid." },
          { status: 410 }
        );
      }
      if (error.message === "ADMIN_ALREADY_EXISTS") {
        return NextResponse.json(
          { error: "An admin account with this email already exists." },
          { status: 409 }
        );
      }
    }
    console.error("Accept admin invitation error:", error);
    return handleAdminMutationError(error, "Could not complete registration.");
  }
}
