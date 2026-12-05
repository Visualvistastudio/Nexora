import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowUpRight, CheckCircle2 } from "lucide-react";
import {
  getPublishedTestimonials,
  getPublishedProjects,
} from "@/lib/cms";
import {
  SectionEntrance,
  HeadingReveal,
  InteractiveBorder,
  ImageReveal,
} from "@/components/motion/MotionPrimitives";
import { AgencyButton, ClassificationBadge } from "@/components/ui/SitePrimitives";
import { TestimonialsBrowser } from "@/components/testimonials/TestimonialsClient";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Testimonials & Client Trust Standards | Nexora",
  description:
    "Genuine verified client testimonials and Nexora's transparent verification policy across web development, Shopify, email marketing, and digital growth.",
};

const VERIFIED_CATEGORIES = [
  {
    name: "Website Development",
    focus: "Clarity, usability, platform maintainability, and lead capture quality.",
  },
  {
    name: "Shopify Development",
    focus: "Storefront structure, mobile buying UX, and merchandising speed.",
  },
  {
    name: "Email Marketing",
    focus: "Klaviyo lifecycle setup, segmentation hygiene, and customer retention.",
  },
  {
    name: "Digital Marketing",
    focus: "Coordinated paid acquisition, search visibility, and landing page conversion.",
  },
];

export default async function TestimonialsPage() {
  const [testimonials, projects] = await Promise.all([
    getPublishedTestimonials(),
    getPublishedProjects(true),
  ]);

  const featured = testimonials.filter((t) => t.featured);

  return (
    <SystemPageWrapper slug="testimonials">
      {/* Hero (PRD 14.2) */}
      <section className="bg-[#000000] text-white pt-16 pb-20 md:pt-24 md:pb-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <HeadingReveal immediate>
            <span className="inline-flex px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
              Client Experiences
            </span>
          </HeadingReveal>
          <HeadingReveal immediate delay={0.08}>
            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06]">
              Real experiences. Meaningful partnerships.
            </h1>
          </HeadingReveal>
          <p className="mt-5 text-lg text-white/80 max-w-2xl leading-relaxed">
            Trust is earned through transparent collaboration and honest work.
            Every review displayed on this page must come from a real client
            with confirmed attribution and publication permission.
          </p>
        </div>
      </section>

      {/* Main Reviews or Verified Governance Empty State */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {testimonials.length > 0 ? (
            <div className="space-y-14">
              {featured.length > 0 ? (
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-6">
                    Featured Client Reviews
                  </h2>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {featured.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-3xl bg-[#000000] text-white p-8 border border-white/15"
                      >
                        <p className="text-lg sm:text-xl leading-relaxed text-white/90 mb-6">
                          &ldquo;{t.quoteText}&rdquo;
                        </p>
                        <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-display font-bold text-[#D5F36A]">
                              {t.customerName}
                            </p>
                            <p className="text-xs text-white/75">
                              {t.role ? `${t.role}, ` : ""}
                              {t.company}
                            </p>
                          </div>
                          {t.serviceCategories.length > 0 ? (
                            <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-medium">
                              {t.serviceCategories[0]}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-6">
                  All Approved Reviews
                </h2>
                <TestimonialsBrowser testimonials={testimonials} />
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              <div className="rounded-3xl border border-[#000000]/20 bg-white p-8 sm:p-10">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-full bg-[#000000] text-[#D5F36A] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="space-y-3 max-w-3xl">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000]">
                      Published strictly after client approval &amp; verification.
                    </h2>
                    <p className="text-base text-[#252525]/80 leading-relaxed">
                      Nexora enforces a strict zero-fabrication policy: we never
                      publish fictional names, placeholder quotes, stock
                      portraits, or artificial star ratings. Verified reviews are
                      collected across four primary engagement categories and
                      published from our CMS only after written client
                      permission is logged.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
                  {VERIFIED_CATEGORIES.map((cat) => (
                    <div
                      key={cat.name}
                      className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-5"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="w-4 h-4 text-[#000000]" />
                        <h3 className="font-display font-bold text-base text-[#000000]">
                          {cat.name}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm text-[#252525]/75 leading-relaxed">
                        {cat.focus}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </SectionEntrance>

      {/* Related Projects (PRD 14.6) */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#000000] mb-8">
            Explore Our Work Showcase
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {projects.map((p) => (
              <InteractiveBorder
                key={p.id}
                surface="ivory"
                className="overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <ImageReveal className="aspect-[16/10] border-b border-[#252525]/10">
                    <img
                      src={p.coverImage}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  </ImageReveal>
                  <div className="p-5">
                    <ClassificationBadge classification={p.classification} />
                    <h3 className="mt-2.5 font-display text-lg font-bold text-[#000000]">
                      {p.name}
                    </h3>
                    <p className="text-xs text-[#252525]/70 mt-1">
                      {p.industry} • {p.platform}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={`/work/${p.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-bold text-[#000000] hover:underline"
                  >
                    <span>View Case Study</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </InteractiveBorder>
            ))}
          </div>
        </div>
      </SectionEntrance>

      {/* Final CTA (PRD 14.7) */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Let&apos;s create something worth talking about.
          </h2>
          <p className="text-white/80 text-base sm:text-lg mb-8">
            Start a focused conversation about your storefront, website, or
            growth pipeline.
          </p>
          <AgencyButton href="/start-a-project" variant="lime" size="lg">
            Start a Project
          </AgencyButton>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
