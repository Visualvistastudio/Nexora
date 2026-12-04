import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession, type SessionPayload } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SOLUTIONS,
  DEFAULT_PROJECTS,
  DEFAULT_ARTICLES,
  DEFAULT_LEAD_MAGNETS,
  DEFAULT_FAQS,
} from "@/lib/default-data";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";

export const dynamic = "force-dynamic";

async function loadAdminDashboardData(session: SessionPayload) {
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL not configured");
    }
    await ensureDatabaseSeededIfEmpty();

    const [
      services,
      solutions,
      projects,
      testimonials,
      teamMembers,
      articles,
      leadMagnets,
      faqs,
      metrics,
      enquiries,
      settings,
      events,
    ] = await Promise.all([
      prisma.service.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }] }),
      prisma.solution.findMany({ orderBy: [{ displayOrder: "asc" }] }),
      prisma.project.findMany({ orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }] }),
      prisma.testimonial.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.teamMember.findMany({ orderBy: [{ displayOrder: "asc" }] }),
      prisma.article.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.leadMagnet.findMany({ orderBy: [{ createdAt: "asc" }] }),
      prisma.faqItem.findMany({ orderBy: [{ displayOrder: "asc" }] }),
      prisma.metric.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.enquiry.findMany({ orderBy: [{ createdAt: "desc" }] }),
      prisma.siteSettings.findUnique({ where: { id: "global" } }),
      prisma.analyticsEvent.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 250,
      }),
    ]);

    const eventSummary = events.reduce<Record<string, number>>((acc, ev) => {
      acc[ev.eventName] = (acc[ev.eventName] || 0) + 1;
      return acc;
    }, {});

    return {
      dbConnected: true,
      user: { email: session.email, name: session.name },
      services: JSON.parse(JSON.stringify(services)),
      solutions: JSON.parse(JSON.stringify(solutions)),
      projects: JSON.parse(JSON.stringify(projects)),
      testimonials: JSON.parse(JSON.stringify(testimonials)),
      teamMembers: JSON.parse(JSON.stringify(teamMembers)),
      articles: JSON.parse(JSON.stringify(articles)),
      leadMagnets: JSON.parse(JSON.stringify(leadMagnets)),
      faqs: JSON.parse(JSON.stringify(faqs)),
      metrics: JSON.parse(JSON.stringify(metrics)),
      enquiries: enquiries.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
      })),
      settings: settings ? JSON.parse(JSON.stringify(settings)) : null,
      analytics: {
        totalEvents: events.length,
        summary: eventSummary,
        recent: events.slice(0, 20).map((e) => ({
          id: e.id,
          eventName: e.eventName,
          path: e.path,
          label: e.label,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    };
  } catch {
    return {
      dbConnected: false,
      user: { email: session.email, name: session.name },
      services: JSON.parse(JSON.stringify(DEFAULT_SERVICES)),
      solutions: JSON.parse(JSON.stringify(DEFAULT_SOLUTIONS)),
      projects: JSON.parse(JSON.stringify(DEFAULT_PROJECTS)),
      testimonials: [],
      teamMembers: [],
      articles: JSON.parse(JSON.stringify(DEFAULT_ARTICLES)),
      leadMagnets: JSON.parse(JSON.stringify(DEFAULT_LEAD_MAGNETS)),
      faqs: JSON.parse(JSON.stringify(DEFAULT_FAQS)),
      metrics: [],
      enquiries: [],
      settings: JSON.parse(
        JSON.stringify({
          ...DEFAULT_SITE_SETTINGS,
          socialLinks: JSON.stringify(DEFAULT_SITE_SETTINGS.socialLinks),
          budgetOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.budgetOptions),
          timelineOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.timelineOptions),
        })
      ),
      analytics: {
        totalEvents: 0,
        summary: {},
        recent: [],
      },
    };
  }
}

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const initialData = await loadAdminDashboardData(session);
  return <AdminDashboardClient initialData={initialData} />;
}
