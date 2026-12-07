"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  Briefcase,
  Layers,
  Sparkles,
  MessageSquareQuote,
  BarChart3,
  Users,
  FileText,
  Gift,
  HelpCircle,
  Settings,
  LogOut,
  ExternalLink,
  MailCheck,
  Send,
  Shield,
  Wand2,
  Plug,
  FolderOpen,
} from "lucide-react";
import {
  AdminEnquiriesPanel,
  type EnquiryRecord,
} from "@/components/admin/AdminEnquiriesPanel";
import {
  AdminContentManager,
  type ResourceType,
} from "@/components/admin/AdminContentManager";
import { AdminSettingsPanel } from "@/components/admin/AdminSettingsPanel";
import {
  AdminUsersPanel,
  type AdminUserRecord,
  type AdminInvitationRecord,
} from "@/components/admin/AdminUsersPanel";
import { AdminPagesManager } from "@/components/admin/AdminPagesManager";
import type { CmsPageRow } from "@/components/admin/ElementorBuilder";
import type {
  RawNavMenuRow,
  RawTemplateRow,
} from "@/components/admin/studio/ThemeChromeBuilder";
import type { RawComponentRow } from "@/components/admin/studio/ComponentsManagerPanel";
import {
  AdminPluginsPanel,
  type PluginsWorkspaceStateProp,
} from "@/components/admin/AdminPluginsPanel";
import { MediaLibraryPanel } from "@/components/admin/media/MediaLibraryPanel";
import type { ElementorLiveContext } from "@/components/pages/ElementorPageRenderer";
import type { SafeCmsPlugin } from "@/lib/plugins";
import type {
  DynamicEntryRow,
  DynamicTypeRow,
} from "@/components/admin/studio/CustomContentTypesPanel";
import type { AuditLogRow } from "@/components/admin/studio/SiteAuditRegistryPanel";
import type {
  BuilderPopupRow,
  DesignTokensPayload,
} from "@/components/admin/studio/DesignTokensAndPopupsPanel";
import { parseJson } from "@/lib/json";
import { cn } from "@/lib/cn";

type AdminTab =
  | "overview"
  | "pages"
  | "media"
  | "plugins"
  | "enquiries"
  | ResourceType
  | "admins"
  | "settings";

interface OverviewResponse {
  dbConnected?: boolean;
  user: { email: string; name: string; role?: string };
  services: Array<Record<string, unknown>>;
  solutions: Array<Record<string, unknown>>;
  projects: Array<Record<string, unknown>>;
  testimonials: Array<Record<string, unknown>>;
  teamMembers: Array<Record<string, unknown>>;
  articles: Array<Record<string, unknown>>;
  leadMagnets: Array<Record<string, unknown>>;
  faqs: Array<Record<string, unknown>>;
  metrics: Array<Record<string, unknown>>;
  enquiries: EnquiryRecord[];
  adminUsers?: AdminUserRecord[];
  adminInvitations?: AdminInvitationRecord[];
  pages?: CmsPageRow[];
  plugins?: SafeCmsPlugin[];
  marketplaceState?: PluginsWorkspaceStateProp | null;
  pluginRuntime?: ElementorLiveContext["pluginRuntime"];
  templates?: RawTemplateRow[];
  menus?: RawNavMenuRow[];
  components?: RawComponentRow[];
  dynamicTypes?: DynamicTypeRow[];
  dynamicEntries?: DynamicEntryRow[];
  auditLogs?: AuditLogRow[];
  designTokens?: DesignTokensPayload;
  popups?: BuilderPopupRow[];
  permissions?: Record<string, boolean>;
  settings: Record<string, unknown> | null;
  analytics: {
    totalEvents: number;
    summary: Record<string, number>;
    recent: Array<{
      id: string;
      eventName: string;
      path: string;
      label: string;
      createdAt: string;
    }>;
  };
}

