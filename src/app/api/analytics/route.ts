import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyticsEventSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = analyticsEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    if (process.env.DATABASE_URL) {
      try {
        await prisma.analyticsEvent.create({
          data: {
            eventName: parsed.data.eventName,
            path: parsed.data.path,
            audience: parsed.data.audience,
            label: parsed.data.label,
            metadata: JSON.stringify(parsed.data.metadata || {}),
            sessionId: parsed.data.sessionId,
          },
        });
      } catch {
        return NextResponse.json({ ok: true, persisted: false }, { status: 201 });
      }
    }

    return NextResponse.json({ ok: true, persisted: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: true, persisted: false }, { status: 201 });
  }
}
