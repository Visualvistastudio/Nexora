import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Compass,
  ShoppingBag,
  Building2,
  Users,
  ShieldCheck,
} from "lucide-react";
import {
  getSiteSettings,
  getPublishedTeamMembers,
  getPublishedProjects,
  getPublishedTestimonials,
} from "@/lib/cms";
import { SERVICE_DEPARTMENTS, type ServiceDepartmentKey } from "@/lib/constants";
import {
  SectionEntrance,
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
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About | Nexora Digital Growth & Creative Agency",
  description:
    "Learn about Nexora's mission, vision, values, multidisciplinary studio model, and four-stage digital growth process.",
};

const CORE_VALUES = [
  {
    name: "Clarity",
    description:
      "Make complex digital problems easier to understand and solve.",
  },
  {
    name: "Purposeful Design",
    description:
      "Create experiences that serve users and commercial business objectives.",
  },
  {
    name: "Strategic Thinking",
    description:
      "Understand the root problem before choosing platforms or tactics.",
  },
  {
    name: "Collaboration",
    description:
      "Work transparently alongside clients as an integrated growth partner.",
  },
  {
    name: "Continuous Improvement",
    description:
      "Learn, measure, test, and refine based on verified behaviour.",
  },
  {
    name: "Transparency",
    description:
      "Communicate honestly about capabilities, progress, and real results.",
  },
];

const APPROACH_STAGES = [
  {
    step: "01",
    title: "Discover",
    description:
      "Audit existing infrastructure, positioning, buyer objections, and analytics.",
  },
  {
    step: "02",
    title: "Strategise",
    description:
      "Map website architecture, email lifecycle flows, SEO, and acquisition channels.",
  },
  {
    step: "03",
    title: "Create & Execute",
    description:
      "Design and engineer connected experiences across storefront, web, and marketing.",
  },
  {
    step: "04",
    title: "Optimise & Grow",
    description:
      "Continuously sharpen conversion, retention, and demand performance.",
  },
];

const DISCIPLINES = [
  {
    role: "Strategy & Creative Direction",
    scope:
      "Brand positioning, information architecture, conversion copy structure, and editorial art direction.",
  },
  {
    role: "Web & E-commerce Engineering",
    scope:
      "Shopify storefronts, WordPress platforms, Next.js experiences, performance tuning, and CMS builds.",
  },
  {
    role: "Retention & Lifecycle Automation",
    scope:
      "Klaviyo setup, customer segmentation, automated flows, and brand-true email systems.",
  },
  {
    role: "Growth, Search & Paid Acquisition",
    scope:
      "Technical SEO, conversion rate optimisation, Google Search & Shopping, and Meta Ads.",
  },
];

const WHY_WORK_WITH_US = [
  "Integrated digital capabilities across design, tech, email & marketing",
  "Strategy-led execution grounded in commercial reality",
  "Business-focused design prioritising buyer clarity",
  "Clear communication without inflated promises",
  "Practical, maintainable technology your team can operate",
  "Continuous optimisation backed by clean measurement",
];

