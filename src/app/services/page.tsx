import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Layers } from "lucide-react";
import {
  getPublishedServices,
  getPublishedProjects,
  getPublishedTestimonials,
  getPublishedFaqs,
} from "@/lib/cms";
import { SERVICE_DEPARTMENTS, type ServiceDepartmentKey } from "@/lib/constants";
import {
  SectionEntrance,
  ScrollReveal,
  StaggerGroup,
  StaggerItem,
  HeadingReveal,
  InteractiveBorder,
  ImageReveal,
  ProcessTimeline,
} from "@/components/motion/MotionPrimitives";
import {
  AgencyButton,
  SectionHeader,
  ClassificationBadge,
} from "@/components/ui/SitePrimitives";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services | Nexora Digital Growth & Creative Agency",
  description:
    "Explore Nexora's four connected departments: E-commerce & Web Development, Email Marketing & Automation, Digital Marketing & Advertising, and SEO & Growth Optimisation.",
};

const DEPARTMENT_ORDER: ServiceDepartmentKey[] = [
  "ECOMMERCE_WEB",
  "EMAIL_AUTOMATION",
  "DIGITAL_MARKETING",
  "SEO_GROWTH",
];

const PROCESS_STAGES = [
  {
    step: "01",
    title: "Discover",
    description:
      "Assess existing websites, customer touchpoints, conversion bottlenecks, and growth objectives.",
  },
  {
    step: "02",
    title: "Strategise",
    description:
      "Map the exact combination of web architecture, lifecycle flows, SEO, and acquisition channels required.",
  },
  {
    step: "03",
    title: "Create & Execute",
    description:
      "Design and implement conversion-focused builds, Klaviyo automations, landing pages, and campaign assets.",
  },
  {
    step: "04",
    title: "Optimise & Grow",
    description:
      "Measure funnel behaviour transparently and continuously refine conversion performance.",
  },
];

