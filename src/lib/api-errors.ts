import { NextResponse } from "next/server";

/**
 * Translates Prisma and database availability errors from admin mutation routes
 * into explicit HTTP status codes and user-actionable messages.
 */
export function handleAdminMutationError(
  error: unknown,
  fallbackMessage: string
) {
  const errorName =
    error instanceof Error
      ? error.name
      : typeof error === "object" && error !== null && "name" in error
      ? String((error as { name?: unknown }).name)
      : "";
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const message =
    error instanceof Error ? error.message : String(error ?? "");

  if (code === "P2002") {
    return NextResponse.json(
      { error: "An entry with this unique identifier or slug already exists." },
      { status: 409 }
    );
  }

  if (code === "P2003") {
    return NextResponse.json(
      { error: "Referenced related item was not found." },
      { status: 400 }
    );
  }

  if (code === "P2025") {
    return NextResponse.json(
      { error: "The requested record no longer exists." },
      { status: 404 }
    );
  }

  const lower = message.toLowerCase();
  const isDatabaseUnavailable =
    errorName === "PrismaClientInitializationError" ||
    code === "P1001" ||
    code === "P1002" ||
    code === "P1003" ||
    code === "P2021" ||
    lower.includes("sqlite_readonly") ||
    lower.includes("read-only") ||
    lower.includes("readonly database") ||
    lower.includes("unable to open the database file") ||
    lower.includes("unable to open database file") ||
    lower.includes("error code 14") ||
    lower.includes("no such table") ||
    lower.includes("erofs") ||
    lower.includes("environment variable not found: database_url") ||
    lower.includes("can't reach database server");

  if (isDatabaseUnavailable) {
    return NextResponse.json(
      {
        error:
          "Database storage is unavailable or read-only in this environment. Configure a writable DATABASE_URL (PostgreSQL) to persist admin changes.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function parseOptionalDate(
  value: string | null | undefined,
  fallbackDate?: Date | null
): Date | null {
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = new Date(value.trim());
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return fallbackDate ?? null;
}
