import React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";
import type { ParsedSolution, ParsedProject, ParsedService } from "@/lib/cms";
import {
  SectionEntrance,
  ScrollReveal,
  StaggerGroup,
  StaggerItem,
  HeadingReveal,
  InteractiveBorder,
  ImageReveal,
  ProcessTimeline,
  AnimatedMetric,
} from "@/components/motion/MotionPrimitives";
import {
  AgencyButton,
  SectionHeader,
  ClassificationBadge,
} from "@/components/ui/SitePrimitives";
import { FaqAccordion } from "@/components/home/FaqAccordion";

interface SolutionTemplateProps {
  solution: ParsedSolution;
  services: ParsedService[];
  projects: ParsedProject[];
  testimonials: Array<{
    id: string;
    customerName: string;
    company: string;
    role: string;
    quoteText: string;
  }>;
  metrics: Array<{
    id: string;
    name: string;
    value: string;
    unit: string;
    baseline: string;
    measurementPeriod: string;
  }>;
  extraFaqs: Array<{ id: string; question: string; answer: string; category?: string }>;
}

const PROCESS_STAGES = [
  {
    step: "01",
    title: "Discover",
    description:
      "Review current storefront or site conversion barriers, customer segments, and operational priorities.",
  },
  {
    step: "02",
    title: "Strategise",
    description:
      "Configure the exact combination of platforms, retention flows, and demand channels tailored to your stage.",
  },
  {
    step: "03",
    title: "Create & Execute",
    description:
      "Design, engineer, and integrate websites, landing pages, automations, and search foundations.",
  },
  {
    step: "04",
    title: "Optimise & Grow",
    description:
      "Measure qualified outcomes and refine conversion performance over time.",
  },
];

