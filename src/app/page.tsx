import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Layers,
  ShoppingBag,
  Building2,
  ShieldCheck,
  BarChart3,
  MessageSquareQuote,
  Sparkles,
} from "lucide-react";
import {
  getSiteSettings,
  getPublishedSolutions,
  getPublishedProjects,
  getPublishedMetrics,
  getPublishedTestimonials,
  getPublishedArticles,
  getPublishedLeadMagnets,
  getPublishedFaqs,
} from "@/lib/cms";
import {
  SectionEntrance,
  ScrollReveal,
  StaggerGroup,
  StaggerItem,
  HeadingReveal,
  ImageReveal,
  InteractiveBorder,
  ProcessTimeline,
  AnimatedMetric,
} from "@/components/motion/MotionPrimitives";
import {
  AgencyButton,
  SectionHeader,
  ClassificationBadge,
} from "@/components/ui/SitePrimitives";
import { HeroGrowthVisual } from "@/components/home/HeroGrowthVisual";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { LeadMagnetCard } from "@/components/home/LeadMagnetCard";

export const dynamic = "force-dynamic";

const TRUST_CAPABILITIES = [
  "Shopify Store Development",
  "WordPress Development",
  "Klaviyo Automation",
  "SEO & Conversion Optimisation",
  "Paid Acquisition",
];

const PROBLEMS = [
  {
    number: "01",
    title: "Websites that look good but fail to generate enquiries",
    detail:
      "Strong aesthetics without strategic hierarchy leave prospective customers unclear on what you do or why to act.",
  },
  {
    number: "02",
    title: "Online stores struggling to convert mobile traffic",
    detail:
      "Cluttered collection navigation, weak product detail clarity, and cart friction quietly erode return on ad spend.",
  },
  {
    number: "03",
    title: "Disconnected marketing channels",
    detail:
      "Ads, websites, SEO, and email tools operated in separate silos dilute brand credibility and waste budget.",
  },
  {
    number: "04",
    title: "Poor customer retention & unrecovered carts",
    detail:
      "Without structured Klaviyo lifecycle automation, hard-won first-time visitors rarely become repeat buyers.",
  },
  {
    number: "05",
    title: "Unclear digital positioning",
    detail:
      "Generic messaging forces ambitious brands and B2B firms to compete on price rather than strategic value.",
  },
  {
    number: "06",
    title: "Websites that are hard to manage or scale",
    detail:
      "Rigid templates slow down campaign launches and keep teams waiting on developers for routine updates.",
  },
];

const VALUE_PILLARS = [
  {
    step: "Strategy",
    description:
      "Clarify audience positioning, commercial priorities, and conversion paths before writing a line of code.",
  },
  {
    step: "Design",
    description:
      "Editorial visual hierarchy and stroke-border interface craft engineered for buyer comprehension.",
  },
  {
    step: "Technology",
    description:
      "Fast, maintainable Shopify, WordPress, and Next.js infrastructure structured for easy internal updates.",
  },
  {
    step: "Marketing",
    description:
      "Targeted Meta Ads, Google Ads, social distribution, and Klaviyo lifecycle flows aligned to the funnel.",
  },
  {
    step: "Optimisation",
    description:
      "Technical SEO, analytics instrumentation, and conversion rate diagnostics driving continuous progress.",
  },
];

const DIFFERENTIATORS = [
  {
    title: "Strategy before execution",
    description:
      "We diagnose your commercial bottlenecks and audience expectations before choosing themes, platforms, or channels.",
  },
  {
    title: "Design connected to business goals",
    description:
      "Every layout block, headline, and interaction serves clarity, trust, and measurable conversion progress.",
  },
  {
    title: "Integrated capabilities",
    description:
      "Storefront UX, email lifecycle automation, SEO, and paid acquisition work from one unified brief.",
  },
  {
    title: "Conversion-aware development",
    description:
      "Performance, responsive fidelity, accessibility, and clean tracking are built in from day one.",
  },
  {
    title: "Transparent collaboration",
    description:
      "Honest communication about scope, capabilities, evidence, and realistic milestones without inflated promises.",
  },
  {
    title: "Continuous improvement",
    description:
      "Launches are the beginning — we instrument analytics so decisions evolve around verified user behaviour.",
  },
];

