export type BuilderWidgetType =
  | "heading"
  | "text"
  | "button"
  | "image"
  | "video"
  | "icon-box"
  | "spacer"
  | "divider"
  | "cta-banner"
  | "card-grid"
  | "metric-row"
  | "testimonial"
  | "faq-list"
  | "enquiry-form"
  | "services-grid"
  | "projects-grid"
  | "html";

export type BuilderSectionLayout =
  | "1-col"
  | "2-col"
  | "3-col"
  | "1-2-col"
  | "2-1-col";

export interface BuilderWidgetStyle {
  textAlign?: "left" | "center" | "right";
  textColor?: string;
  backgroundColor?: string;
  fontFamily?: "display" | "sans" | "accent";
  fontSize?: "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  padding?: "none" | "sm" | "md" | "lg";
  borderRadius?: "none" | "md" | "xl" | "2xl" | "full";
  borderColor?: string;
  marginTop?: number;
  marginBottom?: number;
}

export interface BuilderWidget {
  id: string;
  type: BuilderWidgetType;
  content: Record<string, unknown>;
  style: BuilderWidgetStyle;
}

export interface BuilderColumn {
  id: string;
  widgets: BuilderWidget[];
}

export interface BuilderSectionSettings {
  background: "black" | "ivory" | "white" | "lime" | "custom";
  customBgColor?: string;
  customTextColor?: string;
  paddingY: "compact" | "normal" | "spacious";
  maxWidth: "boxed" | "narrow" | "full";
  textAlign?: "left" | "center" | "right";
  borderBottom?: boolean;
  cssId?: string;
}

export interface BuilderSection {
  id: string;
  label: string;
  layout: BuilderSectionLayout;
  settings: BuilderSectionSettings;
  columns: BuilderColumn[];
}

import type { StudioDocument } from "@/lib/studio/types";

export interface ParsedCmsPage {
  id: string;
  title: string;
  slug: string;
  routePath: string;
  pageType: "SYSTEM" | "CUSTOM";
  renderMode: "DEFAULT" | "BUILDER_APPEND" | "BUILDER_FULL";
  schemaVersion?: number;
  sections: BuilderSection[];
  document?: StudioDocument;
  pageCss?: string;
  headerTemplateId?: string;
  footerTemplateId?: string;
  pageRole?: string;
  contentTypeKey?: string;
  showInNav: boolean;
  status: "DRAFT" | "PUBLISHED";
  seoTitle: string;
  seoDescription: string;
  createdAt?: string;
  updatedAt?: string;
}

export const SYSTEM_PAGE_DEFINITIONS: Array<{
  title: string;
  slug: string;
  routePath: string;
  seoDescription: string;
}> = [
  {
    title: "Home",
    slug: "home",
    routePath: "/",
    seoDescription: "Nexora main agency homepage.",
  },
  {
    title: "Services",
    slug: "services",
    routePath: "/services",
    seoDescription: "Agency capabilities across storefronts, retention, SEO, and paid demand.",
  },
  {
    title: "Solutions",
    slug: "solutions",
    routePath: "/solutions",
    seoDescription: "Growth solutions for E-commerce Brands and B2B organisations.",
  },
  {
    title: "E-commerce Growth Solution",
    slug: "solutions-ecommerce-growth",
    routePath: "/solutions/ecommerce-growth",
    seoDescription: "Shopify storefronts, CRO, Klaviyo retention & paid scaling.",
  },
  {
    title: "Business Growth Solution",
    slug: "solutions-business-growth",
    routePath: "/solutions/business-growth",
    seoDescription: "High-converting B2B websites, authority positioning & lead generation.",
  },
  {
    title: "Search & Archive",
    slug: "search",
    routePath: "/search",
    seoDescription: "Search Nexora services, case studies, insights, and resources.",
  },
  {
    title: "Our Work",
    slug: "work",
    routePath: "/work",
    seoDescription: "Concept architecture and verified studio portfolio showcase.",
  },
  {
    title: "About",
    slug: "about",
    routePath: "/about",
    seoDescription: "Studio philosophy, methodology, and engineering standards.",
  },
  {
    title: "Testimonials",
    slug: "testimonials",
    routePath: "/testimonials",
    seoDescription: "Verified client feedback and partnership outcomes.",
  },
  {
    title: "Insights",
    slug: "insights",
    routePath: "/insights",
    seoDescription: "Editorial guides on Shopify, Klaviyo, CRO, and growth systems.",
  },
  {
    title: "Contact",
    slug: "contact",
    routePath: "/contact",
    seoDescription: "Direct studio contact details and project enquiry links.",
  },
  {
    title: "Start a Project",
    slug: "start-a-project",
    routePath: "/start-a-project",
    seoDescription: "Guided 6-step project discovery brief.",
  },
  {
    title: "Privacy Policy",
    slug: "privacy-policy",
    routePath: "/privacy-policy",
    seoDescription: "How Nexora collects and handles information.",
  },
  {
    title: "Terms & Conditions",
    slug: "terms-and-conditions",
    routePath: "/terms-and-conditions",
    seoDescription: "Terms governing use of the Nexora site and materials.",
  },
  {
    title: "Cookie Policy",
    slug: "cookie-policy",
    routePath: "/cookie-policy",
    seoDescription: "Cookie and privacy preferences documentation.",
  },
];

