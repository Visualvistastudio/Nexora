import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { ENQUIRY_STATUSES } from "@/lib/constants";
import { handleAdminMutationError } from "@/lib/api-errors";

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    id?: string;
    status?: string;
    internalNotes?: string;
  } | null;

  if (!body?.id) {
    return NextResponse.json({ error: "Missing enquiry id." }, { status: 400 });
  }

  const updateData: { status?: string; internalNotes?: string } = {};
  if (typeof body.status === "string") {
    if (!ENQUIRY_STATUSES.includes(body.status as (typeof ENQUIRY_STATUSES)[number])) {
      return NextResponse.json({ error: "Invalid enquiry status." }, { status: 400 });
    }
    updateData.status = body.status;
  }
  if (typeof body.internalNotes === "string") {
    updateData.internalNotes = body.internalNotes;
  }

  try {
    const updated = await prisma.enquiry.update({
      where: { id: body.id },
      data: updateData,
    });

    return NextResponse.json({ enquiry: updated });
  } catch (error) {
    console.error("Enquiry update error:", error);
    return handleAdminMutationError(error, "Failed to update enquiry.");
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing enquiry id." }, { status: 400 });
  }

  try {
    await prisma.enquiry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Enquiry delete error:", error);
    return handleAdminMutationError(error, "Failed to delete enquiry.");
  }
}
