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
  getPublishedDynamicVisualForRecord,
  getElementorLiveContext,
} from "@/lib/cms";
import { SolutionTemplate } from "@/components/solutions/SolutionTemplate";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";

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

  const visual = await getPublishedDynamicVisualForRecord({
    contentType: "solutions",
    recordId: solution.id,
    templateType: "SINGLE_SOLUTION",
    pathname: "/solutions/business-growth",
  });

  if (visual.document && visual.document.root.length > 0) {
    const liveContext = await getElementorLiveContext({
      activeRecord: {
        contentType: "solutions",
        id: solution.id,
        slug: solution.slug,
        title: solution.name,
        raw: solution as unknown as Record<string, unknown>,
      },
    });
    return (
      <SystemPageWrapper slug="solutions-business-growth">
        <StudioPageRenderer document={visual.document} liveContext={liveContext} />
      </SystemPageWrapper>
    );
  }

  return (
    <SystemPageWrapper slug="solutions-business-growth">
      <SolutionTemplate
        solution={solution}
        services={includedServices}
        projects={businessProjects}
        testimonials={businessTestimonials}
        metrics={metrics}
        extraFaqs={faqs}
      />
    </SystemPageWrapper>
  );
}
