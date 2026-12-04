import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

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

  const serializedEnquiries = enquiries.map((e) => ({
    ...e,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  }));

  const serializedEvents = events.slice(0, 20).map((e) => ({
    id: e.id,
    eventName: e.eventName,
    path: e.path,
    label: e.label,
    createdAt: e.createdAt.toISOString(),
  }));

  return (
    <AdminDashboardClient
      initialData={{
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
        enquiries: serializedEnquiries,
        settings: settings ? JSON.parse(JSON.stringify(settings)) : null,
        analytics: {
          totalEvents: events.length,
          summary: eventSummary,
          recent: serializedEvents,
        },
      }}
    />
  );
}
