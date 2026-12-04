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
  const sol = await getSolutionBySlug("ecommerce-growth");
  return {
    title: sol?.seoTitle || "E-commerce Growth | Nexora",
    description:
      sol?.seoDescription ||
      "Build an online store designed to do more than look good. Shopify development, CRO, Klaviyo retention, and acquisition.",
  };
}

export default async function EcommerceGrowthPage() {
  const [solution, services, projects, testimonials, metrics, faqs] =
    await Promise.all([
      getSolutionBySlug("ecommerce-growth"),
      getPublishedServices(),
      getPublishedProjects(false),
      getPublishedTestimonials(),
      getPublishedMetrics({ category: "ECOMMERCE" }),
      getPublishedFaqs("ecommerce"),
    ]);

  if (!solution) notFound();

  const includedServices = services.filter((s) =>
    solution.includedServiceSlugs.includes(s.slug)
  );
  const ecommerceProjects = projects.filter(
    (p) => p.audienceSegment === "ECOMMERCE"
  );
  const ecommerceTestimonials = testimonials.filter(
    (t) => t.audienceSegment === "ECOMMERCE"
  );

  return (
    <SolutionTemplate
      solution={solution}
      services={includedServices}
      projects={ecommerceProjects}
      testimonials={ecommerceTestimonials}
      metrics={metrics}
      extraFaqs={faqs}
    />
  );
}
