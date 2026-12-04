import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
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

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL not set");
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

    return NextResponse.json({
      dbConnected: true,
      user: session,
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
      analytics: {
        totalEvents: events.length,
        summary: eventSummary,
        recent: events.slice(0, 20),
      },
    });
  } catch {
    return NextResponse.json({
      dbConnected: false,
      user: session,
      services: DEFAULT_SERVICES,
      solutions: DEFAULT_SOLUTIONS,
      projects: DEFAULT_PROJECTS,
      testimonials: [],
      teamMembers: [],
      articles: DEFAULT_ARTICLES,
      leadMagnets: DEFAULT_LEAD_MAGNETS,
      faqs: DEFAULT_FAQS,
      metrics: [],
      enquiries: [],
      settings: {
        ...DEFAULT_SITE_SETTINGS,
        socialLinks: JSON.stringify(DEFAULT_SITE_SETTINGS.socialLinks),
        budgetOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.budgetOptions),
        timelineOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.timelineOptions),
      },
      analytics: {
        totalEvents: 0,
        summary: {},
        recent: [],
      },
    });
  }
}
