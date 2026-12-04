import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getEmailTransportStatus, sendEnquiryNotification } from "@/lib/email";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ transport: getEmailTransportStatus() });
}

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = getEmailTransportStatus();
  const result = await sendEnquiryNotification({
    referenceCode: `NX-TEST-${new Date().getHours()}${new Date().getMinutes()}`,
    fullName: "Nexora SMTP Test",
    email: status.destinationEmail,
    company: "Nexora Studio Diagnostics",
    websiteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    businessType: "Other",
    mainChallenge: "Email delivery verification",
    servicesRequested: ["SMTP / Resend Test"],
    conditionalDetails: { Transport: status.activeTransport },
    projectDescription:
      "Automated test notification triggered from /admin to verify enquiry email delivery.",
    desiredOutcome: `Confirm inbox delivery to ${status.destinationEmail}`,
    recipientEmail: status.destinationEmail,
  });

  return NextResponse.json(
    { result, transport: status },
    { status: result.status === "SENT" ? 200 : 400 }
  );
}
