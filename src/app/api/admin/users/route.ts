import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { handleAdminMutationError } from "@/lib/api-errors";

const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  invitedByEmail: true,
  joinedAt: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

const createUserSchema = z.object({
  email: z.string().trim().email("Valid email address is required."),
  name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(80),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  role: z.enum(["ADMIN", "EDITOR"]).default("ADMIN"),
});

const patchUserSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["ADMIN", "EDITOR"]).optional(),
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await prisma.adminUser.findMany({
      orderBy: [{ joinedAt: "asc" }],
      select: ADMIN_USER_SELECT,
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error("Admin users list error:", error);
    return handleAdminMutationError(error, "Failed to load admin users.");
  }
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "EDITOR") {
    return NextResponse.json(
      { error: "Only Owners and Admins can create admin accounts." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid admin user data." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await prisma.adminUser.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An admin account with this email already exists." },
        { status: 409 }
      );
    }

    const user = await prisma.adminUser.create({
      data: {
        email,
        name: parsed.data.name,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        isActive: true,
        invitedByEmail: session.email,
        joinedAt: new Date(),
        lastLoginAt: null,
      },
      select: ADMIN_USER_SELECT,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Create admin user error:", error);
    return handleAdminMutationError(error, "Failed to create admin user.");
  }
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "EDITOR") {
    return NextResponse.json(
      { error: "Only Owners and Admins can update team access." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  try {
    const target = await prisma.adminUser.findUnique({
      where: { id: parsed.data.id },
      select: ADMIN_USER_SELECT,
    });
    if (!target) {
      return NextResponse.json(
        { error: "Admin user not found." },
        { status: 404 }
      );
    }

    const isSelf = target.email.toLowerCase() === session.email.toLowerCase();
    if (isSelf && parsed.data.isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own active admin account." },
        { status: 400 }
      );
    }
    if (target.role === "OWNER") {
      if (parsed.data.isActive === false || parsed.data.role) {
        return NextResponse.json(
          { error: "Primary owner role and active status cannot be revoked." },
          { status: 400 }
        );
      }
    }

    const updateData: { role?: string; isActive?: boolean; name?: string } = {};
    if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
    if (parsed.data.isActive !== undefined)
      updateData.isActive = parsed.data.isActive;
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;

    const user = await prisma.adminUser.update({
      where: { id: target.id },
      data: updateData,
      select: ADMIN_USER_SELECT,
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Update admin user error:", error);
    return handleAdminMutationError(error, "Failed to update admin user.");
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "EDITOR") {
    return NextResponse.json(
      { error: "Only Owners and Admins can remove admin accounts." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing admin user id." }, { status: 400 });
  }

  try {
    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, email: true, role: true },
    });
    if (!target) {
      return NextResponse.json(
        { error: "Admin user not found." },
        { status: 404 }
      );
    }
    if (target.email.toLowerCase() === session.email.toLowerCase()) {
      return NextResponse.json(
        { error: "You cannot remove your own currently signed-in account." },
        { status: 400 }
      );
    }
    if (target.role === "OWNER") {
      return NextResponse.json(
        { error: "The primary owner account cannot be deleted." },
        { status: 400 }
      );
    }

    await prisma.adminUser.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete admin user error:", error);
    return handleAdminMutationError(error, "Failed to remove admin user.");
  }
}
