import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  verifyPassword,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";

function safeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;

    const email = body?.email?.trim().toLowerCase();
    const password = body?.password;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    let authedUser: {
      id: string;
      email: string;
      name: string;
      role: string;
    } | null = null;

    let checkedDb = false;

    if (process.env.DATABASE_URL) {
      try {
        await ensureDatabaseSeededIfEmpty();
        const user = await prisma.adminUser.findUnique({ where: { email } });
        checkedDb = true;
        if (user) {
          if (!user.isActive) {
            return NextResponse.json(
              {
                error:
                  "This admin account has been deactivated. Contact a workspace owner.",
              },
              { status: 403 }
            );
          }

          const envEmail = (
            process.env.ADMIN_EMAIL || "stackcodesign@gmail.com"
          ).toLowerCase();
          const envPassword = process.env.ADMIN_PASSWORD;
          const matchesEnvOverride =
            Boolean(envPassword) &&
            safeTextEqual(email, envEmail) &&
            safeTextEqual(password, envPassword || "");

          if (verifyPassword(password, user.passwordHash) || matchesEnvOverride) {
            await prisma.adminUser
              .update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
              })
              .catch(() => undefined);

            authedUser = {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
            };
          }
        }
      } catch {
        checkedDb = false;
      }
    }

    if (!checkedDb) {
      const envEmail = (
        process.env.ADMIN_EMAIL || "stackcodesign@gmail.com"
      ).toLowerCase();
      const envPassword =
        process.env.ADMIN_PASSWORD || "nexora-admin-change-me";
      if (safeTextEqual(email, envEmail) && safeTextEqual(password, envPassword)) {
        authedUser = {
          id: "env-admin",
          email: envEmail,
          name: "Nexora Admin",
          role: "ADMIN",
        };
      }
    }

    if (!authedUser) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = createSessionToken({
      userId: authedUser.id,
      email: authedUser.email,
      name: authedUser.name,
      role: authedUser.role,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        email: authedUser.email,
        name: authedUser.name,
        role: authedUser.role,
      },
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.url.startsWith("https://");

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 500 }
    );
  }
}
