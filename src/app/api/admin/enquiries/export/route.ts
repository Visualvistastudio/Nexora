import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

function csvEscape(val: unknown): string {
  const str = String(val ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get("status") || "";

  const enquiries = await prisma.enquiry.findMany({
    where: statusFilter && statusFilter !== "ALL" ? { status: statusFilter } : undefined,
    orderBy: [{ createdAt: "desc" }],
  });

  const headers = [
    "Reference",
    "Date",
    "Status",
    "Full Name",
    "Email",
    "Company",
    "Website",
    "Phone",
    "Business Type",
    "Industry",
    "Main Challenge",
    "Services",
    "Budget",
    "Timeline",
    "Email Delivery",
  ];

  const rows = enquiries.map((e) =>
    [
      e.referenceCode,
      e.createdAt.toISOString(),
      e.status,
      e.fullName,
      e.email,
      e.company,
      e.websiteUrl,
      e.phone,
      e.businessType,
      e.industry,
      e.mainChallenge,
      e.servicesRequested,
      e.budgetRange,
      e.preferredTimeline,
      e.emailDeliveryStatus,
    ]
      .map(csvEscape)
      .join(",")
  );

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nexora-enquiries-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
