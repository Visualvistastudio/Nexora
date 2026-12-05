import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import type { SmtpPluginConfig } from "@/lib/plugins";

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

export interface AdminInvitationEmailPayload {
  recipientEmail: string;
  recipientName: string;
  invitedByName: string;
  invitedByEmail: string;
  role: string;
  inviteUrl: string;
  expiresAt: Date;
}

export interface EmailSendResult {
  status: "SENT" | "SKIPPED_NO_KEY" | "FAILED";
  transport: "SMTP" | "RESEND" | "NONE";
  detail: string;
}

interface EffectiveMailConfig {
  source: "PLUGIN" | "ENV";
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  resendApiKey: string;
  resendFrom: string;
  destinationEmail: string;
}

function getEnvSmtpConfig(): EffectiveMailConfig {
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const parsedPort = Number(process.env.SMTP_PORT?.trim() || "465");
  const smtpPort =
    Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
  const rawSecure = process.env.SMTP_SECURE?.trim().toLowerCase();
  const smtpSecure = rawSecure ? rawSecure === "true" : smtpPort === 465;
  const smtpUser =
    process.env.SMTP_USER?.trim() ||
    process.env.ENQUIRY_NOTIFICATION_EMAIL?.trim() ||
    "stackcodesign@gmail.com";
  const rawPass =
    process.env.SMTP_PASS?.trim() || process.env.GMAIL_APP_PASSWORD?.trim() || "";
  // Gmail presents 16-char App Passwords with spaces; strip whitespace automatically for Gmail SMTP.
  const smtpPass = smtpHost.toLowerCase().includes("gmail.com")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;
  const smtpFrom =
    process.env.SMTP_FROM?.trim() || `Nexora Studio <${smtpUser}>`;
  const resendApiKey = process.env.RESEND_API_KEY?.trim() || "";
  const resendFrom =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Nexora Studio <onboarding@resend.dev>";
  const destinationEmail =
    process.env.ENQUIRY_NOTIFICATION_EMAIL?.trim() ||
    "stackcodesign@gmail.com";

  return {
    source: "ENV",
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    smtpFrom,
    resendApiKey,
    resendFrom,
    destinationEmail,
  };
}

async function resolveEffectiveMailConfig(): Promise<EffectiveMailConfig> {
  const envCfg = getEnvSmtpConfig();
  if (!process.env.DATABASE_URL) return envCfg;

  try {
    const plugin = await prisma.cmsPlugin.findUnique({
      where: { slug: "nexora-smtp" },
    });
    if (!plugin || !plugin.enabled) return envCfg;

    const cfg = JSON.parse(plugin.configJson || "{}") as Partial<SmtpPluginConfig>;
    const rawPass = typeof cfg.smtpPass === "string" ? cfg.smtpPass.trim() : "";
    const apiKey =
      typeof cfg.resendApiKey === "string" ? cfg.resendApiKey.trim() : "";

    if (!rawPass && !apiKey) return envCfg;

    const smtpHost = cfg.smtpHost?.trim() || envCfg.smtpHost;
    const smtpPort =
      typeof cfg.smtpPort === "number" && cfg.smtpPort > 0
        ? cfg.smtpPort
        : envCfg.smtpPort;
    const smtpSecure =
      typeof cfg.smtpSecure === "boolean"
        ? cfg.smtpSecure
        : smtpPort === 465;
    const smtpUser = cfg.smtpUser?.trim() || envCfg.smtpUser;
    const smtpPass = smtpHost.toLowerCase().includes("gmail.com")
      ? rawPass.replace(/\s+/g, "")
      : rawPass;
    const fromEmail = cfg.fromEmail?.trim() || smtpUser;
    const fromName = cfg.fromName?.trim() || "Nexora Studio";
    const smtpFrom = fromName ? `${fromName} <${fromEmail}>` : fromEmail;
    const destinationEmail =
      cfg.destinationEmail?.trim() || envCfg.destinationEmail;

    return {
      source: "PLUGIN",
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass,
      smtpFrom,
      resendApiKey: apiKey || envCfg.resendApiKey,
      resendFrom: cfg.fromName && cfg.fromEmail
        ? `${cfg.fromName} <${cfg.fromEmail}>`
        : envCfg.resendFrom,
      destinationEmail,
    };
  } catch {
    return envCfg;
  }
}

