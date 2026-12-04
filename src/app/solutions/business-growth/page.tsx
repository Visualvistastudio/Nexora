import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getSolutionBySlug,
  getPublishedServices,
  getPublishedProjects,
  getPublishedTestimonials,
  getPublishedMetrics,
  getPublishedFaqs,
} from "@/lib/cms";
import { SolutionTemplate } from "@/components/solutions/SolutionTemplate";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const sol = await getSolutionBySlug("business-growth");
  return {
    title: sol?.seoTitle || "Business Growth | Nexora",
    description:
      sol?.seoDescription ||
      "Build a stronger digital presence and attract better opportunities. Business websites, landing pages, SEO, and lead generation.",
  };
}

export default async function BusinessGrowthPage() {
  const [solution, services, projects, testimonials, metrics, faqs] =
    await Promise.all([
      getSolutionBySlug("business-growth"),
      getPublishedServices(),
      getPublishedProjects(false),
      getPublishedTestimonials(),
      getPublishedMetrics({ category: "BUSINESS_GROWTH" }),
      getPublishedFaqs("business"),
    ]);

  if (!solution) notFound();

  const includedServices = services.filter((s) =>
    solution.includedServiceSlugs.includes(s.slug)
  );
  const businessProjects = projects.filter(
    (p) => p.audienceSegment === "BUSINESS"
  );
  const businessTestimonials = testimonials.filter(
    (t) => t.audienceSegment === "BUSINESS"
  );

  return (
    <SolutionTemplate
      solution={solution}
      services={includedServices}
      projects={businessProjects}
      testimonials={businessTestimonials}
      metrics={metrics}
      extraFaqs={faqs}
    />
  );
}
