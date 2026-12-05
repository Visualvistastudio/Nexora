import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag, Building2, ArrowUpRight } from "lucide-react";
import { getPublishedSolutions } from "@/lib/cms";
import { SectionEntrance, InteractiveBorder, HeadingReveal } from "@/components/motion/MotionPrimitives";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Solutions | Nexora Digital Growth & Creative Agency",
  description:
    "Explore Nexora's two flagship growth pathways: E-commerce Growth for online retailers and Business Growth for service firms, startups, and SMEs.",
};

export default async function SolutionsIndexPage() {
  const solutions = await getPublishedSolutions();

  return (
    <SystemPageWrapper slug="solutions">
      <section className="bg-[#000000] text-white py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <HeadingReveal immediate>
            <span className="inline-flex px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
              Flagship Growth Solutions
            </span>
          </HeadingReveal>
          <HeadingReveal immediate delay={0.08}>
            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06]">
              Connected systems built around how your customers buy.
            </h1>
          </HeadingReveal>
          <p className="mt-5 text-lg text-white/80 max-w-2xl">
            Select your audience pathway to explore configurable solution
            blueprints, included capabilities, and relevant case studies.
          </p>
        </div>
      </section>

      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {solutions.map((sol) => {
            const isEcommerce = sol.audience === "ECOMMERCE";
            return (
              <InteractiveBorder key={sol.id} surface="light" className="p-8 sm:p-10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="px-3 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold uppercase tracking-wider">
                      {sol.badge}
                    </span>
                    {isEcommerce ? (
                      <ShoppingBag className="w-6 h-6 text-[#000000]" />
                    ) : (
                      <Building2 className="w-6 h-6 text-[#000000]" />
                    )}
                  </div>
                  <h2 className="font-display text-3xl font-bold text-[#000000] mb-3">
                    {sol.name}
                  </h2>
                  <p className="text-base text-[#252525]/80 mb-6">
                    {sol.shortDescription}
                  </p>
                  <div className="space-y-2 mb-8">
                    {sol.packages.map((p) => (
                      <div key={p.name} className="px-4 py-3 rounded-xl bg-[#F7F5EF] border border-[#252525]/10 text-sm font-semibold text-[#000000]">
                        {p.name}
                      </div>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/solutions/${sol.slug}`}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#000000] text-[#D5F36A] font-bold text-sm hover:bg-[#1A1A1A] transition-colors"
                >
                  <span>Explore {sol.name}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </InteractiveBorder>
            );
          })}
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
