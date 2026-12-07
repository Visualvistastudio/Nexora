import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SOLUTIONS,
  DEFAULT_PROJECTS,
  DEFAULT_LEAD_MAGNETS,
  DEFAULT_FAQS,
} from "@/lib/default-data";
import { SERVICE_DEPARTMENTS, type ServiceDepartmentKey } from "@/lib/constants";
import type { StudioDocument, StudioNode, StudioStyleProps } from "@/lib/studio/types";

const FOUR_STAGE_PROCESS = [
  {
    badge: "01 · DISCOVER",
    title: "Discover",
    description:
      "Assess existing digital presence, customer touchpoints, conversion bottlenecks, and growth priorities.",
  },
  {
    badge: "02 · STRATEGISE",
    title: "Strategise",
    description:
      "Map the exact architecture across web development, email automation, SEO, and paid media.",
  },
  {
    badge: "03 · CREATE & EXECUTE",
    title: "Create & Execute",
    description:
      "Design and implement conversion-focused builds, Klaviyo flows, landing pages, and campaign assets.",
  },
  {
    badge: "04 · OPTIMISE & GROW",
    title: "Optimise & Grow",
    description:
      "Measure funnel behaviour transparently and continuously refine conversion performance.",
  },
];

const HOME_BENCHMARK_METRICS = [
  {
    value: "2–3×",
    label: "Target Conversion Readiness",
    detail: "Target Benchmark · Storefront & Funnel CRO",
  },
  {
    value: "5 FLOWS",
    label: "Automated Klaviyo Lifecycle",
    detail: "Target Benchmark · Welcome to Win-Back",
  },
  {
    value: "< 2.5s",
    label: "Target Mobile Load Speed",
    detail: "Target Benchmark · Core Web Vitals Standard",
  },
  {
    value: "30%+",
    label: "Target Email Revenue Share",
    detail: "Target Benchmark · DTC Retention Architecture",
  },
  {
    value: "100%",
    label: "Configurable Growth Scope",
    detail: "Target Benchmark · Built Around Priorities",
  },
  {
    value: "24/7",
    label: "Automated Cart & Lead Capture",
    detail: "Target Benchmark · Connected Acquisition Systems",
  },
];

function createTemplateHelpers(slug: string) {
  let seq = 0;
  const uid = (prefix: string) => {
    seq += 1;
    const clean = slug.replace(/[^a-z0-9]/gi, "").slice(0, 12) || "pg";
    return `${prefix}_${clean}_${seq}`;
  };

  const heading = (
    name: string,
    text: string,
    opts?: {
      tag?: "h1" | "h2" | "h3" | "h4";
      eyebrow?: string;
      styles?: StudioStyleProps;
    }
  ): StudioNode => ({
    id: uid("hdg"),
    type: "heading",
    name,
    content: {
      tag: opts?.tag || "h2",
      eyebrow: opts?.eyebrow || "",
      text,
    },
    styles: {
      fontFamily: "display",
      fontSize: opts?.tag === "h1" ? "4xl" : opts?.tag === "h3" ? "xl" : "3xl",
      fontWeight: "bold",
      ...(opts?.styles || {}),
    },
    children: [],
  });

  const text = (
    name: string,
    body: string,
    styles?: StudioStyleProps
  ): StudioNode => ({
    id: uid("txt"),
    type: "text",
    name,
    content: { text: body },
    styles: { fontSize: "base", ...(styles || {}) },
    children: [],
  });

  const button = (
    name: string,
    label: string,
    href: string,
    variant: "lime" | "black" | "outline-dark" | "outline-light" = "lime",
    styles?: StudioStyleProps
  ): StudioNode => ({
    id: uid("btn"),
    type: "button",
    name,
    content: { label, href, variant },
    styles: { ...(styles || {}) },
    children: [],
  });

  const section = (
    name: string,
    preset: "black" | "ivory" | "white",
    children: StudioNode[],
    opts?: {
      paddingY?: "compact" | "normal" | "hero";
      maxWidth?: "boxed" | "narrow" | "full";
      cssId?: string;
      borderBottom?: boolean;
    }
  ): StudioNode => ({
    id: uid("sec"),
    type: "section",
    name,
    content: {
      backgroundPreset: preset,
      maxWidth: opts?.maxWidth || "boxed",
      paddingY: opts?.paddingY || "normal",
      borderBottom: opts?.borderBottom ?? true,
    },
    styles: {
      backgroundMode: "solid",
      backgroundColor:
        preset === "black"
          ? "#000000"
          : preset === "ivory"
            ? "#F7F5EF"
            : "#FFFFFF",
      textColor: preset === "black" ? "#FFFFFF" : "#252525",
    },
    advanced: opts?.cssId ? { cssId: opts.cssId } : undefined,
    children,
  });

  return { uid, heading, text, button, section };
}

