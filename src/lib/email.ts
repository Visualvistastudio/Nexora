interface EnquiryEmailPayload {
  referenceCode: string;
  fullName: string;
  email: string;
  company: string;
  websiteUrl?: string;
  phone?: string;
  businessType: string;
  businessStage?: string;
  industry?: string;
  mainChallenge: string;
  servicesRequested: string[];
  conditionalDetails: Record<string, string>;
  projectDescription: string;
  desiredOutcome: string;
  budgetRange?: string;
  preferredTimeline?: string;
  recipientEmail?: string;
}

export interface EmailSendResult {
  status: "SENT" | "SKIPPED_NO_KEY" | "FAILED";
  detail: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendEnquiryNotification(
  payload: EnquiryEmailPayload
): Promise<EmailSendResult> {
  const destination =
    payload.recipientEmail ||
    process.env.ENQUIRY_NOTIFICATION_EMAIL ||
    "stackcodesign@gmail.com";

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Nexora Agency <onboarding@resend.dev>";

  const subject = `[Nexora Enquiry ${payload.referenceCode}] ${payload.company} — ${payload.businessType}`;

  const conditionalEntries = Object.entries(payload.conditionalDetails || {})
    .filter(([, v]) => Boolean(v && v.trim()))
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">${escapeHtml(k)}</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(v)}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;background:#F7F5EF;padding:28px;color:#252525;">
      <div style="background:#24132F;color:#FFFFFF;padding:24px;border-radius:12px;">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.12em;color:#D5F36A;text-transform:uppercase;">New Project Enquiry • ${escapeHtml(payload.referenceCode)}</p>
        <h1 style="margin:0;font-size:24px;line-height:1.25;">${escapeHtml(payload.company)} (${escapeHtml(payload.businessType)})</h1>
      </div>
      <div style="background:#FFFFFF;margin-top:20px;padding:24px;border:1px solid #25252522;border-radius:12px;">
        <h2 style="margin-top:0;font-size:16px;color:#24132F;">Contact & Business Overview</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Full Name</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.fullName)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Email</td><td style="padding:6px 10px;border:1px solid #e5e2dc;"><a href="mailto:${escapeHtml(payload.email)}">${escapeHtml(payload.email)}</a></td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Company</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.company)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Website</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.websiteUrl || "Not provided")}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Phone</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.phone || "Not provided")}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Business Type</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.businessType)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Stage / Industry</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.businessStage || "—")} / ${escapeHtml(payload.industry || "—")}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Main Challenge</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.mainChallenge)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Services Required</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.servicesRequested.join(", "))}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Budget Range</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.budgetRange || "Not specified")}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e5e2dc;font-weight:600;">Timeline</td><td style="padding:6px 10px;border:1px solid #e5e2dc;">${escapeHtml(payload.preferredTimeline || "Not specified")}</td></tr>
          ${conditionalEntries}
        </table>
        <h3 style="margin:20px 0 8px;font-size:15px;color:#24132F;">Project Description</h3>
        <p style="margin:0;white-space:pre-line;font-size:14px;line-height:1.6;">${escapeHtml(payload.projectDescription)}</p>
        <h3 style="margin:16px 0 8px;font-size:15px;color:#24132F;">Desired Business Outcome</h3>
        <p style="margin:0;white-space:pre-line;font-size:14px;line-height:1.6;">${escapeHtml(payload.desiredOutcome)}</p>
      </div>
    </div>
  `;

  const text = [
    `New Nexora Project Enquiry (${payload.referenceCode})`,
    `To: ${destination}`,
    `Name: ${payload.fullName}`,
    `Email: ${payload.email}`,
    `Company: ${payload.company}`,
    `Website: ${payload.websiteUrl || "N/A"}`,
    `Phone: ${payload.phone || "N/A"}`,
    `Business Type: ${payload.businessType}`,
    `Stage / Industry: ${payload.businessStage || "N/A"} / ${payload.industry || "N/A"}`,
    `Main Challenge: ${payload.mainChallenge}`,
    `Services: ${payload.servicesRequested.join(", ")}`,
    `Budget: ${payload.budgetRange || "N/A"}`,
    `Timeline: ${payload.preferredTimeline || "N/A"}`,
    `Details: ${JSON.stringify(payload.conditionalDetails)}`,
    "",
    "Project Description:",
    payload.projectDescription,
    "",
    "Desired Business Outcome:",
    payload.desiredOutcome,
  ].join("\n");

  if (!apiKey) {
    console.info(
      `[Nexora Email Fallback] RESEND_API_KEY is not configured. Intended recipient: ${destination}\n${text}`
    );
    return {
      status: "SKIPPED_NO_KEY",
      detail: `Saved to CMS database. Configure RESEND_API_KEY in .env to dispatch live emails to ${destination}.`,
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [destination],
        reply_to: payload.email,
        subject,
        html,
        text,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };

    if (!response.ok) {
      return {
        status: "FAILED",
        detail: data?.message || `Resend returned HTTP ${response.status}`,
      };
    }

    return {
      status: "SENT",
      detail: data?.id
        ? `Dispatched to ${destination} (Resend ID: ${data.id})`
        : `Dispatched to ${destination}`,
    };
  } catch (error) {
    return {
      status: "FAILED",
      detail:
        error instanceof Error
          ? error.message
          : "Unknown Resend transport error",
    };
  }
}