export function SolutionTemplate({
  solution,
  services,
  projects,
  testimonials,
  metrics,
  extraFaqs,
}: SolutionTemplateProps) {
  const isEcommerce = solution.audience === "ECOMMERCE";
  const allFaqs = [...solution.faqs, ...extraFaqs];

  return (
    <>
      {/* 1. Hero */}
      <section className="bg-[#24132F] text-white pt-16 pb-20 md:pt-24 md:pb-28 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <HeadingReveal immediate>
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
                {solution.badge || solution.name}
              </span>
            </HeadingReveal>

            <HeadingReveal immediate delay={0.08}>
              <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06]">
                {solution.heroHeading}
              </h1>
            </HeadingReveal>

            <HeadingReveal immediate delay={0.14}>
              <p className="mt-5 text-lg sm:text-xl text-[#E7A17B] font-medium">
                {solution.heroSubheading}
              </p>
              <p className="mt-3 text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl">
                {solution.heroDescription}
              </p>
            </HeadingReveal>

            <div className="mt-9 flex flex-wrap gap-4">
              <AgencyButton
                href={solution.ctaHref}
                variant="lime"
                size="lg"
                trackingEvent="solution_cta_click"
                trackingLabel={solution.slug}
                audience={solution.audience.toLowerCase()}
              >
                {solution.ctaLabel}
              </AgencyButton>
              <AgencyButton href="/work" variant="outline-light" size="lg">
                View Concept Case Studies
              </AgencyButton>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
                Configurable Growth Architecture
              </p>
              <p className="font-display text-2xl font-bold">
                Three modular system tiers — scoped only to what you need.
              </p>
              <p className="text-xs text-white/65 leading-relaxed">
                Note: Solutions are configured during discovery. Not every
                listed component is automatically required in every engagement.
              </p>
              <div className="space-y-2.5 pt-2">
                {solution.packages.map((pkg) => (
                  <div
                    key={pkg.name}
                    className="rounded-xl border border-white/15 bg-[#24132F]/70 p-4"
                  >
                    <p className="font-display font-bold text-sm text-[#D5F36A]">
                      {pkg.name}
                    </p>
                    <p className="text-xs text-white/75 mt-1">{pkg.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Audience Challenges */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow={isEcommerce ? "E-commerce Challenges" : "Business Growth Challenges"}
            title={
              isEcommerce
                ? "Why attractive online stores still lose sales."
                : "Why credible businesses lose opportunities online."
            }
          />
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {solution.mainChallenges.map((item) => (
              <StaggerItem key={item.title}>
                <InteractiveBorder surface="light" className="h-full p-7">
                  <h3 className="font-display text-xl font-bold text-[#24132F] mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#252525]/75">
                    {item.description}
                  </p>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 3. Agency Methodology */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            eyebrow="Our Methodology"
            title="How every piece works as one connected system."
          />
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {solution.methodology.map((m) => (
              <StaggerItem key={m.title}>
                <InteractiveBorder surface="ivory" className="h-full p-7">
                  <h3 className="font-display text-xl font-bold text-[#24132F] mb-3">
                    {m.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#252525]/80">
                    {m.description}
                  </p>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 4-8. Audience-Specific Capability Breakdown (PRD 11 sections 4-8 / PRD 12 sections 4-7) */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="aubergine"
            eyebrow="Core Capabilities Included"
            annotation="Configurable pillars"
            title={
              isEcommerce
                ? "Storefront build, CRO, Klaviyo retention, acquisition & e-commerce SEO."
                : "Business website engineering, landing pages, digital marketing & SEO."
            }
          />
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((svc) => (
              <StaggerItem key={svc.id}>
                <InteractiveBorder
                  surface="aubergine"
                  className="h-full p-6 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-display text-xl font-bold text-white mb-2.5">
                      {svc.name}
                    </h3>
                    <p className="text-sm text-white/75 leading-relaxed mb-5">
                      {svc.shortDescription}
                    </p>
                  </div>
                  <Link
                    href={`/services/${svc.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D5F36A] hover:underline"
                  >
                    <span>Explore Service Details</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* Configurable Solution Packages */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            eyebrow="Solution Systems"
            annotation="Modular by design"
            title="Configurable growth packages tailored to your priorities."
            description="Every engagement is scoped honestly around your current stage. Use these systems as starting blueprints — not rigid bundles."
          />

          <StaggerGroup className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {solution.packages.map((pkg) => (
              <StaggerItem key={pkg.name}>
                <InteractiveBorder
                  surface="ivory"
                  className="h-full p-7 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#24132F] mb-2">
                      {pkg.name}
                    </h3>
                    <p className="text-sm text-[#252525]/75 mb-6">
                      {pkg.summary}
                    </p>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#24132F]/60 mb-3">
                      Potential Components
                    </p>
                    <ul className="space-y-2.5 mb-8">
                      {pkg.components.map((comp) => (
                        <li
                          key={comp}
                          className="flex items-start gap-2 text-sm text-[#252525]/85"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#24132F] mt-0.5 shrink-0" />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <AgencyButton href={solution.ctaHref} variant="aubergine">
                    Configure This System
                  </AgencyButton>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* Relevant Case Studies */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="Relevant Work"
            title="Architectural concepts built for this market."
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p) => (
              <InteractiveBorder
                key={p.id}
                surface="light"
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
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <ClassificationBadge classification={p.classification} />
                      <span className="text-xs text-[#252525]/65">
                        {p.industry}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#24132F] mb-2">
                      {p.name}
                    </h3>
                    <p className="text-sm text-[#252525]/75">
                      {p.shortDescription}
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <Link
                    href={`/work/${p.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#24132F] hover:underline"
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

      {/* Metrics & Deliverables Value Stack */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-3xl border border-[#252525]/15 bg-[#F7F5EF] p-8">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-[#24132F]" />
              <h3 className="font-display text-2xl font-bold text-[#24132F]">
                Verified Metrics &amp; Measurement
              </h3>
            </div>
            {metrics.length > 0 ? (
              <div className="space-y-4">
                {metrics.map((m) => (
                  <div key={m.id} className="p-4 rounded-xl bg-white border border-[#252525]/10">
                    <p className="font-display text-2xl font-bold text-[#24132F]">
                      <AnimatedMetric value={m.value} unit={m.unit} /> — {m.name}
                    </p>
                    <p className="text-xs text-[#252525]/70 mt-1">
                      Baseline: {m.baseline} • Period: {m.measurementPeriod}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[#252525]/75">
                Every engagement sets up clean pre- and post-launch measurement
                baselines across conversion, retention, and lead quality. We
                never advertise unverified percentage guarantees.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-[#252525]/15 bg-[#24132F] text-white p-8">
            <h3 className="font-display text-2xl font-bold text-[#D5F36A] mb-4">
              Deliverables &amp; Value Stack
            </h3>
            <ul className="space-y-3">
              {solution.deliverables.map((d) => (
                <li key={d} className="flex items-start gap-2.5 text-sm sm:text-base text-white/85">
                  <CheckCircle2 className="w-4 h-4 text-[#D5F36A] mt-1 shrink-0" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionEntrance>

      {/* Process & Timeline */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="Process"
            title="From discovery to measurable momentum."
            description="Timelines depend on selected components and are agreed transparently before project kick-off."
          />
          <ProcessTimeline steps={PROCESS_STAGES} surface="ivory" />
        </div>
      </SectionEntrance>

      {/* Testimonials & FAQs */}
      <SectionEntrance surface="white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-8">
            <h3 className="font-display text-2xl font-bold text-[#24132F] mb-4">
              Client Testimonials
            </h3>
            {testimonials.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {testimonials.map((t) => (
                  <blockquote key={t.id} className="p-5 rounded-xl bg-white border border-[#252525]/10">
                    <p className="text-sm text-[#252525]/85">&ldquo;{t.quoteText}&rdquo;</p>
                    <footer className="mt-3 text-xs font-bold text-[#24132F]">
                      {t.customerName} — {t.company}
                    </footer>
                  </blockquote>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#252525]/75">
                Approved client reviews for {solution.name} will publish here
                once confirmed with client attribution and consent.{" "}
                <Link href="/testimonials" className="underline font-bold text-[#24132F]">
                  Read our testimonial policy
                </Link>
                .
              </p>
            )}
          </div>

          <div>
            <SectionHeader
              surface="white"
              align="center"
              eyebrow="FAQ"
              title="Common questions about this solution."
            />
            <FaqAccordion items={allFaqs} surface="white" />
          </div>
        </div>
      </SectionEntrance>

      {/* Final CTA */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollReveal>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
              Ready to configure your {solution.name} system?
            </h2>
            <p className="text-white/80 text-base sm:text-lg mb-9">
              Start our guided enquiry form with {solution.name} preselected so
              we can prepare tailored recommendations.
            </p>
            <AgencyButton
              href={solution.ctaHref}
              variant="lime"
              size="lg"
              trackingEvent="solution_cta_click"
              trackingLabel={`${solution.slug}_bottom`}
              audience={solution.audience.toLowerCase()}
            >
              {solution.ctaLabel}
            </AgencyButton>
          </ScrollReveal>
        </div>
      </SectionEntrance>
    </>
  );
}