const PROCESS_STAGES = [
  {
    step: "01",
    title: "Discover",
    description:
      "Audit your current storefront or website, conversion barriers, customer segments, and commercial objectives.",
  },
  {
    step: "02",
    title: "Strategise",
    description:
      "Architect page hierarchy, platform integrations, retention flows, and demand channels into one connected plan.",
  },
  {
    step: "03",
    title: "Create & Execute",
    description:
      "Design and engineer responsive templates, Klaviyo automations, SEO structure, and conversion landing pages.",
  },
  {
    step: "04",
    title: "Optimise & Grow",
    description:
      "Monitor analytics events, test funnel refinements, and expand capabilities alongside business traction.",
  },
];

export default async function HomePage() {
  const [
    settings,
    solutions,
    featuredProjects,
    metrics,
    testimonials,
    articles,
    leadMagnets,
    faqs,
  ] = await Promise.all([
    getSiteSettings(),
    getPublishedSolutions(),
    getPublishedProjects(true),
    getPublishedMetrics(),
    getPublishedTestimonials({ featuredOnly: true }),
    getPublishedArticles(),
    getPublishedLeadMagnets(),
    getPublishedFaqs("home"),
  ]);

  const flagshipPackages = solutions.flatMap((sol) =>
    sol.packages.map((pkg) => ({
      ...pkg,
      audience: sol.audience === "ECOMMERCE" ? "E-commerce Brands" : "Business Growth",
      solutionHref: `/solutions/${sol.slug}`,
      enquiryHref: `/start-a-project?audience=${
        sol.audience === "ECOMMERCE" ? "ecommerce" : "business"
      }`,
    }))
  );

  return (
    <>
      {/* 1. AUBERGINE HERO (PRD 8.2) */}
      <section className="bg-[#24132F] text-white pt-14 pb-20 md:pt-20 md:pb-28 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-7 text-left">
              <HeadingReveal immediate delay={0}>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.16em]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{settings.heroEyebrow}</span>
                </span>
              </HeadingReveal>

              <HeadingReveal immediate delay={0.08}>
                <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight leading-[1.04] text-white">
                  {settings.heroHeadline}
                </h1>
              </HeadingReveal>

              <HeadingReveal immediate delay={0.16}>
                <p className="mt-6 text-base sm:text-lg lg:text-xl leading-relaxed text-white/80 max-w-2xl">
                  {settings.heroSubheadline}
                </p>
              </HeadingReveal>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <AgencyButton
                  href="/start-a-project"
                  variant="lime"
                  size="lg"
                  trackingEvent="start_project_click"
                  trackingLabel="home_hero_primary"
                >
                  {settings.primaryCtaLabel}
                </AgencyButton>
                <AgencyButton
                  href="/work"
                  variant="outline-light"
                  size="lg"
                  trackingEvent="cta_click"
                  trackingLabel="home_hero_work"
                >
                  {settings.secondaryCtaLabel}
                </AgencyButton>
              </div>

              <p className="mt-6 font-accent text-xl text-[#E7A17B]">
                Strategy, storefront design, email retention &amp; acquisition — built as one system.
              </p>
            </div>

            <div className="lg:col-span-5">
              <HeroGrowthVisual />
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHITE TRUST SIGNALS STRIP (PRD 8.3) */}
      <section className="bg-white text-[#252525] border-b border-[#252525]/10 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#24132F]/65 shrink-0">
              Core Capabilities
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {TRUST_CAPABILITIES.map((cap) => (
                <span
                  key={cap}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#252525]/15 bg-[#F7F5EF] text-xs sm:text-sm font-semibold text-[#24132F]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#24132F]" />
                  <span>{cap}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. IVORY PROBLEM IDENTIFICATION (PRD 8.4) */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="ivory"
              eyebrow="Why Growth Stalls"
              annotation="Sound familiar?"
              title="Most digital friction comes from disconnected execution."
              description="Whether you run an online storefront or a B2B organisation, visual polish alone cannot overcome structural gaps in positioning, conversion UX, and follow-up."
            />
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PROBLEMS.map((problem) => (
              <StaggerItem key={problem.number}>
                <InteractiveBorder surface="light" className="h-full p-6 sm:p-7">
                  <span className="inline-block font-display text-xs font-bold tracking-[0.14em] text-[#E7A17B] bg-[#24132F] px-3 py-1 rounded-full mb-4">
                    PROBLEM {problem.number}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#24132F] mb-3">
                    {problem.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#252525]/75">
                    {problem.detail}
                  </p>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 4. WHITE VALUE PROPOSITION (PRD 8.5) */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="white"
              eyebrow="Our Philosophy"
              annotation="Connected systems win"
              title="Growth works better when everything works together."
              description="We help e-commerce brands and ambitious businesses attract more customers, convert more opportunities, and grow revenue through strategic design, technology, and digital marketing."
            />
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {VALUE_PILLARS.map((pillar, i) => (
              <StaggerItem key={pillar.step}>
                <InteractiveBorder
                  surface="ivory"
                  className="h-full p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#24132F]/60">
                        0{i + 1}
                      </span>
                      <Layers className="w-4 h-4 text-[#24132F]" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#24132F] mb-2.5">
                      {pillar.step}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#252525]/75">
                      {pillar.description}
                    </p>
                  </div>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 5. AUBERGINE AUDIENCE SELECTOR (PRD 8.6) */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="aubergine"
              eyebrow="Two Dedicated Pathways"
              annotation="Choose your track"
              title="One agency identity. Tailored growth architecture for your business model."
              description="Both customer segments receive equal strategic priority — with solutions engineered specifically around how your buyers discover, trust, and convert."
            />
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <StaggerItem>
              <InteractiveBorder
                surface="aubergine"
                highlightColor="lime"
                className="h-full p-8 sm:p-10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-6">
                    <span className="px-3.5 py-1 rounded-full border border-[#D5F36A]/50 text-[#D5F36A] text-xs font-bold uppercase tracking-[0.14em]">
                      Market A • Online Retail
                    </span>
                    <div className="w-11 h-11 rounded-full bg-[#D5F36A] text-[#24132F] flex items-center justify-center">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-3xl font-bold text-white mb-4">
                    E-commerce Growth
                  </h3>
                  <p className="text-white/80 leading-relaxed mb-6">
                    For Shopify store owners, beauty and skincare labels, fashion
                    brands, wellness businesses, and consumer product retailers
                    seeking higher storefront conversion and lifecycle retention.
                  </p>
                  <ul className="space-y-2.5 mb-8 text-sm text-white/85">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#D5F36A] shrink-0" />
                      <span>Shopify store design, redesign &amp; CRO</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#D5F36A] shrink-0" />
                      <span>Klaviyo setup &amp; automated lifecycle retention flows</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#D5F36A] shrink-0" />
                      <span>Meta Ads, Google Shopping &amp; e-commerce SEO</span>
                    </li>
                  </ul>
                </div>
                <AgencyButton
                  href="/solutions/ecommerce-growth"
                  variant="lime"
                  trackingEvent="audience_selector"
                  trackingLabel="Explore E-commerce Growth"
                  audience="ecommerce"
                >
                  Explore E-commerce Growth
                </AgencyButton>
              </InteractiveBorder>
            </StaggerItem>

            <StaggerItem>
              <InteractiveBorder
                surface="aubergine"
                highlightColor="coral"
                className="h-full p-8 sm:p-10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-6">
                    <span className="px-3.5 py-1 rounded-full border border-[#E7A17B]/50 text-[#E7A17B] text-xs font-bold uppercase tracking-[0.14em]">
                      Market B • Services &amp; B2B
                    </span>
                    <div className="w-11 h-11 rounded-full bg-[#E7A17B] text-[#24132F] flex items-center justify-center">
                      <Building2 className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-3xl font-bold text-white mb-4">
                    Business Growth
                  </h3>
                  <p className="text-white/80 leading-relaxed mb-6">
                    For service providers, consultants, startups, SMEs, and
                    established organisations building credibility, search
                    visibility, and dependable inbound enquiry pipelines.
                  </p>
                  <ul className="space-y-2.5 mb-8 text-sm text-white/85">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#E7A17B] shrink-0" />
                      <span>WordPress &amp; custom business website builds</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#E7A17B] shrink-0" />
                      <span>Dedicated landing pages &amp; lead capture forms</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#E7A17B] shrink-0" />
                      <span>Technical SEO, Google Search &amp; Meta lead campaigns</span>
                    </li>
                  </ul>
                </div>
                <AgencyButton
                  href="/solutions/business-growth"
                  variant="outline-light"
                  trackingEvent="audience_selector"
                  trackingLabel="Explore Business Growth"
                  audience="business"
                >
                  Explore Business Growth
                </AgencyButton>
              </InteractiveBorder>
            </StaggerItem>
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 6. WHITE FEATURED SOLUTIONS (PRD 8.7) */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="white"
              eyebrow="Flagship Solutions"
              annotation="Configurable scopes"
              title="Connected growth systems tailored to your stage."
              description="Rather than forcing isolated services, we structure configurable solution systems around your current objective. Only the components your business needs are included."
            />
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {flagshipPackages.map((pkg) => (
              <StaggerItem key={pkg.name}>
                <InteractiveBorder
                  surface="ivory"
                  className="h-full p-7 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-[#24132F] text-[#D5F36A] text-[11px] font-bold uppercase tracking-[0.12em] mb-4">
                      {pkg.audience}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#24132F] mb-2">
                      {pkg.name.replace(/^[A-C]\.\s*/, "")}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#252525]/75 mb-5">
                      {pkg.summary}
                    </p>
                    <ul className="space-y-2 mb-6 border-t border-[#252525]/10 pt-4">
                      {pkg.components.slice(0, 5).map((comp) => (
                        <li
                          key={comp}
                          className="flex items-start gap-2 text-xs sm:text-sm text-[#252525]/85"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#24132F] mt-1.5 shrink-0" />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#252525]/10">
                    <Link
                      href={pkg.solutionHref}
                      className="text-xs font-bold uppercase tracking-wider text-[#24132F] hover:underline"
                    >
                      Explore Solution
                    </Link>
                    <Link
                      href={pkg.enquiryHref}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#24132F] text-[#D5F36A] text-xs font-bold hover:bg-[#351d45] transition-colors"
                    >
                      <span>Configure</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 7. IVORY FEATURED WORK (PRD 8.8) */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.14em] border border-[#24132F]/20 text-[#24132F] bg-[#24132F]/5 mb-4">
                Featured Work
              </span>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#24132F]">
                Architectural concepts &amp; digital builds.
              </h2>
              <p className="mt-4 text-base md:text-lg text-[#252525]/75">
                Every showcase clearly states its classification. Concept
                projects illustrate Nexora&apos;s design and system standards
                without claiming client revenue.
              </p>
            </div>
            <AgencyButton href="/work" variant="aubergine">
              View All Work
            </AgencyButton>
          </div>

          <StaggerGroup className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {featuredProjects.map((project) => (
              <StaggerItem key={project.id}>
                <InteractiveBorder
                  surface="light"
                  className="h-full overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <Link href={`/work/${project.slug}`} className="block">
                      <ImageReveal className="aspect-[16/10] bg-[#24132F]/5 border-b border-[#252525]/10">
                        <img
                          src={project.coverImage}
                          alt={`${project.name} — ${project.classification} showcase`}
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                        />
                      </ImageReveal>
                    </Link>
                    <div className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <ClassificationBadge classification={project.classification} />
                        <span className="text-xs font-semibold text-[#252525]/65">
                          {project.industry}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-[#24132F] mb-2">
                        <Link
                          href={`/work/${project.slug}`}
                          className="hover:underline"
                        >
                          {project.name}
                        </Link>
                      </h3>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#24132F]/60 mb-3">
                        {project.projectType} • {project.platform}
                      </p>
                      <p className="text-sm leading-relaxed text-[#252525]/80 mb-5">
                        {project.shortDescription}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-3 border-t border-[#252525]/10 flex items-center justify-between">
                    <span className="text-xs text-[#252525]/65">
                      {project.deliverables.length} key deliverables
                    </span>
                    <Link
                      href={`/work/${project.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#24132F] hover:underline"
                    >
                      <span>View Case Study</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </SectionEntrance>

      {/* 8. AUBERGINE SUCCESS METRICS SECTION — MANDATORY SEPARATE SECTION (PRD 8.9) */}
      <SectionEntrance surface="aubergine" id="success-metrics">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="aubergine"
              eyebrow="Measurable Progress"
              annotation="Evidence-first governance"
              title="Growth should be measurable."
              description="We believe great digital work should create meaningful business value. Here's how we measure progress and demonstrate the impact of our work."
            />
          </ScrollReveal>

          {metrics.length > 0 ? (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {metrics.map((metric) => (
                <StaggerItem key={metric.id}>
                  <InteractiveBorder surface="aubergine" className="h-full p-7">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
                      {metric.category.replace("_", " ")}
                    </span>
                    <div className="mt-3 font-display text-4xl sm:text-5xl font-extrabold text-white">
                      <AnimatedMetric value={metric.value} unit={metric.unit} />
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold text-white">
                      {metric.name}
                    </h3>
                    <dl className="mt-4 pt-4 border-t border-white/15 space-y-1.5 text-xs text-white/75">
                      <div>
                        <dt className="inline font-semibold text-white/90">Baseline: </dt>
                        <dd className="inline">{metric.baseline}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-white/90">Period: </dt>
                        <dd className="inline">{metric.measurementPeriod}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-white/90">Method: </dt>
                        <dd className="inline">{metric.measurementMethod}</dd>
                      </div>
                      {metric.project ? (
                        <div>
                          <dt className="inline font-semibold text-white/90">Project: </dt>
                          <dd className="inline">
                            <Link
                              href={`/work/${metric.project.slug}`}
                              className="text-[#D5F36A] underline"
                            >
                              {metric.project.name}
                            </Link>
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  </InteractiveBorder>
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#D5F36A]/40 bg-white/[0.04] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="w-6 h-6 text-[#D5F36A] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      Zero Fabricated Counters Policy
                    </h3>
                    <p className="text-sm text-white/75 mt-1 max-w-3xl">
                      Nexora only publishes client performance figures when
                      backed by documented baselines, defined measurement
                      periods, analytical evidence, and explicit client
                      permission. Until verified client engagements are logged
                      in our CMS, we highlight the exact metrics we instrument
                      and track across client systems.
                    </p>
                  </div>
                </div>
              </div>

              <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StaggerItem>
                  <InteractiveBorder surface="aubergine" className="h-full p-6">
                    <BarChart3 className="w-5 h-5 text-[#D5F36A] mb-4" />
                    <h4 className="font-display text-xl font-bold text-white mb-3">
                      E-commerce Measurement
                    </h4>
                    <ul className="space-y-2 text-sm text-white/75">
                      <li>• Storefront checkout conversion rate</li>
                      <li>• Average order value &amp; cart progression</li>
                      <li>• Klaviyo flow &amp; abandoned cart recovery</li>
                      <li>• Repeat purchase cadence</li>
                    </ul>
                  </InteractiveBorder>
                </StaggerItem>
                <StaggerItem>
                  <InteractiveBorder surface="aubergine" className="h-full p-6">
                    <BarChart3 className="w-5 h-5 text-[#E7A17B] mb-4" />
                    <h4 className="font-display text-xl font-bold text-white mb-3">
                      Business Growth Measurement
                    </h4>
                    <ul className="space-y-2 text-sm text-white/75">
                      <li>• Qualified inbound enquiries generated</li>
                      <li>• Landing page &amp; form completion rates</li>
                      <li>• Organic search visibility progression</li>
                      <li>• Paid acquisition cost-per-lead</li>
                    </ul>
                  </InteractiveBorder>
                </StaggerItem>
                <StaggerItem>
                  <InteractiveBorder surface="aubergine" className="h-full p-6">
                    <ShieldCheck className="w-5 h-5 text-[#D5F36A] mb-4" />
                    <h4 className="font-display text-xl font-bold text-white mb-3">
                      Evidence Requirements
                    </h4>
                    <ul className="space-y-2 text-sm text-white/75">
                      <li>• Pre-engagement documented baseline</li>
                      <li>• Verified analytics source (GA4, Shopify, Klaviyo)</li>
                      <li>• Transparent attribution window</li>
                      <li>• Explicit written client approval</li>
                    </ul>
                  </InteractiveBorder>
                </StaggerItem>
              </StaggerGroup>
            </div>
          )}
        </div>
      </SectionEntrance>

      {/* 9. WHITE CUSTOMER TESTIMONIALS SECTION — MANDATORY SEPARATE SECTION (PRD 8.10) */}
      <SectionEntrance surface="white" id="testimonials">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.14em] border border-[#24132F]/20 text-[#24132F] bg-[#24132F]/5 mb-4">
                Client Trust
              </span>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#24132F]">
                What our clients say.
              </h2>
            </div>
            <AgencyButton href="/testimonials" variant="outline-dark">
              Read All Testimonials
            </AgencyButton>
          </div>

          {testimonials.length > 0 ? (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <StaggerItem key={t.id}>
                  <InteractiveBorder
                    surface="ivory"
                    className="h-full p-7 flex flex-col justify-between"
                  >
                    <div>
                      <MessageSquareQuote className="w-6 h-6 text-[#24132F]/40 mb-4" />
                      <p className="text-base leading-relaxed text-[#252525] mb-6">
                        &ldquo;{t.quoteText}&rdquo;
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#252525]/10">
                      <p className="font-display font-bold text-[#24132F]">
                        {t.customerName}
                      </p>
                      <p className="text-xs text-[#252525]/70">
                        {t.role ? `${t.role}, ` : ""}
                        {t.company}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {t.industry ? (
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#252525]/15">
                            {t.industry}
                          </span>
                        ) : null}
                        {t.relatedProject ? (
                          <Link
                            href={`/work/${t.relatedProject.slug}`}
                            className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#24132F] text-[#D5F36A]"
                          >
                            {t.relatedProject.name}
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </InteractiveBorder>
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <div className="rounded-3xl border border-[#252525]/15 bg-[#F7F5EF] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#24132F]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verified Review Standard</span>
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#24132F]">
                  Real client reviews only — published strictly with client approval.
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-[#252525]/75">
                  We never publish invented names, placeholder quotes, or
                  fabricated ratings. As verified partner engagements complete and
                  clients confirm publication permission in our CMS, reviews
                  across Website Development, Shopify, Email Marketing, and
                  Digital Marketing appear here with full attribution.
                </p>
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <AgencyButton href="/testimonials" variant="aubergine">
                  Explore Review Standards
                </AgencyButton>
              </div>
            </div>
          )}
        </div>
      </SectionEntrance>

      {/* 10. IVORY WHY CHOOSE US (PRD 8.11) */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="ivory"
              eyebrow="Why Nexora"
              annotation="Built for clarity"
              title="A strategic growth partner, not a disconnected vendor."
            />
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {DIFFERENTIATORS.map((item) => (
              <StaggerItem key={item.title}>
                <InteractiveBorder surface="light" className="h-full p-6 sm:p-7">
                  <h3 className="font-display text-xl font-bold text-[#24132F] mb-2.5">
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

      {/* 11. WHITE OUR PROCESS (PRD 8.12) */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="white"
              eyebrow="Our Process"
              annotation="Structured execution"
              title="Four deliberate stages from diagnosis to compounding growth."
            />
          </ScrollReveal>

          <ProcessTimeline steps={PROCESS_STAGES} surface="white" />
        </div>
      </SectionEntrance>

      {/* 12. IVORY ABOUT INTRODUCTION (PRD 8.13) */}
      <SectionEntrance surface="ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#252525]/15 bg-white p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <span className="inline-block text-xs font-bold uppercase tracking-[0.14em] text-[#24132F]/65 mb-3">
                About {settings.agencyName}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#24132F] leading-tight">
                Good businesses deserve better digital experiences.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#252525]/80 max-w-2xl">
                We bring strategic thinking, editorial design, dependable web
                technology, lifecycle email automation, and purposeful digital
                marketing together so ambitious brands and businesses can grow
                without fragmented execution.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <AgencyButton href="/about" variant="aubergine" size="lg">
                Explore Our Approach
              </AgencyButton>
            </div>
          </div>
        </div>
      </SectionEntrance>

      {/* 13. WHITE INSIGHTS AND RESOURCES (PRD 8.14) */}
      <SectionEntrance surface="white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.14em] border border-[#24132F]/20 text-[#24132F] bg-[#24132F]/5 mb-4">
                Insights &amp; Resources
              </span>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#24132F]">
                Practical thinking &amp; ready-to-use growth frameworks.
              </h2>
            </div>
            <AgencyButton href="/insights" variant="outline-dark">
              Explore All Insights
            </AgencyButton>
          </div>

          <StaggerGroup className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
            {articles.slice(0, 3).map((article) => (
              <StaggerItem key={article.id}>
                <InteractiveBorder
                  surface="light"
                  className="h-full overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {article.coverImage ? (
                      <Link href={`/insights/${article.slug}`} className="block">
                        <ImageReveal className="aspect-[16/10] border-b border-[#252525]/10 bg-[#F7F5EF]">
                          <img
                            src={article.coverImage}
                            alt={article.title}
                            className="w-full h-full object-cover"
                          />
                        </ImageReveal>
                      </Link>
                    ) : null}
                    <div className="p-6">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#24132F]/65 mb-2.5">
                        <span>{article.category}</span>
                        <span>{article.readTimeMinutes} min read</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#24132F] mb-2.5">
                        <Link
                          href={`/insights/${article.slug}`}
                          className="hover:underline"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-[#252525]/75 leading-relaxed">
                        {article.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <Link
                      href={`/insights/${article.slug}`}
                      className="inline-flex items-center gap-1 text-sm font-bold text-[#24132F] hover:underline"
                    >
                      <span>Read Article</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </InteractiveBorder>
              </StaggerItem>
            ))}
          </StaggerGroup>

          {leadMagnets.length > 0 ? (
            <div>
              <h3 className="font-display text-2xl font-bold text-[#24132F] mb-6">
                Free Practical Frameworks &amp; Audits
              </h3>
              <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {leadMagnets.map((lm) => (
                  <StaggerItem key={lm.id}>
                    <LeadMagnetCard resource={lm} />
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>
          ) : null}
        </div>
      </SectionEntrance>

      {/* 14. IVORY FAQS (PRD 8.15) */}
      <SectionEntrance surface="ivory">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SectionHeader
              surface="ivory"
              align="center"
              eyebrow="Common Questions"
              title="Clarity before we begin."
              description="Straight answers on how we work, which platforms we build on, and how projects are scoped."
            />
          </ScrollReveal>

          <FaqAccordion items={faqs} surface="ivory" />
        </div>
      </SectionEntrance>

      {/* 15. AUBERGINE FINAL CTA (PRD 8.16) */}
      <SectionEntrance surface="aubergine">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollReveal>
            <p className="font-accent text-2xl text-[#E7A17B] mb-3">
              Your next stage starts with one conversation
            </p>
            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-white">
              Ready to build something that moves your business forward?
            </h2>
            <p className="mt-6 text-base sm:text-lg text-white/75 max-w-2xl mx-auto">
              Tell us about your e-commerce store or business goals using our
              guided project brief. Our team will review your requirements and
              reply with clear next steps.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <AgencyButton
                href="/start-a-project"
                variant="lime"
                size="lg"
                trackingEvent="start_project_click"
                trackingLabel="home_final_cta"
              >
                Start a Project
              </AgencyButton>
              <AgencyButton href="/services" variant="outline-light" size="lg">
                Explore Services
              </AgencyButton>
            </div>
          </ScrollReveal>
        </div>
      </SectionEntrance>
    </>
  );
}
