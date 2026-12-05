import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getEmailTransportStatus, sendEnquiryNotification } from "@/lib/email";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ transport: await getEmailTransportStatus() });
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { to?: string } | null;
  const status = await getEmailTransportStatus();
  const targetEmail =
    body?.to?.trim() || status.destinationEmail || "stackcodesign@gmail.com";

  const result = await sendEnquiryNotification({
    referenceCode: `NX-TEST-${new Date().getHours()}${new Date().getMinutes()}`,
    fullName: "Nexora SMTP Test",
    email: targetEmail,
    company: "Nexora Studio Diagnostics",
    websiteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    businessType: "Other",
    mainChallenge: "Email delivery verification",
    servicesRequested: ["SMTP Plugin Test"],
    conditionalDetails: {
      Transport: status.activeTransport,
      ConfigSource: status.source,
    },
    projectDescription:
      "Automated test notification triggered from /admin to verify SMTP delivery.",
    desiredOutcome: `Confirm inbox delivery to ${targetEmail}`,
    recipientEmail: targetEmail,
  });

  return NextResponse.json(
    { result, transport: status },
    { status: result.status === "SENT" ? 200 : 400 }
  );
}
