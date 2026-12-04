import nodemailer from "nodemailer";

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
  transport: "SMTP" | "RESEND" | "NONE";
  detail: string;
}

export function getEmailTransportStatus() {
  const smtpPass =
    process.env.SMTP_PASS?.trim() || process.env.GMAIL_APP_PASSWORD?.trim();
  const smtpUser =
    process.env.SMTP_USER?.trim() ||
    process.env.ENQUIRY_NOTIFICATION_EMAIL?.trim() ||
    "stackcodesign@gmail.com";
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT?.trim() || "465");
  const resendKey = process.env.RESEND_API_KEY?.trim();

  return {
    smtpConfigured: Boolean(smtpPass && smtpUser),
    smtpHost,
    smtpPort,
    smtpUser,
    resendConfigured: Boolean(resendKey),
    activeTransport: smtpPass
      ? ("SMTP" as const)
      : resendKey
      ? ("RESEND" as const)
      : ("NONE" as const),
    destinationEmail:
      process.env.ENQUIRY_NOTIFICATION_EMAIL?.trim() ||
      "stackcodesign@gmail.com",
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailContent(payload: EnquiryEmailPayload, destination: string) {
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
      <div style="background:#000000;color:#FFFFFF;padding:24px;border-radius:12px;">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.12em;color:#D5F36A;text-transform:uppercase;">New Project Enquiry • ${escapeHtml(payload.referenceCode)}</p>
        <h1 style="margin:0;font-size:24px;line-height:1.25;">${escapeHtml(payload.company)} (${escapeHtml(payload.businessType)})</h1>
      </div>
      <div style="background:#FFFFFF;margin-top:20px;padding:24px;border:1px solid #25252522;border-radius:12px;">
        <h2 style="margin-top:0;font-size:16px;color:#000000;">Contact &amp; Business Overview</h2>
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
        <h3 style="margin:20px 0 8px;font-size:15px;color:#000000;">Project Description</h3>
        <p style="margin:0;white-space:pre-line;font-size:14px;line-height:1.6;">${escapeHtml(payload.projectDescription)}</p>
        <h3 style="margin:16px 0 8px;font-size:15px;color:#000000;">Desired Business Outcome</h3>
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

  return { subject, html, text };
}

export async function sendEnquiryNotification(
  payload: EnquiryEmailPayload
): Promise<EmailSendResult> {
  const destination =
    payload.recipientEmail ||
    process.env.ENQUIRY_NOTIFICATION_EMAIL ||
    "stackcodesign@gmail.com";

  const { subject, html, text } = buildEmailContent(payload, destination);

  // 1. Prefer SMTP (Nodemailer / Gmail SMTP) when SMTP_PASS or GMAIL_APP_PASSWORD is set
  const smtpPass =
    process.env.SMTP_PASS?.trim() || process.env.GMAIL_APP_PASSWORD?.trim();
  const smtpUser =
    process.env.SMTP_USER?.trim() || "stackcodesign@gmail.com";
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT?.trim() || "465");
  const smtpSecure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === "true"
      : smtpPort === 465;
  const smtpFrom =
    process.env.SMTP_FROM?.trim() || `Nexora Studio <${smtpUser}>`;

  if (smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: smtpFrom,
        to: destination,
        replyTo: payload.email,
        subject,
        html,
        text,
      });

      return {
        status: "SENT",
        transport: "SMTP",
        detail: `Delivered via SMTP (${smtpHost}:${smtpPort}) to ${destination} (Message ID: ${info.messageId})`,
      };
    } catch (error) {
      return {
        status: "FAILED",
        transport: "SMTP",
        detail:
          error instanceof Error
            ? `SMTP error (${smtpHost}:${smtpPort}): ${error.message}`
            : "Unknown SMTP delivery error",
      };
    }
  }

  // 2. Fallback to Resend API if RESEND_API_KEY is configured
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Nexora Agency <onboarding@resend.dev>";

  if (apiKey) {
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
          transport: "RESEND",
          detail: data?.message || `Resend returned HTTP ${response.status}`,
        };
      }

      return {
        status: "SENT",
        transport: "RESEND",
        detail: data?.id
          ? `Dispatched via Resend to ${destination} (Resend ID: ${data.id})`
          : `Dispatched via Resend to ${destination}`,
      };
    } catch (error) {
      return {
        status: "FAILED",
        transport: "RESEND",
        detail:
          error instanceof Error
            ? error.message
            : "Unknown Resend transport error",
      };
    }
  }

  // 3. Neither SMTP_PASS nor RESEND_API_KEY configured
  console.info(
    `[Nexora Email Fallback] Neither SMTP_PASS nor RESEND_API_KEY is configured. Intended recipient: ${destination}\n${text}`
  );
  return {
    status: "SKIPPED_NO_KEY",
    transport: "NONE",
    detail: `No SMTP_PASS (Gmail App Password) or RESEND_API_KEY set in environment variables for ${destination}.`,
  };
}
