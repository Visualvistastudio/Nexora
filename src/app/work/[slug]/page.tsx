import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import {
  getProjectBySlug,
  getPublishedProjects,
  getPublishedServices,
  getPublishedTestimonials,
  getPublishedMetrics,
  getPublishedDynamicVisualForRecord,
  getElementorLiveContext,
} from "@/lib/cms";
import { PROJECT_CLASSIFICATIONS } from "@/lib/constants";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";
import {
  SectionEntrance,
  HeadingReveal,
  ImageReveal,
  InteractiveBorder,
  AnimatedMetric,
} from "@/components/motion/MotionPrimitives";
import {
  AgencyButton,
  ClassificationBadge,
} from "@/components/ui/SitePrimitives";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project Not Found | Nexora" };
  return {
    title: project.seoTitle || `${project.name} | Nexora Work`,
    description: project.seoDescription || project.shortDescription,
  };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const visual = await getPublishedDynamicVisualForRecord({
    contentType: "projects",
    recordId: project.id,
    templateType: "SINGLE_PROJECT",
    pathname: `/work/${project.slug}`,
  });

  if (visual.document && visual.document.root.length > 0) {
    const liveContext = await getElementorLiveContext({
      activeRecord: {
        contentType: "projects",
        id: project.id,
        slug: project.slug,
        title: project.name,
        raw: project as unknown as Record<string, unknown>,
      },
    });
    return <StudioPageRenderer document={visual.document} liveContext={liveContext} />;
  }

  const [allProjects, allServices, projectTestimonials, projectMetrics] =
    await Promise.all([
      getPublishedProjects(false),
      getPublishedServices(),
      getPublishedTestimonials({ projectId: project.id }),
      getPublishedMetrics({ projectId: project.id }),
    ]);

  const relatedServices = allServices.filter((s) =>
    project.relatedServiceSlugs.includes(s.slug)
  );
  const relatedProjects = allProjects
    .filter((p) => p.slug !== project.slug)
    .slice(0, 2);

  const classInfo =
    PROJECT_CLASSIFICATIONS[project.classification] ||
    PROJECT_CLASSIFICATIONS.CONCEPT;

  return (
    <>
      {/* 1. Project Hero */}
      <section className="bg-[#000000] text-white pt-12 pb-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/work"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70 hover:text-[#D5F36A] mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Work</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <ClassificationBadge
                  classification={project.classification}
                  dark
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-white/65">
                  {project.industry} • {project.platform}
                </span>
              </div>

              <HeadingReveal immediate>
                <h1
                  data-quick-edit-resource="projects"
                  data-quick-edit-id={project.id}
                  data-quick-edit-field="name"
                  className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight"
                >
                  {project.name}
                </h1>
              </HeadingReveal>

              <p
                data-quick-edit-resource="projects"
                data-quick-edit-id={project.id}
                data-quick-edit-field="shortDescription"
                className="mt-5 text-lg text-white/80 leading-relaxed max-w-2xl"
              >
                {project.shortDescription}
              </p>

              {project.classification === "CONCEPT" ? (
                <div className="mt-6 rounded-2xl border border-[#E7A17B]/45 bg-[#E7A17B]/10 p-4 flex items-start gap-3 text-xs sm:text-sm text-white/85">
                  <Info className="w-4 h-4 text-[#E7A17B] shrink-0 mt-0.5" />
                  <p>
                    <strong>Classification Notice:</strong> {classInfo.label} —{" "}
                    {classInfo.description}. No live client sales, leads, or
                    third-party metrics are claimed.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-6 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                    Classification
                  </p>
                  <p className="font-bold text-[#D5F36A] mt-1">
                    {classInfo.label}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                    Industry
                  </p>
                  <p className="font-semibold text-white mt-1">
                    {project.industry}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                    Platform
                  </p>
                  <p className="font-semibold text-white mt-1">
                    {project.platform}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                    Project Type
                  </p>
                  <p className="font-semibold text-white mt-1">
                    {project.projectType}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {project.coverImage ? (
            <div className="mt-10 rounded-3xl overflow-hidden border border-white/15">
              <img
                src={project.coverImage}
                alt={`${project.name} hero presentation`}
                className="w-full max-h-[560px] object-cover"
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* 2-9. Overview, Objectives, Challenge, Strategy, Implementation, Deliverables */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8 space-y-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-3">
                Project Overview
              </h2>
              <p className="text-base text-[#252525]/80 leading-relaxed">
                {project.overview}
              </p>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-3">
                Business Challenge
              </h2>
              <p className="text-base text-[#252525]/80 leading-relaxed">
                {project.challenge}
              </p>
            </div>

            {project.objectives.length > 0 ? (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-4">
                  Project Objectives
                </h2>
                <ul className="space-y-2.5">
                  {project.objectives.map((obj) => (
                    <li
                      key={obj}
                      className="flex items-start gap-2.5 text-base text-[#252525]/85"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#000000] mt-1 shrink-0" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-3">
                Strategy
              </h2>
              <p className="text-base text-[#252525]/80 leading-relaxed">
                {project.strategy}
              </p>
            </div>

            {project.implementation ? (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-3">
                  Design &amp; Implementation
                </h2>
                <p className="text-base text-[#252525]/80 leading-relaxed">
                  {project.implementation}
                </p>
              </div>
            ) : null}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-6">
              <h3 className="font-display text-lg font-bold text-[#000000] mb-4">
                Deliverables
              </h3>
              <ul className="space-y-2.5">
                {project.deliverables.map((del) => (
                  <li
                    key={del}
                    className="flex items-start gap-2 text-sm text-[#252525]/85"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#000000] mt-2 shrink-0" />
                    <span>{del}</span>
                  </li>
                ))}
              </ul>
            </div>

            {relatedServices.length > 0 ? (
              <div className="rounded-2xl border border-[#252525]/15 bg-white p-6">
                <h3 className="font-display text-lg font-bold text-[#000000] mb-4">
                  Related Services
                </h3>
                <div className="space-y-2">
                  {relatedServices.map((s) => (
                    <Link
                      key={s.id}
                      href={`/services/${s.slug}`}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F7F5EF] hover:border-[#000000] border border-transparent text-sm font-semibold text-[#000000]"
                    >
                      <span>{s.name}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </SectionEntrance>

      {/* 10 & 11. Visual Gallery & Before/After Comparison */}
      {(project.gallery.length > 0 || project.beforeAfter) ? (
        <SectionEntrance surface="ivory">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {project.gallery.length > 0 ? (
              <div>
                <h2 className="font-display text-3xl font-bold text-[#000000] mb-6">
                  Visual &amp; Architectural Gallery
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {project.gallery.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden"
                    >
                      <ImageReveal>
                        <img
                          src={item.url}
                          alt={item.alt || project.name}
                          className="w-full aspect-[16/10] object-cover"
                        />
                      </ImageReveal>
                      {item.caption ? (
                        <p className="p-4 text-xs sm:text-sm text-[#252525]/75">
                          {item.caption}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {project.beforeAfter ? (
              <div>
                <h2 className="font-display text-3xl font-bold text-[#000000] mb-6">
                  Architectural Before &amp; After
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-[#252525]/15 bg-white p-7">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#252525]/10 text-xs font-bold uppercase tracking-wider text-[#252525] mb-3">
                      {project.beforeAfter.beforeLabel}
                    </span>
                    <p className="text-base text-[#252525]/80 leading-relaxed">
                      {project.beforeAfter.beforeSummary}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#000000] bg-[#000000] text-white p-7">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#D5F36A] text-xs font-bold uppercase tracking-wider text-[#000000] mb-3">
                      {project.beforeAfter.afterLabel}
                    </span>
                    <p className="text-base text-white/85 leading-relaxed">
                      {project.beforeAfter.afterSummary}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </SectionEntrance>
      ) : null}

      {/* 12, 13 & 14. Outcomes, Verified Metrics & Customer Testimonial */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#000000] mb-4">
              Outcomes &amp; Architectural Notes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {project.outcomes.map((o) => (
                <div
                  key={o}
                  className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-5 text-sm text-[#000000] font-medium"
                >
                  {o}
                </div>
              ))}
            </div>
          </div>

          {projectMetrics.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {projectMetrics.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl bg-[#000000] text-white p-6"
                >
                  <p className="font-display text-3xl font-bold text-[#D5F36A]">
                    <AnimatedMetric value={m.value} unit={m.unit} />
                  </p>
                  <p className="font-semibold mt-1">{m.name}</p>
                  <p className="text-xs text-white/70 mt-2">
                    Baseline: {m.baseline} • {m.measurementPeriod}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {projectTestimonials.length > 0 ? (
            <div className="rounded-2xl border border-[#000000] bg-[#F7F5EF] p-7">
              {projectTestimonials.map((t) => (
                <blockquote key={t.id}>
                  <p className="text-lg text-[#000000] font-medium">
                    &ldquo;{t.quoteText}&rdquo;
                  </p>
                  <footer className="mt-3 text-sm font-bold text-[#000000]">
                    {t.customerName} — {t.company}
                  </footer>
                </blockquote>
              ))}
            </div>
          ) : null}
        </div>
      </SectionEntrance>

      {/* 16 & 17. Related Projects & CTA */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#000000] mb-6">
            Explore More Work
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {relatedProjects.map((rp) => (
              <InteractiveBorder
                key={rp.id}
                surface="light"
                className="p-6 flex items-center justify-between gap-4"
              >
                <div>
                  <ClassificationBadge classification={rp.classification} />
                  <h3 className="mt-2 font-display text-xl font-bold text-[#000000]">
                    {rp.name}
                  </h3>
                  <p className="text-xs text-[#252525]/70 mt-1">
                    {rp.industry} • {rp.platform}
                  </p>
                </div>
                <Link
                  href={`/work/${rp.slug}`}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold shrink-0"
                >
                  <span>View</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </InteractiveBorder>
            ))}
          </div>
        </div>
      </SectionEntrance>

      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Inspired to build a system like this for your business?
          </h2>
          <AgencyButton
            href={`/start-a-project?audience=${
              project.audienceSegment === "ECOMMERCE" ? "ecommerce" : "business"
            }`}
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