export default async function AboutPage() {
  const [settings, teamMembers, projects, testimonials] = await Promise.all([
    getSiteSettings(),
    getPublishedTeamMembers(),
    getPublishedProjects(true),
    getPublishedTestimonials({ featuredOnly: true }),
  ]);

  const storyParagraphs = settings.aboutStoryContent
    .split(/\r?\n\r?\n/)
    .filter((p) => p.trim().length > 0 && !p.startsWith("[Founder note:"));

  return (
    <SystemPageWrapper slug="about">
      {/* 1 & 2. Split Hero */}
      <section className="bg-[#000000] text-white pt-16 pb-20 md:pt-24 md:pb-28 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <HeadingReveal immediate>
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
                About {settings.agencyName}
              </span>
            </HeadingReveal>
            <HeadingReveal immediate delay={0.08}>
              <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06]">
                Good businesses deserve better digital experiences.
              </h1>
            </HeadingReveal>
            <HeadingReveal immediate delay={0.14}>
              <p className="mt-6 text-lg text-white/80 leading-relaxed max-w-2xl">
                We help e-commerce brands and ambitious businesses build
                stronger digital experiences, attract customers, and create
                sustainable growth through thoughtful strategy, effective design,
                reliable technology, and purposeful marketing.
              </p>
            </HeadingReveal>
            <div className="mt-8 flex flex-wrap gap-4">
              <AgencyButton href="/start-a-project" variant="lime" size="lg">
                Start a Project
              </AgencyButton>
              <AgencyButton href="/work" variant="outline-light" size="lg">
                View Concept Case Studies
              </AgencyButton>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-7 space-y-5">
              <Compass className="w-6 h-6 text-[#D5F36A]" />
              <p className="font-display text-2xl font-bold leading-snug">
                Built as a connected studio — never an assembly line of isolated vendors.
              </p>
              <p className="text-sm text-white/75 leading-relaxed">
                We deliberately avoid invented company histories, exaggerated
                headcounts, or unverified claims. Everything we publish reflects
                real capabilities and verified standards.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Our Story */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#000000]/65">
              Our Story &amp; Purpose
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#000000] leading-tight">
              Built around a simple belief: digital should move businesses forward.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-base sm:text-lg text-[#252525]/80 leading-relaxed">
            {storyParagraphs.length > 0 ? (
              storyParagraphs.map((para, idx) => <p key={idx}>{para}</p>)
            ) : (
              <>
                <p>
                  Too many ambitious companies invest in disconnected pieces — a
                  storefront or website focused purely on aesthetics, advertising
                  sending clicks to weak landing pages, or e-commerce operations
                  running without automated retention.
                </p>
                <p>
                  Nexora combines digital strategy, thoughtful creative design,
                  dependable engineering, email automation, and targeted growth
                  marketing under one cohesive identity so every digital
                  touchpoint supports real business objectives.
                </p>
              </>
            )}
          </div>
        </div>
      </SectionEntrance>

      {/* 4 & 5. Mission & Vision */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <InteractiveBorder surface="light" className="p-8 sm:p-10">
            <span className="inline-block px-3 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold uppercase tracking-wider mb-5">
              Our Mission
            </span>
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#000000] leading-snug">
              To help businesses build stronger digital experiences and growth
              systems through thoughtful strategy, effective design, reliable
              technology, and purposeful marketing.
            </p>
          </InteractiveBorder>

          <InteractiveBorder surface="light" className="p-8 sm:p-10">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E7A17B]/30 text-[#000000] text-xs font-bold uppercase tracking-wider mb-5">
              Our Vision
            </span>
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#000000] leading-snug">
              To become a trusted digital growth partner for ambitious
              businesses.
            </p>
          </InteractiveBorder>
        </div>
      </SectionEntrance>

      {/* 6. Core Values */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            eyebrow="Core Values"
            title="Principles that guide every project."
          />
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CORE_VALUES.map((val, i) => (
              <StaggerItem key={val.name}>
                <InteractiveBorder surface="ivory" className="h-full p-7">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#000000]/55">
                    0{i + 1}
                  </span>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#000000] mb-2">
                    {val.name}
                  </h3>
                  <p className="text-sm text-[#252525]/75 leading-relaxed">
                    {val.description}
                  </p>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 7 & 8. What We Do & Who We Work With */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div>
            <SectionHeader
              surface="aubergine"
              eyebrow="What We Do"
              title="Four integrated agency departments."
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {(Object.keys(SERVICE_DEPARTMENTS) as ServiceDepartmentKey[]).map(
                (key) => {
                  const dept = SERVICE_DEPARTMENTS[key];
                  return (
                    <div
                      key={key}
                      className="rounded-2xl border border-white/15 bg-white/[0.04] p-6"
                    >
                      <span className="text-xs font-bold text-[#D5F36A]">
                        Department {dept.number}
                      </span>
                      <h3 className="mt-2 font-display text-lg font-bold text-white mb-2">
                        {dept.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                        {dept.purpose}
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="pt-8 border-t border-white/15">
            <SectionHeader
              surface="aubergine"
              eyebrow="Who We Work With"
              title="Two equal customer segments."
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[#D5F36A]/40 bg-white/[0.04] p-7">
                <ShoppingBag className="w-6 h-6 text-[#D5F36A] mb-3" />
                <h3 className="font-display text-2xl font-bold mb-2">
                  E-commerce Brands &amp; Online Retailers
                </h3>
                <p className="text-sm text-white/75 leading-relaxed mb-4">
                  Shopify brands, beauty and skincare labels, fashion retailers,
                  wellness businesses, and direct-to-consumer consumer brands.
                </p>
                <Link
                  href="/solutions/ecommerce-growth"
                  className="text-xs font-bold uppercase tracking-wider text-[#D5F36A] hover:underline"
                >
                  Explore E-commerce Growth →
                </Link>
              </div>
              <div className="rounded-2xl border border-[#E7A17B]/40 bg-white/[0.04] p-7">
                <Building2 className="w-6 h-6 text-[#E7A17B] mb-3" />
                <h3 className="font-display text-2xl font-bold mb-2">
                  Service Businesses, Startups &amp; Organisations
                </h3>
                <p className="text-sm text-white/75 leading-relaxed mb-4">
                  Professional services, consultants, scaling SMEs, startups,
                  and established organisations entering new markets.
                </p>
                <Link
                  href="/solutions/business-growth"
                  className="text-xs font-bold uppercase tracking-wider text-[#E7A17B] hover:underline"
                >
                  Explore Business Growth →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </SectionEntrance>

      {/* 9. Our Approach */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="ivory"
            eyebrow="Our Approach"
            title="Discover. Strategise. Create & Execute. Optimise & Grow."
          />
          <ProcessTimeline steps={APPROACH_STAGES} surface="ivory" />
        </div>
      </SectionEntrance>

      {/* 10. Our Team (Multidisciplinary Studio — strictly CMS verified profiles only!) */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            surface="white"
            eyebrow="Our Multidisciplinary Studio"
            title={
              teamMembers.length > 0
                ? "The people behind Nexora."
                : "Multidisciplinary capabilities, transparently represented."
            }
            description={
              teamMembers.length > 0
                ? "Verified Nexora leadership and specialist collaborators."
                : "We operate as an integrated multidisciplinary studio spanning strategy, design, development, and growth marketing. Verified individual profiles are published here once confirmed in our CMS — we never display fictional team bios."
            }
          />

          {teamMembers.length > 0 ? (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teamMembers.map((member) => (
                <StaggerItem key={member.id}>
                  <InteractiveBorder surface="ivory" className="h-full p-6">
                    {member.profileImage ? (
                      <div className="w-20 h-20 rounded-2xl overflow-hidden mb-4 border border-[#252525]/15">
                        <img
                          src={member.profileImage}
                          alt={member.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : null}
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#000000]/60">
                      {member.category}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#000000] mt-1">
                      {member.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#E7A17B] bg-[#000000] inline-block px-2.5 py-0.5 rounded-full mt-1.5 mb-3">
                      {member.jobTitle}
                    </p>
                    <p className="text-sm text-[#252525]/80 leading-relaxed">
                      {member.biography}
                    </p>
                  </InteractiveBorder>
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {DISCIPLINES.map((d) => (
                <div
                  key={d.role}
                  className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-6"
                >
                  <Users className="w-5 h-5 text-[#000000] mb-3" />
                  <h3 className="font-display text-lg font-bold text-[#000000] mb-2">
                    {d.role}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#252525]/75 leading-relaxed">
                    {d.scope}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionEntrance>

      {/* 11. Why Work With Us */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#000000]/65">
              Why Work With Us
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#000000]">
              Focused on durable digital capability.
            </h2>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WHY_WORK_WITH_US.map((reason) => (
              <div
                key={reason}
                className="flex items-start gap-3 rounded-xl border border-[#252525]/15 bg-white p-4"
              >
                <CheckCircle2 className="w-4 h-4 text-[#000000] shrink-0 mt-1" />
                <span className="text-sm font-medium text-[#000000]">
                  {reason}
                </span>
              </div>
            ))}
          </div>
        </div>
      </SectionEntrance>

      {/* 12. Featured Projects & Testimonials */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <SectionHeader
              surface="white"
              eyebrow="Selected Work"
              title="Explore our concept portfolio."
            />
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
                      <h3 className="mt-3 font-display text-lg font-bold text-[#000000]">
                        {p.name}
                      </h3>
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

          <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#000000] mt-0.5 shrink-0" />
              <p className="text-sm text-[#252525]/80 max-w-2xl">
                {testimonials.length > 0
                  ? `${testimonials.length} verified client testimonial(s) currently published.`
                  : "Verified customer reviews are published exclusively with documented attribution and explicit permission."}
              </p>
            </div>
            <AgencyButton href="/testimonials" variant="outline-dark">
              Testimonials Page
            </AgencyButton>
          </div>
        </div>
      </SectionEntrance>

      {/* 13. Final CTA */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mb-6">
            Let&apos;s build something that moves your business forward.
          </h2>
          <p className="text-white/80 text-base sm:text-lg mb-8">
            Tell us about your project scope, challenges, and objectives.
          </p>
          <AgencyButton href="/start-a-project" variant="lime" size="lg">
            Start a Project
          </AgencyButton>
        </div>
      </SectionEntrance>
    </SystemPageWrapper>
  );
}
