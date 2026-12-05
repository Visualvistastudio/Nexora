import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPublishedArticles, getPublishedLeadMagnets } from "@/lib/cms";
import { SectionEntrance, HeadingReveal } from "@/components/motion/MotionPrimitives";
import { AgencyButton } from "@/components/ui/SitePrimitives";
import { InsightsBrowser } from "@/components/insights/InsightsClient";
import { LeadMagnetCard } from "@/components/home/LeadMagnetCard";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insights & Growth Resources | Nexora",
  description:
    "Practical strategy articles, conversion checklists, Shopify audits, and Klaviyo lifecycle blueprints from Nexora.",
};

export default async function InsightsPage() {
  const [articles, leadMagnets] = await Promise.all([
    getPublishedArticles(),
    getPublishedLeadMagnets(),
  ]);

  const featuredArticle = articles.find((a) => a.featured) || articles[0];

  return (
    <SystemPageWrapper slug="insights">
      <section className="bg-[#000000] text-white pt-16 pb-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <HeadingReveal immediate>
            <span className="inline-flex px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
              Insights &amp; Resources
            </span>
          </HeadingReveal>
          <HeadingReveal immediate delay={0.08}>
            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06]">
              Practical frameworks for e-commerce and business growth.
            </h1>
          </HeadingReveal>
          <p className="mt-5 text-lg text-white/80 max-w-2xl">
            Actionable articles, audits, and conversion blueprints built to help
            teams make better decisions across storefronts, email retention, and
            acquisition.
          </p>
        </div>
      </section>

      {featuredArticle ? (
        <SectionEntrance surface="white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-[#252525]/15 bg-[#F7F5EF] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {featuredArticle.coverImage ? (
                <div className="lg:col-span-6 bg-white border-b lg:border-b-0 lg:border-r border-[#252525]/10">
                  <img
                    src={featuredArticle.coverImage}
                    alt={featuredArticle.title}
                    className="w-full h-full object-cover min-h-[260px]"
                  />
                </div>
              ) : null}
              <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
                <span className="inline-block px-3 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold uppercase tracking-wider w-fit mb-4">
                  Featured • {featuredArticle.category}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-3">
                  {featuredArticle.title}
                </h2>
                <p className="text-sm sm:text-base text-[#252525]/80 leading-relaxed mb-6">
                  {featuredArticle.summary}
                </p>
                <Link
                  href={`/insights/${featuredArticle.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#000000] text-[#D5F36A] text-sm font-bold w-fit hover:bg-[#1A1A1A]"
                >
                  <span>Read Featured Article</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </SectionEntrance>
      ) : null}

      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#000000] mb-8">
            All Articles
          </h2>
          <InsightsBrowser articles={articles} />
        </div>
      </SectionEntrance>

      {leadMagnets.length > 0 ? (
        <SectionEntrance surface="white" id="resources">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold text-[#000000] mb-3">
              Downloadable Audits, Checklists &amp; Blueprints
            </h2>
            <p className="text-base text-[#252525]/75 mb-8 max-w-2xl">
              Preview interactively or download directly as a formatted guide for
              your team.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {leadMagnets.map((lm) => (
                <LeadMagnetCard key={lm.id} resource={lm} />
              ))}
            </div>
          </div>
        </SectionEntrance>
      ) : null}

      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Want tailored guidance for your store or website?
          </h2>
          <AgencyButton href="/start-a-project" variant="lime" size="lg">
            Start a Project
          </AgencyButton>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