export async function getEmailTransportStatus() {
  const cfg = await resolveEffectiveMailConfig();

  return {
    source: cfg.source,
    smtpConfigured: Boolean(cfg.smtpPass && cfg.smtpUser),
    smtpHost: cfg.smtpHost,
    smtpPort: cfg.smtpPort,
    smtpUser: cfg.smtpUser,
    resendConfigured: Boolean(cfg.resendApiKey),
    activeTransport: cfg.smtpPass
      ? ("SMTP" as const)
      : cfg.resendApiKey
      ? ("RESEND" as const)
      : ("NONE" as const),
    destinationEmail: cfg.destinationEmail,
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

async function deliverEmail({
  to,
  replyTo,
  subject,
  html,
  text,
}: {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const {
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    smtpFrom,
    resendApiKey,
    resendFrom,
  } = await resolveEffectiveMailConfig();

  // 1. Free SMTP transport (WordPress-style Plugin DB config or .env)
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
        to,
        replyTo: replyTo || undefined,
        subject,
        html,
        text,
      });

      return {
        status: "SENT",
        transport: "SMTP",
        detail: `Delivered via SMTP (${smtpHost}:${smtpPort}) to ${to} (Message ID: ${info.messageId})`,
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

  // 2. Fallback to Resend API if resendApiKey is configured
  if (resendApiKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [to],
          reply_to: replyTo || undefined,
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
          ? `Dispatched via Resend to ${to} (Resend ID: ${data.id})`
          : `Dispatched via Resend to ${to}`,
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

  console.info(
    `[Nexora Email Fallback] No mail transport credentials configured. Intended recipient: ${to}\n${text}`
  );
  return {
    status: "SKIPPED_NO_KEY",
    transport: "NONE",
    detail: `No SMTP_PASS or RESEND_API_KEY configured in server environment variables for ${to}.`,
  };
}

function buildEnquiryEmailContent(
  payload: EnquiryEmailPayload,
  destination: string
) {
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

  const { subject, html, text } = buildEnquiryEmailContent(payload, destination);
  return deliverEmail({
    to: destination,
    replyTo: payload.email,
    subject,
    html,
    text,
  });
}

export async function sendAdminInvitationEmail(
  payload: AdminInvitationEmailPayload
): Promise<EmailSendResult> {
  const greetingName = payload.recipientName?.trim() || "there";
  const expiryLabel = payload.expiresAt.toUTCString();
  const subject = "You're invited to join Nexora Studio CMS";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;background:#F7F5EF;padding:28px;color:#252525;">
      <div style="background:#000000;color:#FFFFFF;padding:24px;border-radius:12px;">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.12em;color:#D5F36A;text-transform:uppercase;">Nexora Admin Invitation</p>
        <h1 style="margin:0;font-size:22px;line-height:1.3;">Join Nexora Studio CMS as ${escapeHtml(payload.role)}</h1>
      </div>
      <div style="background:#FFFFFF;margin-top:20px;padding:24px;border:1px solid #25252522;border-radius:12px;font-size:14px;line-height:1.6;">
        <p style="margin-top:0;">Hi ${escapeHtml(greetingName)},</p>
        <p><strong>${escapeHtml(payload.invitedByName || payload.invitedByEmail)}</strong> invited you to collaborate in the Nexora Admin Dashboard.</p>
        <p style="margin:24px 0;">
          <a href="${escapeHtml(payload.inviteUrl)}" style="display:inline-block;background:#D5F36A;color:#000000;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px;">
            Accept Invitation &amp; Set Password
          </a>
        </p>
        <p style="font-size:12px;color:#555555;">Or copy and paste this link into your browser:<br />
          <span style="word-break:break-all;color:#000000;">${escapeHtml(payload.inviteUrl)}</span>
        </p>
        <p style="font-size:12px;color:#555555;margin-bottom:0;">This invitation expires on ${escapeHtml(expiryLabel)}.</p>
      </div>
    </div>
  `;

  const text = [
    `Hi ${greetingName},`,
    "",
    `${payload.invitedByName || payload.invitedByEmail} invited you to join Nexora Studio CMS as ${payload.role}.`,
    "",
    "Accept your invitation and set your password:",
    payload.inviteUrl,
    "",
    `Expires: ${expiryLabel}`,
  ].join("\n");

  return deliverEmail({
    to: payload.recipientEmail,
    replyTo: payload.invitedByEmail,
    subject,
    html,
    text,
  });
}