function buildSolutionStudioDocument(
  solIndex: 0 | 1,
  slug: string
): StudioDocument {
  const sol = DEFAULT_SOLUTIONS[solIndex] || DEFAULT_SOLUTIONS[0];
  const { uid, heading, text, button, section } = createTemplateHelpers(slug);
  const audienceFaqKey = sol.audience === "ECOMMERCE" ? "ecommerce" : "business";
  const matchedFaqs = [
    ...sol.faqs,
    ...DEFAULT_FAQS.filter((f) => f.placements.includes(audienceFaqKey)).map((f) => ({
      question: f.question,
      answer: f.answer,
    })),
  ];

  // Section 1: Hero
  const heroSec = section(
    `01 · ${sol.name} Hero`,
    "black",
    [
      heading(`${sol.name} Headline`, sol.heroHeading, {
        tag: "h1",
        eyebrow: sol.badge,
      }),
      text(`${sol.name} Subheading`, sol.heroSubheading, { fontSize: "xl" }),
      text(`${sol.name} Audience`, sol.heroDescription, { fontSize: "base" }),
      {
        id: uid("con"),
        type: "container",
        name: "Hero CTA Actions",
        content: {},
        styles: {
          display: "flex",
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 14,
          marginTop: 8,
        },
        children: [
          button("Primary Solution CTA", sol.ctaLabel, sol.ctaHref, "lime"),
          button("Packages CTA", "Explore Configurable Packages", "#packages", "outline-light"),
        ],
      },
    ],
    { paddingY: "hero" }
  );

  // Section 2: Overview & Audience Scope
  const overviewSec = section(`02 · Audience & Positioning`, "ivory", [
    {
      id: uid("grd"),
      type: "grid",
      name: "Positioning Split",
      content: { columns: 2, preset: "2-col" },
      styles: { display: "grid", gridColumns: 2, gap: 32 },
      children: [
        {
          id: uid("col"),
          type: "column",
          name: "Solution Overview",
          content: {},
          styles: { display: "flex", flexDirection: "column", gap: 12 },
          children: [
            heading("Pathway Title", sol.name, {
              eyebrow: "TAILORED GROWTH PATHWAY",
            }),
            text("Pathway Description", sol.shortDescription, { fontSize: "lg" }),
            text("Audience Fit", sol.heroDescription),
          ],
        },
        {
          id: uid("col"),
          type: "column",
          name: "Included Services Card",
          content: {},
          styles: { display: "flex", flexDirection: "column", gap: 12 },
          children: [
            {
              id: uid("crd"),
              type: "card",
              name: "Solution Scope Summary",
              content: {
                equalHeight: true,
                cardVariant: "dark",
                badge: "CONFIGURABLE ARCHITECTURE",
              },
              styles: { paddingTop: 28, paddingRight: 28, paddingBottom: 28, paddingLeft: 28 },
              children: [
                heading("Scope Heading", "Included Disciplines", { tag: "h3" }),
                text(
                  "Included Disciplines List",
                  sol.includedServiceSlugs
                    .map((s) => {
                      const found = DEFAULT_SERVICES.find((srv) => srv.slug === s);
                      return `• ${found ? found.name : s}`;
                    })
                    .join("\n")
                ),
                button("Configure Solution", sol.ctaLabel, sol.ctaHref, "lime"),
              ],
            },
          ],
        },
      ],
    },
  ]);

  // Section 3: Main Challenges Addressed
  const challengesSec = section(`03 · Challenges Addressed`, "white", [
    heading("Challenges Heading", "Where digital growth breaks down without unified architecture.", {
      eyebrow: "PROBLEMS WE SOLVE",
    }),
    {
      id: uid("cg"),
      type: "card-grid",
      name: "Solution Challenges Grid",
      content: {
        columns: 3,
        contentAlign: "left",
        cardVariant: "auto",
        cards: sol.mainChallenges.map((ch, idx) => ({
          badge: `CHALLENGE 0${idx + 1}`,
          title: ch.title,
          description: ch.description,
          buttonLabel: "Solve This",
          buttonHref: sol.ctaHref,
        })),
      },
      styles: {},
      children: [],
    },
  ]);

  // Section 4: Methodology Pillars
  const methodologySec = section(`04 · Methodology & Framework`, "black", [
    heading("Methodology Heading", `How we engineer ${sol.name}.`, {
      eyebrow: "OUR METHODOLOGY",
    }),
    {
      id: uid("cg"),
      type: "card-grid",
      name: "Methodology Pillars",
      content: {
        columns: 3,
        contentAlign: "left",
        cardVariant: "dark",
        cards: sol.methodology.map((m) => ({
          badge: "PILLAR",
          title: m.title,
          description: m.description,
        })),
      },
      styles: {},
      children: [],
    },
  ]);

  // Section 5: Configurable Packages (Full individual editable cards!)
  const packagesSec = section(
    `05 · Configurable Packages`,
    "white",
    [
      heading("Packages Heading", `Configurable ${sol.name} Packages`, {
        eyebrow: "MODULAR ENGAGEMENT MODELS",
      }),
      text(
        "Packages Subtitle",
        "Every engagement starts with your current stage. Choose a complete blueprint or customise individual components."
      ),
      {
        id: uid("grd"),
        type: "grid",
        name: "Packages Grid",
        content: { columns: Math.min(3, Math.max(1, sol.packages.length)), preset: "3-col" },
        styles: { display: "grid", gridColumns: Math.min(3, Math.max(1, sol.packages.length)), gap: 24 },
        children: sol.packages.map((pkg) => ({
          id: uid("crd"),
          type: "card",
          name: pkg.name,
          content: {
            equalHeight: true,
            cardVariant: "elevated",
            contentAlign: "left",
            badge: "CONFIGURABLE",
          },
          styles: { paddingTop: 28, paddingRight: 28, paddingBottom: 28, paddingLeft: 28 },
          children: [
            heading(pkg.name, pkg.name, { tag: "h3" }),
            text(`${pkg.name} Summary`, pkg.summary),
            text(
              `${pkg.name} Components`,
              pkg.components.map((comp) => `• ${comp}`).join("\n"),
              { fontSize: "sm" }
            ),
            button(`Select ${pkg.name}`, "Configure Scope", sol.ctaHref, "black"),
          ],
        })),
      },
    ],
    { cssId: "packages" }
  );

  // Section 6: Deliverables & Connected Services
  const deliverablesSec = section(`06 · Deliverables & Services`, "ivory", [
    heading("Deliverables Heading", "Included Capabilities & Practical Deliverables", {
      eyebrow: "WHAT WE DELIVER",
    }),
    {
      id: uid("cg"),
      type: "card-grid",
      name: "Solution Deliverables List",
      content: {
        columns: 3,
        cards: sol.deliverables.map((d, idx) => ({
          badge: `0${idx + 1}`,
          title: d,
          description: `Configured around your ${sol.name.toLowerCase()} objectives.`,
        })),
      },
      styles: {},
      children: [],
    },
    {
      id: uid("svg"),
      type: "services-grid",
      name: "Related Agency Services",
      content: {
        limit: 6,
        columns: 3,
        ctaLabel: "Explore Service",
        showBadge: true,
        buttonStyle: "solid",
      },
      styles: { marginTop: 24 },
      children: [],
    },
  ]);

  // Section 7: Case Study Showcases
  const workSec = section(`07 · Concept & Portfolio Work`, "white", [
    heading("Work Heading", `Digital builds aligned with ${sol.name}.`, {
      eyebrow: "PORTFOLIO & CONCEPTS",
    }),
    {
      id: uid("prg"),
      type: "projects-grid",
      name: "Solution Projects Grid",
      content: {
        limit: 3,
        columns: 3,
        showImage: true,
        showBadge: true,
        ctaLabel: "View Case Study",
      },
      styles: {},
      children: [],
    },
  ]);

  // Section 8: Four-Stage Process
  const processSec = section(`08 · Four-Stage Workflow`, "ivory", [
    heading("Process Heading", "Discover. Strategise. Create & Execute. Optimise & Grow.", {
      eyebrow: "HOW WE WORK TOGETHER",
    }),
    {
      id: uid("cg"),
      type: "card-grid",
      name: "Process Timeline Cards",
      content: {
        columns: 4,
        cards: FOUR_STAGE_PROCESS,
      },
      styles: {},
      children: [],
    },
  ]);

  // Section 9: FAQs & Final CTA
  const faqSec = section(`09 · ${sol.name} FAQs`, "white", [
    heading("FAQ Heading", `Frequently asked questions on ${sol.name}.`, {
      eyebrow: "QUESTIONS & CLARITY",
    }),
    {
      id: uid("faq"),
      type: "faq-list",
      name: `${sol.name} FAQs`,
      content: { items: matchedFaqs },
      styles: {},
      children: [],
    },
  ]);

  const ctaSec = section(
    `10 · Final Solution CTA`,
    "black",
    [
      {
        id: uid("cta"),
        type: "cta-banner",
        name: "Solution Closing Callout",
        content: {
          eyebrow: sol.badge,
          heading: `Ready to build a connected ${sol.name.toLowerCase()} system?`,
          description: sol.shortDescription,
          buttonLabel: sol.ctaLabel,
          buttonHref: sol.ctaHref,
          buttonBgColor: "#D5F36A",
          buttonTextColor: "#000000",
        },
        styles: { paddingTop: 40, paddingRight: 40, paddingBottom: 40, paddingLeft: 40 },
        children: [],
      },
    ],
    { borderBottom: false }
  );

  return {
    version: 2,
    root: [
      heroSec,
      overviewSec,
      challengesSec,
      methodologySec,
      packagesSec,
      deliverablesSec,
      workSec,
      processSec,
      faqSec,
      ctaSec,
    ],
    pageSettings: {},
  };
}