const TABS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview & Analytics", icon: LayoutDashboard },
  { id: "pages", label: "Studio Builder", icon: Wand2 },
  { id: "media", label: "Media Library", icon: FolderOpen },
  { id: "plugins", label: "Plugins & SMTP", icon: Plug },
  { id: "enquiries", label: "Enquiries (CRM)", icon: Inbox },
  { id: "projects", label: "Projects", icon: Briefcase },
  { id: "services", label: "Services", icon: Layers },
  { id: "solutions", label: "Solutions", icon: Sparkles },
  { id: "testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { id: "metrics", label: "Metrics", icon: BarChart3 },
  { id: "team", label: "Team Profiles", icon: Users },
  { id: "articles", label: "Articles", icon: FileText },
  { id: "lead-magnets", label: "Lead Magnets", icon: Gift },
  { id: "faqs", label: "FAQs", icon: HelpCircle },
  { id: "admins", label: "Admins & Invites", icon: Shield },
  { id: "settings", label: "Site Settings", icon: Settings },
];

export interface AdminDashboardInitialQuery {
  tab?: string;
  resource?: string;
  studioSubTab?: string;
  editPageSlug?: string;
  editTemplateId?: string;
  editRecordType?: string;
  editRecordId?: string;
  typeKey?: string;
  editEntryId?: string;
}

