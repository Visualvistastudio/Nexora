import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import {
  getServiceBySlug,
  getPublishedServices,
  getPublishedProjects,
  getPublishedTestimonials,
  getPublishedMetrics,
  getPublishedDynamicVisualForRecord,
  getElementorLiveContext,
} from "@/lib/cms";
import { SERVICE_DEPARTMENTS, type ServiceDepartmentKey } from "@/lib/constants";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";
import {
  SectionEntrance,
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

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) {
    return { title: "Service Not Found | Nexora" };
  }
  return {
    title: service.seoTitle || `${service.name} | Nexora`,
    description: service.seoDescription || service.shortDescription,
  };
}

export default async function IndividualServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) {
    notFound();
  }

  const visual = await getPublishedDynamicVisualForRecord({
    contentType: "services",
    recordId: service.id,
    templateType: "SINGLE_SERVICE",
    pathname: `/services/${service.slug}`,
  });

  if (visual.document && visual.document.root.length > 0) {
    const liveContext = await getElementorLiveContext({
      activeRecord: {
        contentType: "services",
        id: service.id,
        slug: service.slug,
        title: service.name,
        raw: service as unknown as Record<string, unknown>,
      },
    });
    return <StudioPageRenderer document={visual.document} liveContext={liveContext} />;
  }

  const [allServices, allProjects, testimonials, metrics] = await Promise.all([
    getPublishedServices(),
    getPublishedProjects(false),
    getPublishedTestimonials(),
    getPublishedMetrics(),
  ]);

  const dept =
    SERVICE_DEPARTMENTS[service.category as ServiceDepartmentKey] ||
    SERVICE_DEPARTMENTS.ECOMMERCE_WEB;

  const relatedProjects = allProjects.filter((p) =>
    service.relatedProjectSlugs.includes(p.slug) ||
    p.relatedServiceSlugs.includes(service.slug)
  );

  const relevantTestimonials = testimonials.filter((t) =>
    t.serviceCategories.some(
      (cat) =>
        cat.toLowerCase().includes(service.name.toLowerCase().split(" ")[0]) ||
        cat.toLowerCase() === service.slug
    )
  );

  const siblingServices = allServices
    .filter((s) => s.category === service.category && s.slug !== service.slug)
    .slice(0, 3);

  return (
    <>
      {/* 1. Split Hero */}
      <section className="bg-[#000000] text-white pt-14 pb-20 md:pt-20 md:pb-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <Link
                  href="/services"
                  className="text-xs font-semibold uppercase tracking-[0.14em] text-white/65 hover:text-[#D5F36A]"
                >
                  Services
                </Link>
                <span className="text-white/40">/</span>
                <span className="px-3 py-1 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.14em]">
                  {dept.name}
                </span>
              </div>

              <HeadingReveal immediate>
                <h1
                  data-quick-edit-resource="services"
                  data-quick-edit-id={service.id}
                  data-quick-edit-field="heroHeading"
                  className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06]"
                >
                  {service.heroHeading}
                </h1>
              </HeadingReveal>

              <HeadingReveal immediate delay={0.1}>
                <p
                  data-quick-edit-resource="services"
                  data-quick-edit-id={service.id}
                  data-quick-edit-field="heroDescription"
                  className="mt-6 text-lg text-white/80 leading-relaxed max-w-2xl"
                >
                  {service.heroDescription}
                </p>
              </HeadingReveal>

              <div className="mt-8 flex flex-wrap gap-4">
                <AgencyButton
                  href={service.ctaHref || `/start-a-project?service=${encodeURIComponent(service.name)}`}
                  variant="lime"
                  size="lg"
                  trackingEvent="service_cta_click"
                  trackingLabel={service.slug}
                >
                  {service.ctaLabel || `Enquire About ${service.name}`}
                </AgencyButton>
                <AgencyButton href="/work" variant="outline-light" size="lg">
                  View Our Work
                </AgencyButton>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-7 space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
                  Service Snapshot
                </p>
                <h2 className="font-display text-2xl font-bold text-white">
                  {service.name}
                </h2>
                <p className="text-sm text-white/75 leading-relaxed">
                  {service.shortDescription}
                </p>
                <div className="pt-4 border-t border-white/15">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">
                    Key Deliverables Preview
                  </p>
                  <ul className="space-y-2 text-sm text-white/85">
                    {service.deliverables.slice(0, 4).map((del) => (
                      <li key={del} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#D5F36A] mt-0.5 shrink-0" />
                        <span>{del}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2 & 3. Service Introduction & Target Audience */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#000000]/65">
              Overview
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#000000]">
              What this service delivers for your business.
            </h2>
            <p className="text-base sm:text-lg text-[#252525]/80 leading-relaxed">
              {service.fullDescription}
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-7">
              <h3 className="font-display text-lg font-bold text-[#000000] mb-4">
                Built Specifically For
              </h3>
              <ul className="space-y-2.5">
                {service.targetAudience.map((aud) => (
                  <li
                    key={aud}
                    className="flex items-start gap-2.5 text-sm text-[#252525]/85"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#000000] mt-0.5 shrink-0" />
                    <span>{aud}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </SectionEntrance>

      {/* 4. Problems Addressed */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="Challenges Solved"
            title="Common friction this engagement removes."
          />
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {service.problemsAddressed.map((prob) => (
              <StaggerItem key={prob}>
                <InteractiveBorder surface="light" className="p-6 flex items-start gap-3.5">
                  <AlertCircle className="w-5 h-5 text-[#E7A17B] shrink-0 mt-0.5" />
                  <p className="text-base font-medium text-[#000000]">{prob}</p>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 5 & 6. Service Explanation & Methodology */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            eyebrow="Our Methodology"
            title={`How Nexora approaches ${service.name}.`}
          />
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {service.methodology.map((step, i) => (
              <StaggerItem key={step.title}>
                <InteractiveBorder surface="ivory" className="h-full p-7">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold mb-4">
                    0{i + 1}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#000000] mb-2.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#252525]/75 leading-relaxed">
                    {step.description}
                  </p>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 7 & 8. Deliverables & Business Benefits */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-8">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
              Scope &amp; Deliverables
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white mb-4">
              Typical scope components
            </h2>
            <p className="text-xs text-white/65 mb-5">
              Final deliverables are confirmed during discovery based on your
              specific business requirements.
            </p>
            <ul className="space-y-3">
              {service.deliverables.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm sm:text-base text-white/85"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#D5F36A] mt-1 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-8">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#E7A17B]">
              Commercial Impact
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white mb-4">
              Business benefits
            </h2>
            <ul className="space-y-3 mt-6">
              {service.benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 text-sm sm:text-base text-white/85"
                >
                  <span className="w-2 h-2 rounded-full bg-[#E7A17B] mt-2 shrink-0" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionEntrance>

      {/* 9. Relevant Case Studies */}
      {relatedProjects.length > 0 ? (
        <SectionEntrance surface="ivory">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              surface="ivory"
              eyebrow="Related Work"
              title="Case studies &amp; concept architecture."
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProjects.map((p) => (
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
                      <ClassificationBadge classification={p.classification} />
                      <h3 className="mt-3 font-display text-xl font-bold text-[#000000]">
                        {p.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#252525]/75">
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
      ) : null}

      {/* 10 & 11. Relevant Testimonials & Verified Metrics */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-7">
            <h3 className="font-display text-xl font-bold text-[#000000] mb-3">
              Verified Client Testimonials
            </h3>
            {relevantTestimonials.length > 0 ? (
              <div className="space-y-4">
                {relevantTestimonials.map((t) => (
                  <blockquote key={t.id} className="text-sm text-[#252525]/85">
                    &ldquo;{t.quoteText}&rdquo;
                    <footer className="mt-1 font-bold text-[#000000]">
                      — {t.customerName}, {t.company}
                    </footer>
                  </blockquote>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#252525]/75">
                Client reviews for {service.name} are published only after
                engagement completion and explicit permission confirmation.{" "}
                <Link href="/testimonials" className="font-bold underline text-[#000000]">
                  View review standards
                </Link>
                .
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-7">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-5 h-5 text-[#000000]" />
              <h3 className="font-display text-xl font-bold text-[#000000]">
                Verified Performance Metrics
              </h3>
            </div>
            {metrics.length > 0 ? (
              <div className="space-y-4">
                {metrics.slice(0, 2).map((m) => (
                  <div key={m.id}>
                    <p className="font-display text-2xl font-bold text-[#000000]">
                      <AnimatedMetric value={m.value} unit={m.unit} /> — {m.name}
                    </p>
                    <p className="text-xs text-[#252525]/70">
                      Baseline: {m.baseline} • {m.measurementPeriod}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#252525]/75">
                We track clear pre- and post-launch analytics baselines rather
                than advertising generic guarantees. Verified metrics appear
                only with documented evidence and client approval.
              </p>
            )}
          </div>
        </div>
      </SectionEntrance>

      {/* 12. Process and Timeline */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="Process & Delivery"
            title="How this engagement progresses."
            description="Exact delivery timelines are tailored and confirmed in your project proposal based on scope complexity."
          />
          <ProcessTimeline steps={service.process} surface="ivory" />
        </div>
      </SectionEntrance>

      {/* 13. FAQs & Sibling Services */}
      <SectionEntrance surface="white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {service.faqs.length > 0 ? (
            <>
              <SectionHeader
                surface="white"
                align="center"
                eyebrow="FAQ"
                title={`${service.name} questions`}
              />
              <FaqAccordion items={service.faqs} surface="white" />
            </>
          ) : null}

          {siblingServices.length > 0 ? (
            <div className="mt-14 pt-10 border-t border-[#252525]/15">
              <h3 className="font-display text-xl font-bold text-[#000000] mb-5">
                Related Capabilities in {dept.name}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {siblingServices.map((s) => (
                  <Link
                    key={s.id}
                    href={`/services/${s.slug}`}
                    className="p-4 rounded-xl border border-[#252525]/15 bg-[#F7F5EF] hover:border-[#000000] transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="font-display font-bold text-sm text-[#000000]">
                      {s.name}
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </SectionEntrance>

      {/* 14. Final CTA */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Ready to discuss {service.name}?
          </h2>
          <p className="text-white/80 text-base sm:text-lg mb-8">
            Share your website, challenges, and objectives using our guided
            enquiry form.
          </p>
          <AgencyButton
            href={`/start-a-project?service=${encodeURIComponent(service.name)}`}
            variant="lime"
            size="lg"
          >
            Start a Project
          </AgencyButton>
        </div>
      </SectionEntrance>
    </>
  );
}