export function createFullStudioDocumentForSystemPage(slug: string): StudioDocument {
  if (slug === "solutions-ecommerce-growth") {
    return buildSolutionStudioDocument(0, slug);
  }
  if (slug === "solutions-business-growth") {
    return buildSolutionStudioDocument(1, slug);
  }

  const { uid, heading, text, button, section } = createTemplateHelpers(slug);

  if (slug === "home") {
    const ecom = DEFAULT_SOLUTIONS[0];
    const biz = DEFAULT_SOLUTIONS[1];

    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Hero Section",
          "black",
          [
            heading("Hero Headline", DEFAULT_SITE_SETTINGS.heroHeadline, {
              tag: "h1",
              eyebrow: DEFAULT_SITE_SETTINGS.heroEyebrow,
            }),
            text("Hero Subheadline", DEFAULT_SITE_SETTINGS.heroSubheadline, {
              fontSize: "xl",
            }),
            {
              id: uid("con"),
              type: "container",
              name: "Hero Buttons",
              content: {},
              styles: {
                display: "flex",
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 14,
                marginTop: 10,
              },
              children: [
                button("Primary Hero CTA", DEFAULT_SITE_SETTINGS.primaryCtaLabel, "/start-a-project", "lime"),
                button("Secondary Hero CTA", DEFAULT_SITE_SETTINGS.secondaryCtaLabel, "/work", "outline-light"),
              ],
            },
          ],
          { paddingY: "hero" }
        ),

        section("02 · Audience Pathways", "ivory", [
          heading("Pathways Heading", "Two clear pathways built under one roof.", {
            eyebrow: "WHO WE SERVE",
          }),
          {
            id: uid("grd"),
            type: "grid",
            name: "Two Audience Cards",
            content: { columns: 2, preset: "2-col" },
            styles: { display: "grid", gridColumns: 2, gap: 24 },
            children: [
              {
                id: uid("crd"),
                type: "card",
                name: ecom.name,
                content: {
                  equalHeight: true,
                  cardVariant: "elevated",
                  badge: ecom.badge,
                },
                styles: { paddingTop: 28, paddingRight: 28, paddingBottom: 28, paddingLeft: 28 },
                children: [
                  heading(ecom.name, ecom.name, { tag: "h3" }),
                  text(`${ecom.name} Intro`, ecom.shortDescription),
                  button(`Explore ${ecom.name}`, ecom.ctaLabel, `/solutions/${ecom.slug}`, "black"),
                ],
              },
              {
                id: uid("crd"),
                type: "card",
                name: biz.name,
                content: {
                  equalHeight: true,
                  cardVariant: "elevated",
                  badge: biz.badge,
                },
                styles: { paddingTop: 28, paddingRight: 28, paddingBottom: 28, paddingLeft: 28 },
                children: [
                  heading(biz.name, biz.name, { tag: "h3" }),
                  text(`${biz.name} Intro`, biz.shortDescription),
                  button(`Explore ${biz.name}`, biz.ctaLabel, `/solutions/${biz.slug}`, "lime"),
                ],
              },
            ],
          },
        ]),

        section("03 · Problems We Solve", "white", [
          heading("Challenges Title", "Why ambitious digital teams get stuck.", {
            eyebrow: "CLIENT CHALLENGES",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Client Challenges Grid",
            content: {
              columns: 3,
              cards: [
                {
                  badge: "01",
                  title: "Websites that look good but fail to generate enquiries",
                  description:
                    "Clear positioning, proof, and structured enquiry workflows replace generic brochure copy.",
                },
                {
                  badge: "02",
                  title: "Online stores struggling to convert mobile traffic",
                  description:
                    "Faster Shopify product storytelling, intuitive filtering, and mobile slide-cart checkout paths.",
                },
                {
                  badge: "03",
                  title: "Disconnected marketing channels",
                  description:
                    "Unify website experience, Klaviyo retention flows, technical SEO, and paid media targeting.",
                },
                {
                  badge: "04",
                  title: "Poor customer retention & unrecovered carts",
                  description:
                    "Behaviour-triggered flows convert first-time buyers into loyal repeat customers.",
                },
                {
                  badge: "05",
                  title: "Unclear digital positioning",
                  description:
                    "Communicate who you serve and why your solution matters within seconds above the fold.",
                },
                {
                  badge: "06",
                  title: "Websites that are hard to manage or scale",
                  description:
                    "Modular sections and structured CMS controls keep updates fast without engineering delays.",
                },
              ],
            },
            styles: {},
            children: [],
          },
        ]),

        section("04 · Agency Services & Capabilities", "black", [
          heading("Services Title", "Four integrated agency disciplines.", {
            eyebrow: "CORE CAPABILITIES",
          }),
          {
            id: uid("svg"),
            type: "services-grid",
            name: "Home Services Grid",
            content: {
              limit: 6,
              columns: 3,
              ctaLabel: "Explore Service",
              showBadge: true,
              buttonStyle: "solid",
              buttonBgColor: "#D5F36A",
              buttonTextColor: "#000000",
            },
            styles: {},
            children: [],
          },
          button("View All 12 Services", "View All Services", "/services", "outline-light"),
        ]),

        section("05 · Flagship Growth Solutions", "white", [
          heading("Solutions Heading", "Configurable Growth Pathways & Packages", {
            eyebrow: "SOLUTIONS ARCHITECTURE",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Solution Packages Overview",
            content: {
              columns: 2,
              buttonStyle: "pill",
              cards: [
                ...ecom.packages.slice(0, 2).map((p) => ({
                  badge: ecom.name,
                  title: p.name,
                  description: `${p.summary} Includes: ${p.components.slice(0, 3).join(", ")}.`,
                  buttonLabel: "Explore E-commerce Growth",
                  buttonHref: `/solutions/${ecom.slug}`,
                })),
                ...biz.packages.slice(0, 2).map((p) => ({
                  badge: biz.name,
                  title: p.name,
                  description: `${p.summary} Includes: ${p.components.slice(0, 3).join(", ")}.`,
                  buttonLabel: "Explore Business Growth",
                  buttonHref: `/solutions/${biz.slug}`,
                })),
              ],
            },
            styles: {},
            children: [],
          },
        ]),

        section("06 · Featured Work Showcase", "ivory", [
          heading("Featured Work Heading", "Architectural concepts & digital builds.", {
            eyebrow: "FEATURED WORK",
          }),
          {
            id: uid("prg"),
            type: "projects-grid",
            name: "Home Featured Projects",
            content: {
              limit: 3,
              columns: 3,
              showImage: true,
              showBadge: true,
              ctaLabel: "View Case Study",
            },
            styles: {},
            children: [],
          },
        ]),

        section(
          "07 · Success Metrics Ticker Carousel",
          "black",
          [
            heading(
              "Metrics Heading",
              "Benchmark targets built into every Nexora storefront and funnel.",
              { eyebrow: "TARGET BENCHMARKS" }
            ),
            text(
              "Metrics Disclaimer",
              "Interactive scrolling metrics carousel — click any metric card or configure Ticker speed & direction in Advanced -> Container Effects."
            ),
            {
              id: uid("con"),
              type: "container",
              name: "Metrics Scrolling Ticker Track",
              content: {},
              styles: { marginTop: 12 },
              advanced: {
                containerEffect: "ticker",
                effectDirection: "left",
                effectSpeedSeconds: 26,
                effectPauseOnHover: true,
                effectGapPx: 20,
              },
              children: HOME_BENCHMARK_METRICS.map((m) => ({
                id: uid("crd"),
                type: "card",
                name: m.label,
                content: {
                  equalHeight: true,
                  cardVariant: "dark",
                  contentAlign: "left",
                  badge: "BENCHMARK",
                },
                styles: {
                  paddingTop: 22,
                  paddingRight: 22,
                  paddingBottom: 22,
                  paddingLeft: 22,
                  minWidth: "260px",
                },
                children: [
                  heading(`${m.value} Stat`, m.value, {
                    tag: "h3",
                    styles: { textColor: "#D5F36A", fontSize: "3xl" },
                  }),
                  heading(m.label, m.label, { tag: "h4" }),
                  text(`${m.label} Detail`, m.detail, { fontSize: "xs" }),
                ],
              })),
            },
          ],
          { cssId: "success-metrics" }
        ),

        section("08 · Why Work With Nexora", "white", [
          heading("Why Nexora Heading", "Principles behind durable digital growth.", {
            eyebrow: "WHY WORK WITH US",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Agency Principles Grid",
            content: {
              columns: 3,
              cards: [
                {
                  badge: "01",
                  title: "Strategy before execution",
                  description:
                    "Every build starts with customer clarity, positioning, and measurable conversion goals.",
                },
                {
                  badge: "02",
                  title: "Design connected to business goals",
                  description:
                    "Visual storytelling serves comprehension, product confidence, and enquiry volume.",
                },
                {
                  badge: "03",
                  title: "Integrated capabilities",
                  description:
                    "Storefronts, Klaviyo lifecycle automation, SEO, and paid media built as one system.",
                },
                {
                  badge: "04",
                  title: "Conversion-aware development",
                  description:
                    "Fast mobile usability, accessibility, and clean editing controls built from day one.",
                },
                {
                  badge: "05",
                  title: "Transparent collaboration",
                  description:
                    "Honest roadmaps and real verified reporting with zero invented vanity numbers.",
                },
                {
                  badge: "06",
                  title: "Continuous improvement",
                  description:
                    "Ongoing measurement and CRO iteration turn initial launches into compounding growth.",
                },
              ],
            },
            styles: {},
            children: [],
          },
        ]),

        section("09 · Four-Stage Delivery Process", "ivory", [
          heading("Process Heading", "Discover. Strategise. Create & Execute. Optimise & Grow.", {
            eyebrow: "OUR APPROACH",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Four-Stage Process Cards",
            content: {
              columns: 4,
              cards: FOUR_STAGE_PROCESS,
            },
            styles: {},
            children: [],
          },
        ]),

        section("10 · Verified Client Reviews", "white", [
          heading("Testimonials Title", "Verified client feedback & attribution standards.", {
            eyebrow: "CLIENT TRUST",
          }),
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Verified Testimonials Grid",
            content: {
              contentType: "testimonials",
              layout: "grid",
              columnsDesktop: 2,
              columnsTablet: 2,
              columnsMobile: 1,
              limit: 4,
              showImage: false,
              showBadge: true,
              showExcerpt: true,
              ctaText: "View Trust Standards",
            },
            styles: {},
            children: [],
          },
        ]),

        section("11 · Free Growth Resources", "ivory", [
          heading("Resources Heading", "Free Audits, Checklists & Retention Blueprints", {
            eyebrow: "ACTIONABLE RESOURCES",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Lead Magnet Resources Grid",
            content: {
              columns: 3,
              buttonStyle: "solid",
              cards: DEFAULT_LEAD_MAGNETS.map((lm) => ({
                badge: lm.resourceFormat,
                title: lm.title,
                description: lm.shortDescription,
                buttonLabel: "Open Free Resource",
                buttonHref: "/insights#resources",
              })),
            },
            styles: {},
            children: [],
          },
        ]),

        section("12 · Latest Insights", "white", [
          heading("Insights Heading", "Practical strategy frameworks from our studio.", {
            eyebrow: "INSIGHTS & GUIDES",
          }),
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Insights Articles Grid",
            content: {
              contentType: "articles",
              layout: "grid",
              columnsDesktop: 3,
              columnsTablet: 2,
              columnsMobile: 1,
              limit: 3,
              showImage: true,
              showBadge: true,
              showExcerpt: true,
              ctaText: "Read Article",
            },
            styles: {},
            children: [],
          },
        ]),

        section("13 · Frequently Asked Questions", "ivory", [
          heading("FAQ Heading", "Frequently asked questions.", {
            eyebrow: "CLARITY BEFORE STARTING",
          }),
          {
            id: uid("faq"),
            type: "faq-list",
            name: "Home FAQ Accordion",
            content: {
              items: DEFAULT_FAQS.filter((f) => f.placements.includes("home")).map((f) => ({
                question: f.question,
                answer: f.answer,
              })),
            },
            styles: {},
            children: [],
          },
        ]),

        section("14 · Start Your Project Assessment", "white", [
          heading("Assessment Heading", "Start your project brief.", {
            eyebrow: "GUIDED ENQUIRY",
          }),
          {
            id: uid("enq"),
            type: "enquiry-form",
            name: "Interactive Project Wizard",
            content: {},
            styles: {},
            children: [],
          },
        ]),

        section(
          "15 · Final Call To Action",
          "black",
          [
            {
              id: uid("cta"),
              type: "cta-banner",
              name: "Home Closing CTA",
              content: {
                eyebrow: "LET'S BUILD TOGETHER",
                heading: "Ready to build a more effective digital growth system?",
                description:
                  "Share your goals across Shopify, WordPress, Klaviyo email automation, SEO, or paid acquisition.",
                buttonLabel: "Start a Project",
                buttonHref: "/start-a-project",
                buttonBgColor: "#D5F36A",
                buttonTextColor: "#000000",
              },
              styles: { paddingTop: 40, paddingRight: 40, paddingBottom: 40, paddingLeft: 40 },
              children: [],
            },
          ],
          { borderBottom: false }
        ),
      ],
    };
  }

  if (slug === "services") {
    const deptKeys = Object.keys(SERVICE_DEPARTMENTS) as ServiceDepartmentKey[];
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Services Hero",
          "black",
          [
            heading(
              "Services Headline",
              "Four connected disciplines engineered to grow your business.",
              { tag: "h1", eyebrow: "AGENCY CAPABILITIES" }
            ),
            text(
              "Services Subheadline",
              "We don't treat websites, email retention, search visibility, and paid media as disconnected projects. Each department works in harmony around measurable business objectives.",
              { fontSize: "lg" }
            ),
            button("Services CTA", "Start a Project", "/start-a-project", "lime"),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Department Overview", "white", [
          heading("Departments Heading", "Focused departments, unified delivery.", {
            eyebrow: "HOW WE ORGANISE CAPABILITY",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Four Service Departments",
            content: {
              columns: 2,
              cards: deptKeys.map((k) => {
                const d = SERVICE_DEPARTMENTS[k];
                return {
                  badge: `DEPARTMENT ${d.number}`,
                  title: d.name,
                  description: `${d.purpose} Key outcomes: ${d.businessValue.join(", ")}.`,
                };
              }),
            },
            styles: {},
            children: [],
          },
        ]),
        section("03 · All Agency Services Grid", "ivory", [
          heading("Catalog Heading", "Explore individual services.", {
            eyebrow: "12 SPECIALIST SERVICES",
          }),
          {
            id: uid("svg"),
            type: "services-grid",
            name: "Complete Services Catalog",
            content: {
              limit: 12,
              columns: 3,
              ctaLabel: "Explore Service",
              showBadge: true,
              buttonStyle: "solid",
            },
            styles: {},
            children: [],
          },
        ]),
        section("04 · Connected Growth Architecture", "black", [
          heading("Compounding Architecture", "How our services compound together.", {
            eyebrow: "CONNECTED ARCHITECTURE",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Compounding Loop",
            content: {
              columns: 4,
              cardVariant: "dark",
              cards: [
                {
                  badge: "01",
                  title: "Attract",
                  description: "Meta Ads, Google Ads, Social & SEO bring qualified demand.",
                },
                {
                  badge: "02",
                  title: "Convert",
                  description: "Shopify, WordPress & Landing Pages turn visits into orders or leads.",
                },
                {
                  badge: "03",
                  title: "Retain",
                  description: "Klaviyo flows & lifecycle email deepen repeat customer relationships.",
                },
                {
                  badge: "04",
                  title: "Optimise",
                  description: "CRO & analytics diagnostics compound returns across every channel.",
                },
              ],
            },
            styles: {},
            children: [],
          },
        ]),
        section("05 · Four-Stage Process & FAQs", "ivory", [
          heading("Process Heading", "A clear, collaborative four-stage workflow.", {
            eyebrow: "HOW WE DELIVER",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Process Steps",
            content: { columns: 4, cards: FOUR_STAGE_PROCESS },
            styles: {},
            children: [],
          },
          {
            id: uid("faq"),
            type: "faq-list",
            name: "Service FAQs",
            content: {
              items: DEFAULT_FAQS.filter((f) => f.placements.includes("services")).map((f) => ({
                question: f.question,
                answer: f.answer,
              })),
            },
            styles: { marginTop: 24 },
            children: [],
          },
        ]),
        section(
          "06 · Services Final CTA",
          "black",
          [
            {
              id: uid("cta"),
              type: "cta-banner",
              name: "Services CTA Banner",
              content: {
                eyebrow: "BESPOKE SCOPE",
                heading: "Not sure which combination of services fits your business?",
                description:
                  "Tell us your current challenge and goals — we'll recommend a practical, tailored scope.",
                buttonLabel: "Start a Project",
                buttonHref: "/start-a-project",
              },
              styles: {},
              children: [],
            },
          ],
          { borderBottom: false }
        ),
      ],
    };
  }

  if (slug === "solutions") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Solutions Hero",
          "black",
          [
            heading(
              "Solutions Headline",
              "Connected systems built around how your customers buy.",
              { tag: "h1", eyebrow: "FLAGSHIP GROWTH SOLUTIONS" }
            ),
            text(
              "Solutions Subtitle",
              "Select your audience pathway to explore configurable solution blueprints, included capabilities, and relevant case studies.",
              { fontSize: "lg" }
            ),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Flagship Growth Pathways", "ivory", [
          heading("Pathways Heading", "Two Equal Customer Pathways", {
            eyebrow: "SOLUTIONS DIRECTORY",
          }),
          {
            id: uid("grd"),
            type: "grid",
            name: "Flagship Solution Cards",
            content: { columns: 2, preset: "2-col" },
            styles: { display: "grid", gridColumns: 2, gap: 28 },
            children: DEFAULT_SOLUTIONS.map((sol) => ({
              id: uid("crd"),
              type: "card",
              name: sol.name,
              content: {
                equalHeight: true,
                cardVariant: "elevated",
                badge: sol.badge,
              },
              styles: { paddingTop: 32, paddingRight: 32, paddingBottom: 32, paddingLeft: 32 },
              children: [
                heading(sol.name, sol.name, { tag: "h3" }),
                text(`${sol.name} Description`, sol.shortDescription),
                text(
                  `${sol.name} Packages`,
                  sol.packages.map((p) => `• ${p.name}`).join("\n"),
                  { fontSize: "sm" }
                ),
                button(`Open ${sol.name}`, `Explore ${sol.name}`, `/solutions/${sol.slug}`, "black"),
              ],
            })),
          },
        ]),
        section(
          "03 · Solutions CTA",
          "black",
          [
            {
              id: uid("cta"),
              type: "cta-banner",
              name: "Solutions Callout",
              content: {
                eyebrow: "TAILORED ROADMAP",
                heading: "Ready to scope your digital growth roadmap?",
                description:
                  "Complete a brief project assessment and receive a practical recommendation built around your priorities.",
                buttonLabel: "Start a Project",
                buttonHref: "/start-a-project",
              },
              styles: {},
              children: [],
            },
          ],
          { borderBottom: false }
        ),
      ],
    };
  }

  if (slug === "about") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · About Hero",
          "black",
          [
            heading(
              "About Headline",
              "Good businesses deserve better digital experiences.",
              { tag: "h1", eyebrow: "ABOUT NEXORA" }
            ),
            text(
              "About Summary",
              "We help e-commerce brands and ambitious businesses build stronger digital experiences, attract customers, and create sustainable growth through thoughtful strategy, effective design, reliable technology, and purposeful marketing.",
              { fontSize: "lg" }
            ),
            button("Start Project CTA", "Start a Project", "/start-a-project", "lime"),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Our Story & Purpose", "white", [
          heading(
            "Story Heading",
            "Built around a simple belief: digital should move businesses forward.",
            { eyebrow: "OUR STORY & PURPOSE" }
          ),
          text("Story Narrative", DEFAULT_SITE_SETTINGS.aboutStoryContent),
        ]),
        section("03 · Mission & Vision", "ivory", [
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Mission and Vision",
            content: {
              columns: 2,
              cards: [
                {
                  badge: "OUR MISSION",
                  title: "Purposeful Digital Growth Systems",
                  description:
                    "To help businesses build stronger digital experiences and growth systems through thoughtful strategy, effective design, reliable technology, and purposeful marketing.",
                },
                {
                  badge: "OUR VISION",
                  title: "A Trusted Long-Term Partner",
                  description:
                    "To become a trusted digital growth partner for ambitious businesses.",
                },
              ],
            },
            styles: {},
            children: [],
          },
        ]),
        section("04 · Core Values & Departments", "black", [
          heading("Departments Heading", "Four integrated agency departments.", {
            eyebrow: "WHAT WE DO",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Department Cards",
            content: {
              columns: 4,
              cardVariant: "dark",
              cards: (Object.keys(SERVICE_DEPARTMENTS) as ServiceDepartmentKey[]).map((k) => {
                const d = SERVICE_DEPARTMENTS[k];
                return {
                  badge: `DEPT ${d.number}`,
                  title: d.name,
                  description: d.purpose,
                };
              }),
            },
            styles: {},
            children: [],
          },
        ]),
        section("05 · Team & Multidisciplinary Studio", "white", [
          heading("Team Heading", "Multidisciplinary capabilities, transparently represented.", {
            eyebrow: "OUR STUDIO TEAM",
          }),
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Verified Team Collection",
            content: {
              contentType: "team",
              layout: "grid",
              columnsDesktop: 3,
              limit: 6,
              showImage: true,
              showBadge: true,
              showExcerpt: true,
            },
            styles: {},
            children: [],
          },
        ]),
        section(
          "06 · About Closing CTA",
          "black",
          [
            {
              id: uid("cta"),
              type: "cta-banner",
              name: "About CTA Banner",
              content: {
                eyebrow: "PARTNER WITH US",
                heading: "Let's build something that moves your business forward.",
                description:
                  "Tell us about your project scope, challenges, and objectives.",
                buttonLabel: "Start a Project",
                buttonHref: "/start-a-project",
              },
              styles: {},
              children: [],
            },
          ],
          { borderBottom: false }
        ),
      ],
    };
  }

  if (slug === "work") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Work Hero",
          "black",
          [
            heading("Work Headline", "Digital systems designed around clarity and conversion.", {
              tag: "h1",
              eyebrow: "PORTFOLIO & CASE STUDIES",
            }),
            text(
              "Work Description",
              "Every project is transparently classified as a Client Project, Internal Agency Project, or Concept Project. Concept projects demonstrate Nexora's architecture without claiming real client revenue.",
              { fontSize: "lg" }
            ),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Filterable Portfolio Showcase", "ivory", [
          heading("Portfolio Catalog Title", "Explore Our Case Studies & Concept Builds", {
            eyebrow: "CASE ARCHIVE",
          }),
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Work Portfolio Dynamic Collection",
            content: {
              contentType: "projects",
              layout: "grid",
              columnsDesktop: 3,
              limit: 12,
              showSearch: true,
              showFilters: true,
              showImage: true,
              showBadge: true,
              showExcerpt: true,
              ctaText: "View Case Study",
            },
            styles: {},
            children: [],
          },
        ]),
        section(
          "03 · Work Final CTA",
          "black",
          [
            {
              id: uid("cta"),
              type: "cta-banner",
              name: "Work Closing CTA",
              content: {
                eyebrow: "YOUR PROJECT",
                heading: "Want to build the next growth system together?",
                description:
                  "Explore Shopify development, WordPress builds, or lifecycle retention systems tailored to your brand.",
                buttonLabel: "Start a Project",
                buttonHref: "/start-a-project",
              },
              styles: {},
              children: [],
            },
          ],
          { borderBottom: false }
        ),
      ],
    };
  }

  if (slug === "testimonials") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Testimonials Hero",
          "black",
          [
            heading("Testimonials Headline", "Real experiences. Meaningful partnerships.", {
              tag: "h1",
              eyebrow: "CLIENT EXPERIENCES",
            }),
            text(
              "Testimonials Intro",
              "Trust is earned through transparent collaboration and honest work. Every review displayed on this page must come from a real client with confirmed attribution and publication permission.",
              { fontSize: "lg" }
            ),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Verified Client Testimonials", "ivory", [
          heading("Reviews Title", "Published Client Testimonials", {
            eyebrow: "VERIFIED REVIEWS",
          }),
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Testimonials Collection",
            content: {
              contentType: "testimonials",
              layout: "grid",
              columnsDesktop: 2,
              limit: 12,
              showFilters: true,
              showImage: true,
              showBadge: true,
              showExcerpt: true,
            },
            styles: {},
            children: [],
          },
        ]),
        section("03 · Verified Review Categories", "white", [
          heading("Categories Title", "Core Service Verification Domains", {
            eyebrow: "TRUST STANDARDS",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Review Categories",
            content: {
              columns: 4,
              cards: [
                {
                  badge: "WEB",
                  title: "Website Development",
                  description:
                    "Clarity, usability, platform maintainability, and lead capture quality.",
                },
                {
                  badge: "SHOPIFY",
                  title: "Shopify Development",
                  description:
                    "Storefront structure, mobile buying UX, and merchandising speed.",
                },
                {
                  badge: "EMAIL",
                  title: "Email Marketing",
                  description:
                    "Klaviyo lifecycle setup, segmentation hygiene, and customer retention.",
                },
                {
                  badge: "GROWTH",
                  title: "Digital Marketing",
                  description:
                    "Coordinated paid acquisition, search visibility, and landing page conversion.",
                },
              ],
            },
            styles: {},
            children: [],
          },
        ]),
        section(
          "04 · Testimonials Final CTA",
          "black",
          [
            {
              id: uid("cta"),
              type: "cta-banner",
              name: "Testimonials CTA",
              content: {
                eyebrow: "TRANSPARENT PARTNERSHIPS",
                heading: "Ready to collaborate with Nexora?",
                description:
                  "Explore our concept architecture or begin a tailored project brief.",
                buttonLabel: "Start a Project",
                buttonHref: "/start-a-project",
              },
              styles: {},
              children: [],
            },
          ],
          { borderBottom: false }
        ),
      ],
    };
  }

  if (slug === "insights") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Insights Hero",
          "black",
          [
            heading(
              "Insights Headline",
              "Practical frameworks for e-commerce and business growth.",
              { tag: "h1", eyebrow: "INSIGHTS & RESOURCES" }
            ),
            text(
              "Insights Subtitle",
              "Actionable articles, audits, and conversion blueprints built to help teams make better decisions across storefronts, email retention, and acquisition.",
              { fontSize: "lg" }
            ),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Editorial Articles Catalog", "ivory", [
          heading("Articles Heading", "All Published Guides & Frameworks", {
            eyebrow: "ARTICLE ARCHIVE",
          }),
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Insights Dynamic Feed",
            content: {
              contentType: "articles",
              layout: "grid",
              columnsDesktop: 3,
              limit: 12,
              showSearch: true,
              showFilters: true,
              showImage: true,
              showBadge: true,
              showExcerpt: true,
              ctaText: "Read Article",
            },
            styles: {},
            children: [],
          },
        ]),
        section("03 · Downloadable Audits & Blueprints", "white", [
          heading("Resources Heading", "Free Audits, Checklists & Blueprints", {
            eyebrow: "GROWTH RESOURCES",
          }),
          {
            id: uid("cg"),
            type: "card-grid",
            name: "Resources Cards",
            content: {
              columns: 3,
              cards: DEFAULT_LEAD_MAGNETS.map((m) => ({
                badge: m.resourceFormat,
                title: m.title,
                description: m.shortDescription,
                buttonLabel: "Access Guide",
                buttonHref: "/insights",
              })),
            },
            styles: {},
            children: [],
          },
        ]),
      ],
    };
  }

  if (slug === "contact" || slug === "start-a-project") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Contact & Enquiry Hero",
          "black",
          [
            heading(
              "Contact Headline",
              "Tell us what you are building — and where growth feels stuck.",
              { tag: "h1", eyebrow: "START A PROJECT" }
            ),
            text(
              "Contact Intro",
              `Our guided 6-step brief takes around two minutes and routes directly to our studio team at ${DEFAULT_SITE_SETTINGS.contactEmail}.`,
              { fontSize: "lg" }
            ),
          ],
          { paddingY: "hero" }
        ),
        section("02 · Guided Enquiry & Studio Details", "ivory", [
          {
            id: uid("grd"),
            type: "grid",
            name: "Enquiry Split Grid",
            content: { columns: 2, preset: "2-1-col" },
            styles: { display: "grid", gridColumns: 2, gap: 28 },
            children: [
              {
                id: uid("col"),
                type: "column",
                name: "Project Wizard Column",
                content: {},
                styles: {},
                children: [
                  {
                    id: uid("enq"),
                    type: "enquiry-form",
                    name: "Guided Enquiry Form",
                    content: {},
                    styles: {},
                    children: [],
                  },
                ],
              },
              {
                id: uid("col"),
                type: "column",
                name: "Direct Studio Info Column",
                content: {},
                styles: { display: "flex", flexDirection: "column", gap: 16 },
                children: [
                  {
                    id: uid("crd"),
                    type: "card",
                    name: "Direct Email & Contact",
                    content: { badge: "DIRECT STUDIO DESK" },
                    styles: { paddingTop: 24, paddingRight: 24, paddingBottom: 24, paddingLeft: 24 },
                    children: [
                      heading("Direct Email", "Direct Email", { tag: "h3" }),
                      text(
                        "Contact Details",
                        `Email: ${DEFAULT_SITE_SETTINGS.contactEmail}\nPhone: ${DEFAULT_SITE_SETTINGS.contactPhone || "Remote Studio"}`
                      ),
                    ],
                  },
                  {
                    id: uid("crd"),
                    type: "card",
                    name: "Response Expectation",
                    content: { badge: "1 BUSINESS DAY SLA" },
                    styles: { paddingTop: 24, paddingRight: 24, paddingBottom: 24, paddingLeft: 24 },
                    children: [
                      heading("Response Window", "Response Window", { tag: "h3" }),
                      text(
                        "Response Summary",
                        "Every submitted project brief is reviewed by our studio leads within one business day with tailored scope questions."
                      ),
                    ],
                  },
                ],
              },
            ],
          },
        ]),
      ],
    };
  }

  if (slug === "search") {
    return {
      version: 2,
      pageSettings: {},
      root: [
        section(
          "01 · Search Hero",
          "black",
          [
            heading("Search Headline", "Explore Services, Case Studies & Insights", {
              tag: "h1",
              eyebrow: "SITE ARCHIVE & SEARCH",
            }),
            {
              id: uid("srch"),
              type: "search-bar",
              name: "Global Search Input",
              content: {
                placeholder: "Search Shopify, Klaviyo, SEO, case studies...",
                buttonLabel: "Search",
              },
              styles: {},
              children: [],
            },
          ],
          { paddingY: "hero" }
        ),
        section("02 · Browsable Archive", "ivory", [
          {
            id: uid("dyn"),
            type: "dynamic-collection",
            name: "Searchable Projects & Services",
            content: {
              contentType: "services",
              layout: "grid",
              columnsDesktop: 3,
              limit: 12,
              showSearch: true,
              showFilters: true,
              showImage: false,
              showBadge: true,
              showExcerpt: true,
            },
            styles: {},
            children: [],
          },
        ]),
      ],
    };
  }

  // Legal system pages: privacy-policy, terms-and-conditions, cookie-policy
  const legalMap: Record<
    string,
    { eyebrow: string; title: string; body: string; ctaLabel: string; ctaHref: string }
  > = {
    "privacy-policy": {
      eyebrow: "LEGAL & DATA PROTECTION",
      title: "Privacy Policy",
      body: DEFAULT_SITE_SETTINGS.privacyPolicyContent,
      ctaLabel: "Contact Privacy Team",
      ctaHref: "/contact",
    },
    "terms-and-conditions": {
      eyebrow: "LEGAL INFORMATION",
      title: "Terms & Conditions",
      body: DEFAULT_SITE_SETTINGS.termsContent,
      ctaLabel: "Start a Project",
      ctaHref: "/start-a-project",
    },
    "cookie-policy": {
      eyebrow: "COOKIES & CONSENT",
      title: "Cookie Policy",
      body: DEFAULT_SITE_SETTINGS.cookiePolicyContent,
      ctaLabel: "Contact Us",
      ctaHref: "/contact",
    },
  };

  const legal = legalMap[slug] || legalMap["privacy-policy"];

  return {
    version: 2,
    pageSettings: {},
    root: [
      section(
        "01 · Policy Hero",
        "black",
        [
          heading(legal.title, legal.title, {
            tag: "h1",
            eyebrow: legal.eyebrow,
          }),
          text("Policy Contact", `Questions? Reach us at ${DEFAULT_SITE_SETTINGS.contactEmail}`),
        ],
        { maxWidth: "narrow", paddingY: "compact" }
      ),
      section(
        "02 · Policy Clauses",
        "white",
        [
          text("Policy Body Content", legal.body, { fontSize: "base" }),
          button("Policy CTA", legal.ctaLabel, legal.ctaHref, "black"),
        ],
        { maxWidth: "narrow", borderBottom: false }
      ),
    ],
  };
}