export function AdminDashboardClient({
  initialData,
  initialQuery = {},
}: {
  initialData: OverviewResponse;
  initialQuery?: AdminDashboardInitialQuery;
}) {
  const router = useRouter();
  const [data, setData] = useState<OverviewResponse>(initialData);
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const qTab = initialQuery.tab;
    const qRes = initialQuery.resource;
    if (qTab === "content" && qRes) {
      return qRes as AdminTab;
    }
    if (
      qTab &&
      [
        "overview",
        "pages",
        "media",
        "plugins",
        "enquiries",
        "services",
        "solutions",
        "projects",
        "testimonials",
        "metrics",
        "team",
        "articles",
        "lead-magnets",
        "faqs",
        "admins",
        "settings",
      ].includes(qTab)
    ) {
      return qTab as AdminTab;
    }
    return "overview";
  });
  const [pendingRecordLaunch, setPendingRecordLaunch] = useState<{
    contentType: string;
    recordId: string;
    title: string;
  } | null>(null);
  const [formDeepLinkRecordId, setFormDeepLinkRecordId] = useState<string | undefined>(
    initialQuery.editRecordId && initialQuery.tab === "content"
      ? initialQuery.editRecordId
      : undefined
  );
  const [emailStatus, setEmailStatus] = useState<{
    activeTransport?: string;
    smtpHost?: string;
    smtpPort?: number;
    smtpUser?: string;
    destinationEmail?: string;
    smtpConfigured?: boolean;
    resendConfigured?: boolean;
  } | null>(null);
  const [testEmailResult, setTestEmailResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);

  useEffect(() => {
    fetch("/api/admin/test-email")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.transport) setEmailStatus(json.transport);
      })
      .catch(() => undefined);
  }, []);

  const sendTestEmail = async () => {
    setTestingEmail(true);
    setTestEmailResult(null);
    try {
      const res = await fetch("/api/admin/test-email", { method: "POST" });
      const json = await res.json();
      setTestEmailResult({
        ok: res.ok,
        message: json?.result?.detail || "Email test completed.",
      });
    } catch {
      setTestEmailResult({
        ok: false,
        message: "Network error while triggering test email.",
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    if (res.ok) {
      const json = (await res.json()) as OverviewResponse;
      setData(json);
    }
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const projectOptions = data.projects.map((p) => ({
    id: String(p.id),
    name: String(p.name),
  }));

  const newEnquiryCount = data.enquiries.filter((e) => e.status === "NEW").length;

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#252525] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-68 bg-[#000000] text-white shrink-0 border-r border-white/10 flex flex-col justify-between">
        <div>
          <div className="p-6 border-b border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D5F36A]">
              Nexora Studio CMS
            </p>
            <h1 className="font-display text-xl font-bold mt-1">
              Content &amp; Leads
            </h1>
            <p className="text-xs text-white/65 mt-1 truncate">
              {data.user.email}
            </p>
          </div>

          <nav className="p-3 space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-[#D5F36A] text-[#000000]"
                      : "text-white/80 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </span>
                  {tab.id === "enquiries" && newEnquiryCount > 0 ? (
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold",
                        active
                          ? "bg-[#000000] text-[#D5F36A]"
                          : "bg-[#E7A17B] text-[#000000]"
                      )}
                    >
                      {newEnquiryCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-white/20 text-xs font-semibold text-white hover:border-[#D5F36A]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/10 text-xs font-semibold text-white hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-6 sm:p-8 lg:p-10 max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#000000]">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <p className="text-xs sm:text-sm text-[#252525]/70 mt-1">
              Draft items remain hidden from visitors. Approved updates reflect
              immediately on the live website.
            </p>
          </div>
        </div>

        {data.dbConnected === false ? (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950">
            <strong>Read-only default mode:</strong> No writable database is
            connected to this deployment yet (SQLite cannot persist on
            serverless platforms like Vercel). Add a PostgreSQL{" "}
            <code className="font-mono font-bold">DATABASE_URL</code> in your
            hosting environment variables and redeploy to enable live CMS edits
            and enquiry database storage.
          </div>
        ) : null}

        {activeTab === "overview" ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Enquiries", val: data.enquiries.length },
                { label: "New Leads", val: newEnquiryCount },
                { label: "Services", val: data.services.length },
                { label: "Projects", val: data.projects.length },
                { label: "Solutions", val: data.solutions.length },
                { label: "Articles", val: data.articles.length },
                { label: "Lead Magnets", val: data.leadMagnets.length },
                { label: "Tracked Events", val: data.analytics.totalEvents },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#252525]/15 bg-white p-5"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#000000]/60">
                    {stat.label}
                  </p>
                  <p className="font-display text-3xl font-bold text-[#000000] mt-2">
                    {stat.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MailCheck className="w-5 h-5 text-[#000000]" />
                    <h3 className="font-display text-lg font-bold text-[#000000]">
                      SMTP &amp; Email Delivery Diagnostics
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-[#252525]/75">
                    Active transport:{" "}
                    <strong className="text-[#000000]">
                      {emailStatus?.activeTransport === "SMTP"
                        ? `SMTP (${emailStatus.smtpHost}:${emailStatus.smtpPort} via ${emailStatus.smtpUser})`
                        : emailStatus?.activeTransport === "RESEND"
                        ? "Resend API"
                        : "Not configured (set SMTP_PASS or RESEND_API_KEY)"}
                    </strong>{" "}
                    → Recipient:{" "}
                    <strong className="text-[#000000]">
                      {emailStatus?.destinationEmail || "stackcodesign@gmail.com"}
                    </strong>
                  </p>
                  {testEmailResult ? (
                    <p
                      className={cn(
                        "text-xs font-medium mt-1",
                        testEmailResult.ok ? "text-emerald-700" : "text-red-700"
                      )}
                    >
                      {testEmailResult.message}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={testingEmail}
                  onClick={sendTestEmail}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{testingEmail ? "Sending..." : "Send Test Email"}</span>
                </button>
              </div>
              {emailStatus && emailStatus.activeTransport === "NONE" ? (
                <div className="p-4 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 text-xs text-[#252525]/85 space-y-1.5">
                  <p className="font-bold text-[#000000]">
                    Free SMTP Quick Setup (Gmail — 500 emails/day free):
                  </p>
                  <p>
                    1. Enable 2-Step Verification on{" "}
                    <strong>stackcodesign@gmail.com</strong> → create a 16-character
                    App Password at{" "}
                    <code className="font-mono">myaccount.google.com/apppasswords</code>.
                  </p>
                  <p>
                    2. Set <code className="font-mono">SMTP_HOST=&quot;smtp.gmail.com&quot;</code>,{" "}
                    <code className="font-mono">SMTP_PORT=&quot;465&quot;</code>,{" "}
                    <code className="font-mono">SMTP_SECURE=&quot;true&quot;</code>,{" "}
                    <code className="font-mono">SMTP_USER=&quot;stackcodesign@gmail.com&quot;</code>, and{" "}
                    <code className="font-mono">SMTP_PASS</code> in your environment variables, then redeploy.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[#252525]/15 bg-white p-6">
                <h3 className="font-display text-lg font-bold text-[#000000] mb-4">
                  Conversion &amp; Interaction Event Counts
                </h3>
                {Object.keys(data.analytics.summary).length === 0 ? (
                  <p className="text-sm text-[#252525]/65">
                    No interaction events recorded yet. Visit public pages or
                    submit the enquiry wizard to see live telemetry.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {Object.entries(data.analytics.summary).map(
                      ([name, count]) => (
                        <div
                          key={name}
                          className="flex items-center justify-between text-sm py-2 border-b border-[#252525]/10 last:border-0"
                        >
                          <span className="font-mono text-xs text-[#000000]">
                            {name}
                          </span>
                          <span className="font-bold text-[#000000]">
                            {count}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#252525]/15 bg-white p-6">
                <h3 className="font-display text-lg font-bold text-[#000000] mb-4">
                  Latest Enquiries
                </h3>
                {data.enquiries.length === 0 ? (
                  <p className="text-sm text-[#252525]/65">
                    No project enquiries received yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.enquiries.slice(0, 5).map((enq) => (
                      <div
                        key={enq.id}
                        className="p-3.5 rounded-xl bg-[#F7F5EF] flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-[#000000]">
                            {enq.company} — {enq.fullName}
                          </p>
                          <p className="text-xs text-[#252525]/70">
                            {enq.referenceCode} • {enq.businessType}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("enquiries")}
                          className="text-xs font-bold text-[#000000] underline cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "enquiries" ? (
          <AdminEnquiriesPanel
            enquiries={data.enquiries}
            onRefresh={refresh}
          />
        ) : null}

        {activeTab === "pages" ? (
          <AdminPagesManager
            pages={data.pages || []}
            templates={data.templates || []}
            menus={data.menus || []}
            components={data.components || []}
            dynamicTypes={data.dynamicTypes || []}
            dynamicEntries={data.dynamicEntries || []}
            auditLogs={data.auditLogs || []}
            designTokens={data.designTokens}
            popups={data.popups || []}
            permissions={data.permissions || {}}
            userRole={data.user.role || "ADMIN"}
            initialSubTab={initialQuery.studioSubTab}
            initialEditPageSlug={initialQuery.editPageSlug}
            initialEditTemplateId={initialQuery.editTemplateId}
            initialEditRecordType={initialQuery.editRecordType}
            initialEditRecordId={initialQuery.tab === "pages" ? initialQuery.editRecordId : undefined}
            initialTypeKey={initialQuery.typeKey}
            initialEditEntryId={initialQuery.editEntryId}
            pendingRecordLaunch={pendingRecordLaunch}
            onClearPendingRecordLaunch={() => setPendingRecordLaunch(null)}
            onNavigateToFormRecord={(resource, recordId) => {
              if (
                [
                  "services",
                  "solutions",
                  "projects",
                  "testimonials",
                  "team",
                  "articles",
                  "lead-magnets",
                  "faqs",
                  "metrics",
                ].includes(resource)
              ) {
                setFormDeepLinkRecordId(recordId);
                setActiveTab(resource as AdminTab);
              }
            }}
            dbConnected={data.dbConnected}
            onRefresh={refresh}
            liveContext={{
              services: data.services.map((s) => ({
                id: String(s.id || ""),
                slug: String(s.slug || ""),
                name: String(s.name || ""),
                category: String(s.category || ""),
                shortDescription: String(s.shortDescription || ""),
                heroImage: String(s.heroImage || ""),
              })),
              projects: data.projects.map((p) => ({
                id: String(p.id || ""),
                slug: String(p.slug || ""),
                name: String(p.name || ""),
                classification: String(p.classification || "CONCEPT"),
                industry: String(p.industry || ""),
                platform: String(p.platform || ""),
                shortDescription: String(p.shortDescription || ""),
                coverImage: String(p.coverImage || ""),
              })),
              solutions: data.solutions.map((sol) => ({
                id: String(sol.id || ""),
                slug: String(sol.slug || ""),
                name: String(sol.name || ""),
                audience: String(sol.audience || ""),
                badge: String(sol.badge || ""),
                shortDescription: String(sol.shortDescription || ""),
                heroImage: String(sol.heroImage || ""),
              })),
              articles: data.articles.map((a) => ({
                id: String(a.id || ""),
                slug: String(a.slug || ""),
                title: String(a.title || ""),
                category: String(a.category || ""),
                author: String(a.author || ""),
                summary: String(a.summary || ""),
                coverImage: String(a.coverImage || ""),
              })),
              testimonials: data.testimonials.map((t) => ({
                id: String(t.id || ""),
                customerName: String(t.customerName || ""),
                company: String(t.company || ""),
                role: String(t.role || ""),
                quoteText: String(t.quoteText || ""),
                profileImage: String(t.profileImage || ""),
                audienceSegment: String(t.audienceSegment || ""),
              })),
              teamMembers: data.teamMembers.map((tm) => ({
                id: String(tm.id || ""),
                name: String(tm.name || ""),
                jobTitle: String(tm.jobTitle || ""),
                category: String(tm.category || ""),
                biography: String(tm.biography || ""),
                profileImage: String(tm.profileImage || ""),
              })),
              customEntriesByType: (data.dynamicEntries || []).reduce<
                Record<
                  string,
                  Array<{
                    id: string;
                    slug: string;
                    title: string;
                    summary: string;
                    featuredImage?: string;
                    data?: Record<string, unknown>;
                  }>
                >
              >((acc, entry) => {
                if (!acc[entry.typeKey]) acc[entry.typeKey] = [];
                acc[entry.typeKey].push({
                  id: entry.id,
                  slug: entry.slug,
                  title: entry.title,
                  summary: entry.summary,
                  featuredImage: entry.featuredImage,
                  data: parseJson<Record<string, unknown>>(entry.dataJson, {}),
                });
                return acc;
              }, {}),
              pluginRuntime: data.pluginRuntime,
            }}
          />
        ) : null}

        {activeTab === "plugins" ? (
          <AdminPluginsPanel
            plugins={data.plugins || []}
            marketplaceState={data.marketplaceState || undefined}
            dbConnected={data.dbConnected}
            onRefresh={refresh}
          />
        ) : null}

        {activeTab === "admins" ? (
          <AdminUsersPanel
            currentUser={data.user}
            users={data.adminUsers || []}
            invitations={data.adminInvitations || []}
            dbConnected={data.dbConnected}
            onRefresh={refresh}
          />
        ) : null}

        {activeTab === "settings" ? (
          <AdminSettingsPanel
            settings={data.settings as never}
            onRefresh={refresh}
          />
        ) : null}

        {activeTab === "media" ? <MediaLibraryPanel /> : null}

        {activeTab !== "overview" &&
        activeTab !== "pages" &&
        activeTab !== "media" &&
        activeTab !== "plugins" &&
        activeTab !== "enquiries" &&
        activeTab !== "admins" &&
        activeTab !== "settings" ? (
          <AdminContentManager
            key={activeTab}
            resource={activeTab}
            projects={projectOptions}
            initialEditRecordId={formDeepLinkRecordId}
            onOpenStudioRecord={(resType, recordId, title) => {
              setPendingRecordLaunch({ contentType: resType, recordId, title });
              setActiveTab("pages");
            }}
            onRefresh={refresh}
            items={
              activeTab === "services"
                ? data.services
                : activeTab === "solutions"
                ? data.solutions
                : activeTab === "projects"
                ? data.projects
                : activeTab === "testimonials"
                ? data.testimonials
                : activeTab === "team"
                ? data.teamMembers
                : activeTab === "articles"
                ? data.articles
                : activeTab === "lead-magnets"
                ? data.leadMagnets
                : activeTab === "faqs"
                ? data.faqs
                : data.metrics
            }
          />
        ) : null}
      </div>
    </div>
  );
}