export default async function ServicesOverviewPage() {
  const [services, projects, testimonials, faqs] = await Promise.all([
    getPublishedServices(),
    getPublishedProjects(true),
    getPublishedTestimonials({ featuredOnly: true }),
    getPublishedFaqs("services"),
  ]);

  return (
    <SystemPageWrapper slug="services">
      {/* 1. Hero */}
      <section className="bg-[#000000] text-white pt-16 pb-20 md:pt-24 md:pb-28 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            <HeadingReveal immediate>
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
                Agency Capabilities
              </span>
            </HeadingReveal>
            <HeadingReveal immediate delay={0.08}>
              <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">
                Four connected disciplines engineered to grow your business.
              </h1>
            </HeadingReveal>
            <HeadingReveal immediate delay={0.16}>
              <p className="mt-6 text-lg text-white/80 leading-relaxed max-w-2xl">
                We don&apos;t treat websites, email retention, search visibility,
                and paid media as disconnected projects. Each department works
                in harmony around measurable business objectives.
              </p>
            </HeadingReveal>
            <div className="mt-8 flex flex-wrap gap-4">
              <AgencyButton href="/start-a-project" variant="lime" size="lg">
                Start a Project
              </AgencyButton>
              <AgencyButton
                href="/solutions/ecommerce-growth"
                variant="outline-light"
                size="lg"
              >
                Explore Flagship Solutions
              </AgencyButton>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Agency Service Introduction */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#000000]/65">
                How We Organise Capability
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#000000]">
                Focused departments, unified delivery.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-base text-[#252525]/80 leading-relaxed">
              <p>
                Whether you are scaling a Shopify consumer brand or building a
                high-credibility B2B acquisition engine, every service engagement
                starts with strategy and connects directly to conversion.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {DEPARTMENT_ORDER.map((key) => {
                  const dept = SERVICE_DEPARTMENTS[key];
                  return (
                    <a
                      key={key}
                      href={`#dept-${key.toLowerCase()}`}
                      className="flex items-center justify-between p-4 rounded-xl border border-[#252525]/15 bg-[#F7F5EF] hover:border-[#000000] transition-colors"
                    >
                      <span className="font-display font-bold text-sm text-[#000000]">
                        {dept.number}. {dept.name}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#000000]" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </SectionEntrance>

      {/* 3-6. Four Service Departments */}
      {DEPARTMENT_ORDER.map((deptKey, idx) => {
        const dept = SERVICE_DEPARTMENTS[deptKey];
        const deptServices = services.filter((s) => s.category === deptKey);
        const surface = idx % 2 === 0 ? "ivory" : "white";

        return (
          <SectionEntrance
            key={deptKey}
            id={`dept-${deptKey.toLowerCase()}`}
            surface={surface}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <ScrollReveal>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12 items-end">
                  <div className="lg:col-span-7">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.14em] bg-[#000000] text-[#D5F36A] mb-4">
                      Department {dept.number}
                    </span>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#000000]">
                      {dept.name}
                    </h2>
                    <p className="mt-3 text-base sm:text-lg text-[#252525]/75">
                      {dept.purpose}
                    </p>
                  </div>
                  <div className="lg:col-span-5">
                    <div className="rounded-2xl border border-[#252525]/15 bg-white/80 p-5">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#000000]/65 mb-2.5">
                        Primary Business Value
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs sm:text-sm text-[#252525]/85">
                        {dept.businessValue.map((val) => (
                          <li key={val} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#000000] mt-0.5 shrink-0" />
                            <span>{val}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {deptServices.map((svc) => (
                  <StaggerItem key={svc.id}>
                    <InteractiveBorder
                      surface={surface === "ivory" ? "light" : "ivory"}
                      className="h-full p-7 flex flex-col justify-between"
                    >
                      <div>
                        <h3 className="font-display text-2xl font-bold text-[#000000] mb-3">
                          {svc.name}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#252525]/80 mb-5">
                          {svc.shortDescription}
                        </p>
                        {svc.benefits.length > 0 ? (
                          <div className="mb-4">
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#000000]/60 mb-1.5">
                              Business Benefit
                            </p>
                            <p className="text-sm text-[#000000] font-medium">
                              {svc.benefits[0]}
                            </p>
                          </div>
                        ) : null}
                        {svc.targetAudience.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 mb-6">
                            {svc.targetAudience.slice(0, 3).map((aud) => (
                              <span
                                key={aud}
                                className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-[#252525]/15 bg-white text-[#252525]/80"
                              >
                                {aud}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="pt-4 border-t border-[#252525]/10 flex items-center justify-between">
                        <Link
                          href={`/services/${svc.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#000000] hover:underline"
                        >
                          <span>Explore {svc.name}</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </InteractiveBorder>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>
          </SectionEntrance>
        );
      })}

      {/* 7. How Services Work Together */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="aubergine"
              eyebrow="Connected Architecture"
              title="How our services compound together."
              description="Paid acquisition works harder when landing pages match intent. Storefronts earn stronger lifetime value when backed by Klaviyo retention. SEO reduces acquisition dependency over time."
            />
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: "1. Attract",
                detail: "Meta Ads, Google Ads, Social & SEO bring qualified demand.",
              },
              {
                step: "2. Convert",
                detail: "Shopify, WordPress & Landing Pages turn visits into orders or leads.",
              },
              {
                step: "3. Retain",
                detail: "Klaviyo flows & lifecycle email deepen repeat customer relationships.",
              },
              {
                step: "4. Optimise",
                detail: "CRO & analytics diagnostics compound returns across every channel.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/15 bg-white/[0.04] p-6"
              >
                <Layers className="w-5 h-5 text-[#D5F36A] mb-4" />
                <h3 className="font-display text-xl font-bold text-white mb-2">
                  {item.step}
                </h3>
                <p className="text-sm text-white/75 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </SectionEntrance>

      {/* 8. Relevant Projects */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="Selected Showcase"
            title="See our capabilities applied in concept architecture."
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                        {p.platform}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#000000] mb-2">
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
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#000000] hover:underline"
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

      {/* 9. Customer Testimonials */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            eyebrow="Client Feedback"
            title="Verified partnership perspective."
          />
          {testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-7"
                >
                  <p className="text-base text-[#252525] mb-4">
                    &ldquo;{t.quoteText}&rdquo;
                  </p>
                  <p className="font-display font-bold text-sm text-[#000000]">
                    {t.customerName} — {t.company}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm sm:text-base text-[#252525]/80 max-w-2xl">
                Verified client testimonials appear here once reviewed and
                approved for publication by participating clients.
              </p>
              <AgencyButton href="/testimonials" variant="aubergine">
                View Review Standards
              </AgencyButton>
            </div>
          )}
        </div>
      </SectionEntrance>

      {/* 10. Process */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="How We Deliver"
            title="A clear, collaborative four-stage workflow."
          />
          <ProcessTimeline steps={PROCESS_STAGES} surface="ivory" />
        </div>
      </SectionEntrance>

      {/* 11. FAQs */}
      <SectionEntrance surface="white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            align="center"
            eyebrow="Questions"
            title="Frequently asked service questions."
          />
          <FaqAccordion items={faqs} surface="white" />
        </div>
      </SectionEntrance>

      {/* 12. Final CTA */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Not sure which combination of services fits your business?
          </h2>
          <p className="text-white/80 text-base sm:text-lg mb-8">
            Tell us your current challenge and goals — we&apos;ll recommend a
            practical, tailored scope.
          </p>
          <AgencyButton href="/start-a-project" variant="lime" size="lg">
            Start a Project
          </AgencyButton>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
