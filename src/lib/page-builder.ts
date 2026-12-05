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

export interface ParsedCmsPage {
  id: string;
  title: string;
  slug: string;
  routePath: string;
  pageType: "SYSTEM" | "CUSTOM";
  renderMode: "DEFAULT" | "BUILDER_APPEND" | "BUILDER_FULL";
  sections: BuilderSection[];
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
    btn.content = { label: "Explore Services", href: "/services", variant: "aubergine" };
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

export function parseBuilderSections(raw: string | null | undefined): BuilderSection[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BuilderSection[]) : [];
  } catch {
    return [];
  }
}