export const RESERVED_PAGE_SLUGS = new Set([
  "admin",
  "api",
  "preview",
  "collections",
  "search",
  "_next",
  "sitemap.xml",
  "robots.txt",
  ...SYSTEM_PAGE_DEFINITIONS.map((p) => p.slug),
]);

export function makeId(prefix = "el"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export const WIDGET_CATALOG: Array<{
  type: BuilderWidgetType;
  label: string;
  category: "Basic" | "Pro Blocks" | "Media";
  description: string;
}> = [
  { type: "heading", label: "Heading", category: "Basic", description: "Display title (H1-H4)" },
  { type: "text", label: "Text Editor", category: "Basic", description: "Rich paragraph copy" },
  { type: "button", label: "Button", category: "Basic", description: "Action link with variant" },
  { type: "icon-box", label: "Icon Box", category: "Basic", description: "Feature card with icon" },
  { type: "spacer", label: "Spacer", category: "Basic", description: "Vertical breathing room" },
  { type: "divider", label: "Divider", category: "Basic", description: "Crisp horizontal rule" },
  { type: "image", label: "Image", category: "Media", description: "Upload or URL graphic" },
  { type: "video", label: "Video Embed", category: "Media", description: "YouTube/Vimeo/MP4 embed" },
  { type: "cta-banner", label: "CTA Banner", category: "Pro Blocks", description: "High-contrast callout box" },
  { type: "card-grid", label: "Cards Grid", category: "Pro Blocks", description: "Multi-card showcase" },
  { type: "metric-row", label: "Stats Counter", category: "Pro Blocks", description: "Bold KPI numbers row" },
  { type: "testimonial", label: "Testimonial", category: "Pro Blocks", description: "Quote block with attribution" },
  { type: "faq-list", label: "FAQ Accordion", category: "Pro Blocks", description: "Expandable Q&A items" },
  { type: "enquiry-form", label: "Enquiry Wizard", category: "Pro Blocks", description: "Live 6-step project form" },
  { type: "services-grid", label: "Services Grid", category: "Pro Blocks", description: "Live CMS services catalog" },
  { type: "projects-grid", label: "Portfolio Grid", category: "Pro Blocks", description: "Live CMS work showcases" },
  { type: "html", label: "HTML / Embed", category: "Pro Blocks", description: "Custom HTML snippet" },
];

export function createDefaultWidget(type: BuilderWidgetType): BuilderWidget {
  const id = makeId("w");
  switch (type) {
    case "heading":
      return {
        id,
        type,
        content: {
          tag: "h2",
          eyebrow: "",
          text: "Build clear digital growth systems.",
        },
        style: {
          fontFamily: "display",
          fontSize: "3xl",
          fontWeight: "bold",
          textAlign: "left",
        },
      };
    case "text":
      return {
        id,
        type,
        content: {
          text: "Write clear, compelling copy tailored to your visitors. Double-click or edit in the left Elementor inspector.",
        },
        style: {
          fontFamily: "sans",
          fontSize: "base",
          fontWeight: "normal",
          textAlign: "left",
        },
      };
    case "button":
      return {
        id,
        type,
        content: {
          label: "Start a Project",
          href: "/start-a-project",
          variant: "lime",
        },
        style: {
          textAlign: "left",
          marginTop: 8,
        },
      };
    case "image":
      return {
        id,
        type,
        content: {
          url: "/images/work/velora-beauty.svg",
          alt: "Showcase preview",
          caption: "",
          aspect: "16:9",
        },
        style: {
          borderRadius: "2xl",
        },
      };
    case "video":
      return {
        id,
        type,
        content: {
          url: "",
          title: "Video presentation",
        },
        style: {
          borderRadius: "2xl",
        },
      };
    case "icon-box":
      return {
        id,
        type,
        content: {
          icon: "sparkles",
          title: "Conversion-Focused Architecture",
          description: "Structured hierarchy built to turn visitor intent into qualified enquiries and sales.",
        },
        style: {
          padding: "md",
          borderRadius: "2xl",
        },
      };
    case "spacer":
      return {
        id,
        type,
        content: { height: 40 },
        style: {},
      };
    case "divider":
      return {
        id,
        type,
        content: { widthPercent: 100 },
        style: { marginTop: 12, marginBottom: 12 },
      };
    case "cta-banner":
      return {
        id,
        type,
        content: {
          eyebrow: "Ready to scale?",
          heading: "Turn traffic into a predictable pipeline.",
          description: "Combine strategy, storefront design, and retention into one cohesive system.",
          buttonLabel: "Book Discovery",
          buttonHref: "/start-a-project",
        },
        style: {
          borderRadius: "2xl",
          padding: "lg",
        },
      };
    case "card-grid":
      return {
        id,
        type,
        content: {
          columns: 3,
          cards: [
            { badge: "01", title: "Strategy", description: "Positioning, buyer clarity, and conversion audit." },
            { badge: "02", title: "Execution", description: "High-speed Shopify, WordPress, or Next.js build." },
            { badge: "03", title: "Scale", description: "Klaviyo flows, technical SEO, and paid demand." },
          ],
        },
        style: {},
      };
    case "metric-row":
      return {
        id,
        type,
        content: {
          items: [
            { value: "2–3×", label: "Conversion Readiness" },
            { value: "< 2.5s", label: "Mobile Load Target" },
            { value: "30%+", label: "Lifecycle Revenue Share" },
          ],
        },
        style: {},
      };
    case "testimonial":
      return {
        id,
        type,
        content: {
          quote: "Clear structure, rapid execution, and measurable improvement in lead quality from week one.",
          author: "Client Partner",
          role: "Founder",
        },
        style: {
          padding: "md",
          borderRadius: "2xl",
        },
      };
    case "faq-list":
      return {
        id,
        type,
        content: {
          items: [
            { question: "How long does a typical build take?", answer: "Most focused builds launch in 3 to 6 weeks depending on integrations and content readiness." },
            { question: "Can we edit pages after launch?", answer: "Yes — every section and widget remains editable inside the visual Page Builder." },
          ],
        },
        style: {},
      };
    case "enquiry-form":
      return {
        id,
        type,
        content: {
          heading: "Start a Project Brief",
          subheading: "Complete the 6-step discovery flow below.",
        },
        style: {},
      };
    case "services-grid":
      return {
        id,
        type,
        content: {
          limit: 6,
          ctaLabel: "Explore Service",
        },
        style: {},
      };
    case "projects-grid":
      return {
        id,
        type,
        content: {
          limit: 3,
        },
        style: {},
      };
    case "html":
      return {
        id,
        type,
        content: {
          html: "<div style=\"padding:16px;border-radius:12px;border:1px solid #e5e5e5;\">Custom HTML Block</div>",
        },
        style: {},
      };
  }
}

export function createSectionWithLayout(
  layout: BuilderSectionLayout = "1-col",
  label = "Section"
): BuilderSection {
  const colCount =
    layout === "3-col"
      ? 3
      : layout === "2-col" || layout === "1-2-col" || layout === "2-1-col"
      ? 2
      : 1;

  return {
    id: makeId("sec"),
    label,
    layout,
    settings: {
      background: "white",
      paddingY: "normal",
      maxWidth: "boxed",
      textAlign: "left",
      borderBottom: true,
    },
    columns: Array.from({ length: colCount }, () => ({
      id: makeId("col"),
      widgets: [],
    })),
  };
}

export function createStarterTemplateSection(
  preset: "hero" | "split-feature" | "three-cards" | "cta-band"
): BuilderSection {
  if (preset === "hero") {
    const heading = createDefaultWidget("heading");
    heading.content = {
      tag: "h1",
      eyebrow: "CUSTOM LANDING PAGE",
      text: "High-converting digital systems built for measurable growth.",
    };
    heading.style = {
      fontFamily: "display",
      fontSize: "4xl",
      fontWeight: "bold",
      textAlign: "center",
    };

    const text = createDefaultWidget("text");
    text.content = {
      text: "Craft focused messaging, showcase offers cleanly, and route qualified buyers straight into your pipeline.",
    };
    text.style = { fontSize: "lg", textAlign: "center" };

    const button = createDefaultWidget("button");
    button.content = {
      label: "Start a Project",
      href: "/start-a-project",
      variant: "lime",
    };
    button.style = { textAlign: "center", marginTop: 12 };

    return {
      id: makeId("sec"),
      label: "Hero Section",
      layout: "1-col",
      settings: {
        background: "black",
        paddingY: "spacious",
        maxWidth: "narrow",
        textAlign: "center",
        borderBottom: true,
      },
      columns: [{ id: makeId("col"), widgets: [heading, text, button] }],
    };
  }

  if (preset === "split-feature") {
    const h = createDefaultWidget("heading");
    h.content = { tag: "h2", eyebrow: "CORE ARCHITECTURE", text: "Built around buyer clarity." };
    const t = createDefaultWidget("text");
    const btn = createDefaultWidget("button");
    btn.content = { label: "Explore Services", href: "/services", variant: "black" };
    const img = createDefaultWidget("image");
    return {
      id: makeId("sec"),
      label: "2-Column Feature",
      layout: "2-col",
      settings: {
        background: "ivory",
        paddingY: "normal",
        maxWidth: "boxed",
        textAlign: "left",
        borderBottom: true,
      },
      columns: [
        { id: makeId("col"), widgets: [h, t, btn] },
        { id: makeId("col"), widgets: [img] },
      ],
    };
  }

  if (preset === "three-cards") {
    const h = createDefaultWidget("heading");
    h.content = { tag: "h2", eyebrow: "WHAT IS INCLUDED", text: "Connected deliverables." };
    const cards = createDefaultWidget("card-grid");
    return {
      id: makeId("sec"),
      label: "Feature Cards Grid",
      layout: "1-col",
      settings: {
        background: "white",
        paddingY: "normal",
        maxWidth: "boxed",
        textAlign: "left",
        borderBottom: true,
      },
      columns: [{ id: makeId("col"), widgets: [h, cards] }],
    };
  }

  const cta = createDefaultWidget("cta-banner");
  return {
    id: makeId("sec"),
    label: "CTA Callout",
    layout: "1-col",
    settings: {
      background: "white",
      paddingY: "normal",
      maxWidth: "boxed",
      textAlign: "left",
      borderBottom: false,
    },
    columns: [{ id: makeId("col"), widgets: [cta] }],
  };
}

export function createStarterPageSections(title: string): BuilderSection[] {
  const hero = createStarterTemplateSection("hero");
  const firstHeading = hero.columns[0]?.widgets[0];
  if (firstHeading && firstHeading.type === "heading") {
    firstHeading.content = {
      tag: "h1",
      eyebrow: title.toUpperCase(),
      text: title,
    };
  }
  return [
    hero,
    createStarterTemplateSection("three-cards"),
    createStarterTemplateSection("cta-band"),
  ];
}

export function createStarterSectionsForSystemPage(slug: string): BuilderSection[] {
  const makeHeading = (
    eyebrow: string,
    text: string,
    tag: "h1" | "h2" | "h3" = "h1",
    align: "left" | "center" = "left"
  ): BuilderWidget => {
    const w = createDefaultWidget("heading");
    w.content = { tag, eyebrow, text };
    w.style = {
      fontFamily: "display",
      fontSize: tag === "h1" ? "4xl" : "3xl",
      fontWeight: "bold",
      textAlign: align,
    };
    return w;
  };

  const makeText = (
    text: string,
    opts?: { align?: "left" | "center"; fontFamily?: "sans" | "accent"; size?: "base" | "lg" | "xl"; textColor?: string }
  ): BuilderWidget => {
    const w = createDefaultWidget("text");
    w.content = { text };
    w.style = {
      fontFamily: opts?.fontFamily || "sans",
      fontSize: opts?.size || "lg",
      textAlign: opts?.align || "left",
      ...(opts?.textColor ? { textColor: opts.textColor } : {}),
    };
    return w;
  };

  const makeBtn = (
    label: string,
    href: string,
    variant: "lime" | "black" | "outline-dark" | "outline-light" = "lime",
    align: "left" | "center" = "left"
  ): BuilderWidget => {
    const w = createDefaultWidget("button");
    w.content = { label, href, variant };
    w.style = { textAlign: align, marginTop: 8 };
    return w;
  };

  const wrapSection = (
    label: string,
    bg: "black" | "ivory" | "white",
    widgets: BuilderWidget[],
    opts?: { maxWidth?: "boxed" | "narrow"; paddingY?: "compact" | "normal" | "spacious"; layout?: BuilderSectionLayout; cols?: BuilderWidget[][] }
  ): BuilderSection => {
    const sec = createSectionWithLayout(opts?.layout || "1-col", label);
    sec.settings.background = bg;
    sec.settings.maxWidth = opts?.maxWidth || "boxed";
    sec.settings.paddingY = opts?.paddingY || "normal";
    if (opts?.cols) {
      sec.columns = opts.cols.map((colWidgets) => ({
        id: makeId("col"),
        widgets: colWidgets,
      }));
    } else {
      sec.columns[0].widgets = widgets;
    }
    return sec;
  };

  switch (slug) {
    case "home": {
      const metrics = createDefaultWidget("metric-row");
      metrics.content = {
        items: [
          { value: "2–3×", label: "Target Conversion Readiness" },
          { value: "< 2.5s", label: "Target Mobile Load Speed" },
          { value: "30%+", label: "Target Email Revenue Share" },
        ],
      };

      const problems = createDefaultWidget("card-grid");
      problems.content = {
        columns: 3,
        cards: [
          { badge: "PROBLEM 01", title: "Websites that fail to generate enquiries", description: "Strong aesthetics without hierarchy leave visitors unclear on what to do next." },
          { badge: "PROBLEM 02", title: "Online stores struggling on mobile", description: "Collection clutter and cart friction quietly erode return on ad spend." },
          { badge: "PROBLEM 03", title: "Disconnected channels & poor retention", description: "Ads, SEO, and Klaviyo flows must operate together from one system." },
        ],
      };

      const svcs = createDefaultWidget("services-grid");
      const projects = createDefaultWidget("projects-grid");
      const faqs = createDefaultWidget("faq-list");
      const cta = createDefaultWidget("cta-banner");

      return [
        wrapSection(
          "Homepage Hero",
          "black",
          [
            makeHeading("", "We build the digital systems that help businesses grow.", "h1", "center"),
            makeText(
              "From high-converting e-commerce stores to powerful lead generation systems, we help businesses turn digital opportunities into measurable growth.",
              { align: "center", size: "lg" }
            ),
            makeBtn("Let's Build Your Growth System", "/start-a-project", "lime", "center"),
            makeText("Strategy, storefront design, email retention & acquisition — built as one system.", {
              align: "center",
              fontFamily: "accent",
              size: "xl",
              textColor: "#E7A17B",
            }),
          ],
          { maxWidth: "narrow", paddingY: "spacious" }
        ),
        wrapSection("Key Benchmarks", "white", [metrics], { paddingY: "compact" }),
        wrapSection("Why Growth Stalls", "ivory", [
          makeHeading("WHY GROWTH STALLS", "Most digital friction comes from disconnected execution.", "h2"),
          problems,
        ]),
        wrapSection("Connected Services", "white", [
          makeHeading("CORE CAPABILITIES", "Disciplines designed to work together.", "h2"),
          svcs,
        ]),
        wrapSection("Featured Work", "ivory", [
          makeHeading("FEATURED CASE STUDIES", "Digital systems designed around clarity and conversion.", "h2"),
          projects,
        ]),
        wrapSection("FAQs & Final CTA", "white", [
          makeHeading("QUESTIONS", "Common questions before starting.", "h2", "center"),
          faqs,
          cta,
        ]),
      ];
    }

    case "about": {
      const values = createDefaultWidget("card-grid");
      values.content = {
        columns: 2,
        cards: [
          { badge: "01", title: "Strategic Thinking", description: "Understand the root problem before choosing platforms or tactics." },
          { badge: "02", title: "Collaboration", description: "Work transparently alongside clients as an integrated growth partner." },
          { badge: "03", title: "Continuous Improvement", description: "Learn, measure, test, and refine based on verified behaviour." },
          { badge: "04", title: "Transparency", description: "Communicate honestly about capabilities, progress, and real results." },
        ],
      };
      return [
        wrapSection("About Hero", "black", [
          makeHeading("ABOUT NEXORA", "Good businesses deserve better digital experiences.", "h1"),
          makeText(
            "We help e-commerce brands and ambitious businesses build stronger digital experiences, attract customers, and create sustainable growth through strategy, design, technology, and purposeful marketing."
          ),
          makeBtn("Start a Project", "/start-a-project", "lime"),
        ]),
        wrapSection("Our Story", "white", [
          makeHeading("OUR STORY & PURPOSE", "Built around a simple belief: digital should move businesses forward.", "h2"),
          makeText(
            "Too many organisations invest in disconnected pieces — a website built without conversion thinking, advertising that sends traffic to unclear landing pages, or stores operating without lifecycle retention. Nexora unites them into one cohesive studio."
          ),
        ]),
        wrapSection("Core Principles", "ivory", [
          makeHeading("STUDIO PRINCIPLES", "How we work with every partner.", "h2"),
          values,
          createDefaultWidget("cta-banner"),
        ]),
      ];
    }

    case "services":
      return [
        wrapSection("Services Hero", "black", [
          makeHeading("AGENCY CAPABILITIES", "Four connected disciplines engineered to grow your business.", "h1"),
          makeText("Web architecture, e-commerce conversion, lifecycle retention, and targeted demand generation."),
        ]),
        wrapSection("Services Catalog", "ivory", [createDefaultWidget("services-grid")]),
        wrapSection("FAQs & Consultation", "white", [createDefaultWidget("faq-list"), createDefaultWidget("cta-banner")]),
      ];

    case "solutions":
    case "solutions-ecommerce-growth":
    case "solutions-business-growth":
      return [
        wrapSection("Solutions Hero", "black", [
          makeHeading("FLAGSHIP GROWTH SOLUTIONS", "Connected systems built around how your customers buy.", "h1"),
          makeText("Select your audience pathway across E-commerce Growth or B2B Business Growth."),
        ]),
        wrapSection("Growth Pathways", "ivory", [], {
          layout: "2-col",
          cols: [
            [
              makeHeading("E-COMMERCE", "E-commerce Growth", "h2"),
              makeText("Shopify storefronts, conversion UX, Klaviyo retention flows, and paid acquisition aligned."),
              makeBtn("Explore E-commerce Growth", "/solutions/ecommerce-growth", "black"),
            ],
            [
              makeHeading("B2B & SERVICES", "Business Growth", "h2"),
              makeText("High-converting websites, authority positioning, SEO, and qualified pipeline funnels."),
              makeBtn("Explore Business Growth", "/solutions/business-growth", "black"),
            ],
          ],
        }),
        wrapSection("Next Step", "white", [createDefaultWidget("cta-banner")]),
      ];

    case "search":
      return [
        wrapSection("Search Header", "black", [
          makeHeading("SEARCH DIRECTORY", "Search Nexora capabilities, work & insights.", "h1"),
          makeText("Find relevant services, portfolio case studies, guides, and solutions."),
        ]),
        wrapSection("Explore Featured Services", "ivory", [createDefaultWidget("services-grid")]),
      ];

    case "work":
      return [
        wrapSection("Work Hero", "black", [
          makeHeading("PORTFOLIO & CASE STUDIES", "Digital systems designed around clarity and conversion.", "h1"),
          makeText("Every project is transparently classified as Client, Internal Agency, or Concept architecture."),
        ]),
        wrapSection("Projects Grid", "ivory", [createDefaultWidget("projects-grid")]),
        wrapSection("Final CTA", "white", [createDefaultWidget("cta-banner")]),
      ];

    case "testimonials":
      return [
        wrapSection("Testimonials Hero", "black", [
          makeHeading("CLIENT EXPERIENCES", "Real experiences. Meaningful partnerships.", "h1"),
          makeText("Trust is earned through transparent collaboration, confirmed attribution, and explicit publication permission."),
        ]),
        wrapSection("Partner Review", "ivory", [createDefaultWidget("testimonial"), createDefaultWidget("cta-banner")]),
      ];

    case "insights":
      return [
        wrapSection("Insights Hero", "black", [
          makeHeading("INSIGHTS & RESOURCES", "Practical frameworks for e-commerce and business growth.", "h1"),
          makeText("Actionable guides, audits, and conversion blueprints built for growth teams."),
        ]),
        wrapSection("Featured Guides", "ivory", [createDefaultWidget("card-grid"), createDefaultWidget("cta-banner")]),
      ];

    case "contact":
    case "start-a-project":
      return [
        wrapSection("Contact Hero", "black", [
          makeHeading("START A PROJECT", "Tell us what you are building — and where growth feels stuck.", "h1"),
          makeText("Our guided 6-step brief takes around two minutes and routes directly to stackcodesign@gmail.com."),
        ]),
        wrapSection("Interactive Project Enquiry", "ivory", [createDefaultWidget("enquiry-form")]),
      ];

    case "privacy-policy":
    case "terms-and-conditions":
    case "cookie-policy": {
      const titleMap: Record<string, string> = {
        "privacy-policy": "Privacy Policy",
        "terms-and-conditions": "Terms & Conditions",
        "cookie-policy": "Cookie Policy",
      };
      return [
        wrapSection("Legal Header", "black", [
          makeHeading("LEGAL INFORMATION", titleMap[slug] || "Policy", "h1"),
          makeText("Questions or requests may be sent directly to stackcodesign@gmail.com."),
        ]),
        wrapSection("Policy Document", "white", [
          makeText("Edit policy sections and terms cleanly right here in the Elementor visual editor."),
          makeBtn("Contact Us", "/contact", "black"),
        ]),
      ];
    }

    default:
      return createStarterPageSections("Custom Page");
  }
}

export function parseBuilderSections(raw: string | null | undefined): BuilderSection[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BuilderSection[]) : [];
  } catch {
    return [];
  }
}

export function getDefaultSystemCmsPages() {
  return SYSTEM_PAGE_DEFINITIONS.map((def) => ({
    id: `default-${def.slug}`,
    title: def.title,
    slug: def.slug,
    routePath: def.routePath,
    pageType: "SYSTEM",
    renderMode: "DEFAULT",
    elementsJson: JSON.stringify(createStarterSectionsForSystemPage(def.slug)),
    showInNav: false,
    status: "PUBLISHED",
    seoTitle: `${def.title} | Nexora`,
    seoDescription: def.seoDescription,
  }));
}
