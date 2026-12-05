import React from "react";
import type { Metadata } from "next";
import { getPublishedProjects } from "@/lib/cms";
import { SectionEntrance, HeadingReveal } from "@/components/motion/MotionPrimitives";
import { AgencyButton } from "@/components/ui/SitePrimitives";
import { WorkCatalogClient } from "@/components/work/WorkCatalogClient";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Work & Case Studies | Nexora",
  description:
    "Explore Nexora's design, development, and lifecycle retention showcases across e-commerce and business growth.",
};

export default async function WorkPage() {
  const projects = await getPublishedProjects(false);

  return (
    <SystemPageWrapper slug="work">
      <section className="bg-[#000000] text-white pt-16 pb-20 md:pt-24 md:pb-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <HeadingReveal immediate>
            <span className="inline-flex px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
              Portfolio &amp; Case Studies
            </span>
          </HeadingReveal>
          <HeadingReveal immediate delay={0.08}>
            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06]">
              Digital systems designed around clarity and conversion.
            </h1>
          </HeadingReveal>
          <p className="mt-5 text-lg text-white/80 max-w-2xl">
            Every project is transparently classified as a Client Project,
            Internal Agency Project, or Concept Project. Concept projects
            demonstrate Nexora&apos;s architecture without claiming real client
            revenue.
          </p>
        </div>
      </section>

      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <WorkCatalogClient projects={projects} />
        </div>
      </SectionEntrance>

      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Want to build the next growth system together?
          </h2>
          <AgencyButton href="/start-a-project" variant="lime" size="lg">
            Start a Project
          </AgencyButton>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
