import { makeNodeId } from "@/lib/studio/tree";
import type {
  StudioNode,
  StudioNodeType,
  StudioWidgetDefinition,
} from "@/lib/studio/types";

function baseNode(
  type: StudioNodeType,
  name: string,
  content: Record<string, unknown>,
  styles: StudioNode["styles"] = {},
  children: StudioNode[] = []
): StudioNode {
  return {
    id: makeNodeId(type.slice(0, 3)),
    type,
    name,
    content,
    styles,
    children,
  };
}

export const STUDIO_WIDGET_REGISTRY: StudioWidgetDefinition[] = [
  {
    type: "section",
    label: "Section",
    category: "Structure",
    description: "Top-level band with full/boxed width and background layers",
    isContainer: true,
    defaultName: "Section",
    createDefault: (name = "Section") =>
      baseNode(
        "section",
        name,
        {
          backgroundPreset: "white",
          maxWidth: "boxed",
          paddingY: "normal",
          borderBottom: true,
        },
        { backgroundMode: "solid", backgroundColor: "#FFFFFF" },
        [
          baseNode(
            "container",
            "Inner Container",
            { maxWidth: "100%" },
            { display: "flex", flexDirection: "column", gap: 16 },
            []
          ),
        ]
      ),
  },
  {
    type: "container",
    label: "Flex Container",
    category: "Structure",
    description: "Nestable flexbox layout container",
    isContainer: true,
    defaultName: "Container",
    createDefault: (name = "Container") =>
      baseNode(
        "container",
        name,
        {},
        {
          display: "flex",
          flexDirection: "column",
          gap: 16,
          paddingTop: 12,
          paddingRight: 12,
          paddingBottom: 12,
          paddingLeft: 12,
          borderRadius: "16px",
        },
        []
      ),
  },
  {
    type: "grid",
    label: "Grid Layout",
    category: "Structure",
    description: "Multi-column CSS grid supporting columns & cards",
    isContainer: true,
    defaultName: "Grid",
    createDefault: (name = "Grid") =>
      baseNode(
        "grid",
        name,
        { columns: 2, preset: "2-col" },
        {
          display: "grid",
          gridColumns: 2,
          gap: 24,
        },
        [
          baseNode("column", "Column 1", {}, { display: "flex", flexDirection: "column", gap: 12 }),
          baseNode("column", "Column 2", {}, { display: "flex", flexDirection: "column", gap: 12 }),
        ]
      ),
  },
  {
    type: "column",
    label: "Column",
    category: "Structure",
    description: "Column slot inside a grid or layout row",
    isContainer: true,
    defaultName: "Column",
    createDefault: (name = "Column") =>
      baseNode("column", name, {}, { display: "flex", flexDirection: "column", gap: 12 }, []),
  },
  {
    type: "card",
    label: "Interactive Card",
    category: "Cards",
    description: "Modular card whose badge, title, text & CTA are editable nodes",
    isContainer: true,
    defaultName: "Feature Card",
    createDefault: (name = "Feature Card") =>
      baseNode(
        "card",
        name,
        { linkUrl: "" },
        {
          display: "flex",
          flexDirection: "column",
          gap: 12,
          paddingTop: 24,
          paddingRight: 24,
          paddingBottom: 24,
          paddingLeft: 24,
          backgroundMode: "solid",
          backgroundColor: "#FFFFFF",
          borderWidth: 1,
          borderStyle: "solid",
          borderColor: "rgba(37, 37, 37, 0.14)",
          borderRadius: "24px",
          hoverEffect: "lift",
        },
        [
          baseNode(
            "heading",
            "Card Heading",
            { tag: "h3", eyebrow: "PILLAR 01", text: "Conversion-Focused Storefront" },
            { fontFamily: "display", fontSize: "base", fontWeight: "bold", textColor: "#000000" }
          ),
          baseNode(
            "text",
            "Card Description",
            {
              text: "Every element inside this card — eyebrow, title, copy, icon, and button — can be selected and styled individually.",
            },
            { fontSize: "sm", textColor: "#252525" }
          ),
          baseNode(
            "button",
            "Card Action",
            { label: "Learn More", href: "/services", variant: "outline-dark" },
            { marginTop: 4 }
          ),
        ]
      ),
  },
  {
    type: "heading",
    label: "Heading",
    category: "Typography",
    description: "Display heading (H1-H4) with optional eyebrow",
    isContainer: false,
    defaultName: "Heading",
    createDefault: (name = "Heading") =>
      baseNode(
        "heading",
        name,
        { tag: "h2", eyebrow: "", text: "Build clear digital growth systems." },
        { fontFamily: "display", fontSize: "3xl", fontWeight: "bold", textAlign: "left" }
      ),
  },
  {
    type: "text",
    label: "Text Editor",
    category: "Typography",
    description: "Editable paragraph and rich body copy",
    isContainer: false,
    defaultName: "Text",
    createDefault: (name = "Text") =>
      baseNode(
        "text",
        name,
        {
          text: "Write clear, compelling copy tailored to your visitors. Double-click inline on the canvas or edit in the inspector.",
        },
        { fontFamily: "sans", fontSize: "base", fontWeight: "normal", textAlign: "left" }
      ),
  },
  {
    type: "button",
    label: "Button",
    category: "Buttons",
    description: "Action button with link, target, and style presets",
    isContainer: false,
    defaultName: "Button",
    createDefault: (name = "Button") =>
      baseNode(
        "button",
        name,
        {
          label: "Start a Project",
          href: "/start-a-project",
          variant: "lime",
          openInNewTab: false,
        },
        { textAlign: "left", marginTop: 4 }
      ),
  },
  {
    type: "image",
    label: "Image",
    category: "Media",
    description: "Image block with upload, alt text, fit & filters",
    isContainer: false,
    defaultName: "Image",
    createDefault: (name = "Image") =>
      baseNode(
        "image",
        name,
        {
          url: "/images/work/velora-beauty.svg",
          alt: "Showcase visual",
          caption: "",
          aspect: "16:9",
          objectFit: "cover",
        },
        { borderRadius: "20px", overflow: "hidden" }
      ),
  },
  {
    type: "video",
    label: "Video Embed",
    category: "Media",
    description: "Responsive YouTube, Vimeo, or MP4 embed",
    isContainer: false,
    defaultName: "Video",
    createDefault: (name = "Video") =>
      baseNode(
        "video",
        name,
        { url: "", title: "Video presentation" },
        { borderRadius: "20px", overflow: "hidden" }
      ),
  },
  {
    type: "icon-box",
    label: "Icon Box",
    category: "Cards",
    description: "Icon callout card with title & summary",
    isContainer: false,
    defaultName: "Icon Box",
    createDefault: (name = "Icon Box") =>
      baseNode(
        "icon-box",
        name,
        {
          icon: "sparkles",
          title: "Conversion-Focused Architecture",
          description: "Structured hierarchy built to turn visitor intent into qualified enquiries and sales.",
        },
        {
          paddingTop: 20,
          paddingRight: 20,
          paddingBottom: 20,
          paddingLeft: 20,
          borderRadius: "20px",
        }
      ),
  },
  {
    type: "spacer",
    label: "Spacer",
    category: "Structure",
    description: "Adjustable vertical spacing",
    isContainer: false,
    defaultName: "Spacer",
    createDefault: (name = "Spacer") => baseNode("spacer", name, { height: 40 }, {}),
  },
  {
    type: "divider",
    label: "Divider",
    category: "Structure",
    description: "Horizontal separator rule",
    isContainer: false,
    defaultName: "Divider",
    createDefault: (name = "Divider") =>
      baseNode("divider", name, { widthPercent: 100 }, { marginTop: 12, marginBottom: 12 }),
  },
  {
    type: "cta-banner",
    label: "CTA Banner",
    category: "Interactive & Code",
    description: "High-contrast callout panel",
    isContainer: false,
    defaultName: "CTA Banner",
    createDefault: (name = "CTA Banner") =>
      baseNode(
        "cta-banner",
        name,
        {
          eyebrow: "Ready to scale?",
          heading: "Turn traffic into a predictable pipeline.",
          description: "Combine strategy, storefront design, and retention into one cohesive system.",
          buttonLabel: "Book Discovery",
          buttonHref: "/start-a-project",
        },
        {
          paddingTop: 32,
          paddingRight: 32,
          paddingBottom: 32,
          paddingLeft: 32,
          borderRadius: "24px",
        }
      ),
  },
  {
    type: "card-grid",
    label: "Legacy Cards Grid",
    category: "Cards",
    description: "Uniform multi-column highlight cards",
    isContainer: false,
    defaultName: "Cards Grid",
    createDefault: (name = "Cards Grid") =>
      baseNode("card-grid", name, {
        columns: 3,
        cards: [
          { badge: "01", title: "Strategy", description: "Positioning, buyer clarity, and conversion audit." },
          { badge: "02", title: "Execution", description: "High-speed Shopify, WordPress, or Next.js build." },
          { badge: "03", title: "Scale", description: "Klaviyo flows, technical SEO, and paid demand." },
        ],
      }),
  },
  {
    type: "metric-row",
    label: "Stats Counter Row",
    category: "CMS & Dynamic",
    description: "Bold metric benchmark strip",
    isContainer: false,
    defaultName: "Stats Row",
    createDefault: (name = "Stats Row") =>
      baseNode("metric-row", name, {
        items: [
          { value: "2–3×", label: "Conversion Readiness" },
          { value: "< 2.5s", label: "Mobile Load Target" },
          { value: "30%+", label: "Lifecycle Revenue Share" },
        ],
      }),
  },
  {
    type: "testimonial",
    label: "Testimonial Quote",
    category: "CMS & Dynamic",
    description: "Partner quote with attribution",
    isContainer: false,
    defaultName: "Testimonial",
    createDefault: (name = "Testimonial") =>
      baseNode(
        "testimonial",
        name,
        {
          quote: "Clear structure, rapid execution, and measurable improvement in lead quality from week one.",
          author: "Client Partner",
          role: "Founder",
        },
        {
          paddingTop: 24,
          paddingRight: 24,
          paddingBottom: 24,
          paddingLeft: 24,
          borderRadius: "24px",
        }
      ),
  },
  {
    type: "faq-list",
    label: "FAQ Accordion",
    category: "Interactive & Code",
    description: "Expandable Q&A items",
    isContainer: false,
    defaultName: "FAQ List",
    createDefault: (name = "FAQ List") =>
      baseNode("faq-list", name, {
        items: [
          {
            question: "How long does a typical build take?",
            answer: "Most focused builds launch in 3 to 6 weeks depending on integrations and content readiness.",
          },
          {
            question: "Can we edit every page visually after launch?",
            answer: "Yes — every section, card, heading, and style remains editable inside Studio Builder.",
          },
        ],
      }),
  },
  {
    type: "enquiry-form",
    label: "Project Enquiry Form",
    category: "Interactive & Code",
    description: "Live 6-step lead discovery wizard",
    isContainer: false,
    defaultName: "Enquiry Wizard",
    createDefault: (name = "Enquiry Wizard") =>
      baseNode("enquiry-form", name, {
        heading: "Start a Project Brief",
        subheading: "Complete the 6-step discovery flow below.",
      }),
  },
  {
    type: "services-grid",
    label: "Services Directory",
    category: "CMS & Dynamic",
    description: "Live connected CMS Services catalog",
    isContainer: false,
    defaultName: "Services Grid",
    createDefault: (name = "Services Grid") =>
      baseNode("services-grid", name, { limit: 6, ctaLabel: "Explore Service" }),
  },
  {
    type: "projects-grid",
    label: "Projects Portfolio",
    category: "CMS & Dynamic",
    description: "Live connected CMS Case Studies grid",
    isContainer: false,
    defaultName: "Projects Grid",
    createDefault: (name = "Projects Grid") =>
      baseNode("projects-grid", name, { limit: 3 }),
  },
  {
    type: "dynamic-collection",
    label: "Dynamic Collection Builder",
    category: "CMS & Dynamic",
    description: "Query Projects, Services, Articles, Testimonials, Team or Custom Types in Grid, Masonry, Carousel or List with filters & card styling",
    isContainer: false,
    defaultName: "Dynamic Collection",
    createDefault: (name = "Dynamic Collection") =>
      baseNode(
        "dynamic-collection",
        name,
        {
          contentType: "projects",
          layout: "grid",
          columnsDesktop: 3,
          columnsTablet: 2,
          columnsMobile: 1,
          gapPx: 24,
          limit: 6,
          sortBy: "order",
          enableSearch: false,
          enableCategoryFilter: true,
          paginationMode: "none",
          showImage: true,
          showBadge: true,
          showExcerpt: true,
          showCta: true,
          ctaLabel: "View Details",
          cardBg: "#FFFFFF",
          cardRadius: "20px",
          cardHoverEffect: "lift",
        },
        {}
      ),
  },
  {
    type: "html",
    label: "Custom HTML Block",
    category: "Interactive & Code",
    description: "Inline sanitized HTML embed block",
    isContainer: false,
    defaultName: "Custom HTML",
    createDefault: (name = "Custom HTML") =>
      baseNode("html", name, {
        html: "<div style=\"padding:16px;border-radius:12px;border:1px solid #e5e5e5;\">Custom HTML Block</div>",
      }),
  },
  {
    type: "css",
    label: "Custom CSS Widget",
    category: "Interactive & Code",
    description: "Scoped or page stylesheet rules injected dynamically",
    isContainer: false,
    defaultName: "Custom CSS",
    createDefault: (name = "Custom CSS") =>
      baseNode("css", name, {
        css: "/* Custom widget CSS */\n.nx-accent-badge { background: #D5F36A; color: #000000; }",
      }),
  },
  {
    type: "js",
    label: "Custom JS Lifecycle",
    category: "Interactive & Code",
    description: "Isolated client-side JavaScript interaction block",
    isContainer: false,
    defaultName: "Custom JS",
    createDefault: (name = "Custom JS") =>
      baseNode("js", name, {
        js: "// Runs safely on live routes inside try/catch\nconsole.log('Custom widget mounted');",
        runInPreview: false,
      }),
  },
  {
    type: "accordion",
    label: "Accordion",
    category: "Interactive & Code",
    description: "Expandable collapsible FAQ & spec accordion",
    isContainer: false,
    defaultName: "Accordion",
    createDefault: (name = "Accordion") =>
      baseNode("accordion", name, {
        items: [
          { title: "How does visual editing work?", body: "Select any block on the canvas and adjust layout, styles, or interactions visually." },
          { title: "Are plugins modular?", body: "Yes. Activate, configure, update, or deactivate plugins cleanly at any time." },
        ],
      }),
  },
  {
    type: "tabs",
    label: "Tabs Panel",
    category: "Interactive & Code",
    description: "Interactive tabbed content switcher",
    isContainer: false,
    defaultName: "Tabs",
    createDefault: (name = "Tabs") =>
      baseNode("tabs", name, {
        items: [
          { label: "Architecture", content: "Clean server-first foundation paired with fluid client interactions." },
          { label: "Performance", content: "Zero-bloat code splitting ensures fast Core Web Vitals." },
          { label: "Scalability", content: "Custom post types, reusable components, and marketplace plugins." },
        ],
      }),
  },
  {
    type: "progress-bar",
    label: "Progress Bar",
    category: "Interactive & Code",
    description: "Animated KPI / benchmark progress meter",
    isContainer: false,
    defaultName: "Progress Bar",
    createDefault: (name = "Progress Bar") =>
      baseNode("progress-bar", name, {
        label: "Lighthouse Performance",
        percentage: 98,
        barColor: "#D5F36A",
      }),
  },
  {
    type: "counter",
    label: "Animated Counter",
    category: "Typography",
    description: "Viewport-triggered numeric stat roll-up counter",
    isContainer: false,
    defaultName: "Counter",
    createDefault: (name = "Counter") =>
      baseNode("counter", name, {
        targetValue: 140,
        prefix: "",
        suffix: "+",
        label: "Digital Products Shipped",
        durationMs: 900,
      }),
  },
  {
    type: "rating",
    label: "Star Rating",
    category: "Typography",
    description: "Verified star score indicator badge",
    isContainer: false,
    defaultName: "Rating",
    createDefault: (name = "Rating") =>
      baseNode("rating", name, {
        rating: 5,
        label: "5.0 Verified Agency Rating",
      }),
  },
  {
    type: "pricing-table",
    label: "Pricing Card",
    category: "Cards",
    description: "Conversion-ready tier card with highlighted CTA",
    isContainer: false,
    defaultName: "Pricing Tier",
    createDefault: (name = "Pricing Tier") =>
      baseNode("pricing-table", name, {
        tierName: "Growth Retainer",
        price: "$4,500",
        period: "/ month",
        badge: "Most Popular",
        highlighted: true,
        features: [
          "Custom Next.js Storefront",
          "Studio Visual CMS & 3D",
          "Conversion Rate Sprints",
          "Priority Support",
        ],
        ctaLabel: "Book Strategy Call",
        ctaHref: "#contact",
      }),
  },
  {
    type: "countdown",
    label: "Countdown Timer",
    category: "Interactive & Code",
    description: "Live launch & offer countdown clock",
    isContainer: false,
    defaultName: "Countdown",
    createDefault: (name = "Countdown") =>
      baseNode("countdown", name, {
        heading: "Campaign Launch Countdown",
        targetIso: "",
      }),
  },
  {
    type: "breadcrumbs",
    label: "Breadcrumbs",
    category: "CMS & Dynamic",
    description: "Accessible route breadcrumb trail",
    isContainer: false,
    defaultName: "Breadcrumbs",
    createDefault: (name = "Breadcrumbs") =>
      baseNode("breadcrumbs", name, {
        currentLabel: "Overview",
        separator: "/",
      }),
  },
  {
    type: "search-bar",
    label: "Site Search Bar",
    category: "Interactive & Code",
    description: "Live search bar routing queries cleanly",
    isContainer: false,
    defaultName: "Search Bar",
    createDefault: (name = "Search Bar") =>
      baseNode("search-bar", name, {
        placeholder: "Search case studies, services & insights...",
        targetPath: "/insights",
      }),
  },
  {
    type: "marquee",
    label: "Rolling Ticker",
    category: "Interactive & Code",
    description: "High-contrast brand statement ribbon",
    isContainer: false,
    defaultName: "Ticker",
    createDefault: (name = "Ticker") =>
      baseNode("marquee", name, {
        items: ["NEXT.JS", "STUDIO BUILDER", "3D EXPERIENCES", "CUSTOM PLUGINS", "CONVERSION UX"],
      }),
  },
  {
    type: "popup-trigger",
    label: "Popup Trigger Button",
    category: "Buttons",
    description: "Opens a published Studio Popup Overlay on click",
    isContainer: false,
    defaultName: "Popup Trigger",
    createDefault: (name = "Popup Trigger") =>
      baseNode("popup-trigger", name, {
        label: "Unlock Free Growth Audit",
        popupSlug: "",
      }),
  },
  {
    type: "3d-scroll-experience",
    label: "3D Scroll Experience",
    category: "3D & Immersive Experiences",
    description: "Viewport scroll-driven perspective depth card with scrubber & reduced-motion support",
    isContainer: false,
    defaultName: "3D Scroll Experience",
    createDefault: (name = "3D Scroll Experience") =>
      baseNode("3d-scroll-experience", name, {
        badge: "3D Scroll Story",
        headline: "Spatial Storytelling on Scroll",
        subtitle: "Smooth GPU-composited 3D perspective tied to scroll depth.",
        maxRotateDeg: 18,
        depthPx: 65,
        stickyMode: true,
        imageUrl: "",
      }),
  },
  {
    type: "3d-card",
    label: "3D Tilt Card",
    category: "3D & Immersive Experiences",
    description: "Pointer-reactive 3D card with Z-layered badge and glare highlight",
    isContainer: false,
    defaultName: "3D Card",
    createDefault: (name = "3D Card") =>
      baseNode("3d-card", name, {
        eyebrow: "Interactive 3D",
        badge: "Preserve 3D",
        title: "Multi-Layer Parallax Card",
        body: "Hover across any quadrant to tilt the Z-axis and inspect dynamic light glare.",
        maxTiltDeg: 14,
        bgColor: "#000000",
        textColor: "#FFFFFF",
        accentColor: "#D5F36A",
      }),
  },
  {
    type: "3d-carousel",
    label: "3D Showcase Carousel",
    category: "3D & Immersive Experiences",
    description: "Perspective rotated interactive showcase deck",
    isContainer: false,
    defaultName: "3D Carousel",
    createDefault: (name = "3D Carousel") =>
      baseNode("3d-carousel", name, {
        autoRotate: true,
        items: [
          { tag: "01", title: "Flagship Storefront", summary: "Bespoke headless architecture built for revenue." },
          { tag: "02", title: "Immersive Launch", summary: "3D hero choreography with zero layout shift." },
          { tag: "03", title: "Modular Plugins", summary: "Extend every slot with validated Studio widgets." },
        ],
      }),
  },
  {
    type: "3d-object-viewer",
    label: "3D Object Viewer (WebGL)",
    category: "3D & Immersive Experiences",
    description: "Lazy-loaded Three.js orbitable .glb/.gltf model or geometric mesh canvas",
    isContainer: false,
    defaultName: "3D Object Viewer",
    createDefault: (name = "3D Object Viewer") =>
      baseNode("3d-object-viewer", name, {
        modelUrl: "",
        shapePreset: "torusKnot",
        color: "#D5F36A",
        autoRotate: true,
        allowZoom: true,
        wireframe: false,
        heightPx: 340,
        caption: "Drag to inspect in 3D space",
        fallbackImageUrl: "",
      }),
  },
  {
    type: "3d-text",
    label: "3D Extruded Headline",
    category: "3D & Immersive Experiences",
    description: "Interactive extruded multi-depth display typography",
    isContainer: false,
    defaultName: "3D Headline",
    createDefault: (name = "3D Headline") =>
      baseNode("3d-text", name, {
        text: "STUDIO 3D ENGINE",
        color: "#000000",
        depthColor: "#D5F36A",
        extrudeDepth: 7,
      }),
  },
  {
    type: "3d-gallery",
    label: "3D Spatial Gallery",
    category: "3D & Immersive Experiences",
    description: "Depth-reactive perspective showcase gallery with lightbox",
    isContainer: false,
    defaultName: "3D Gallery",
    createDefault: (name = "3D Gallery") =>
      baseNode("3d-gallery", name, {
        items: [
          { title: "Product Stage 01", subtitle: "Hover to bring forward on Z-plane", imageUrl: "" },
          { title: "Product Stage 02", subtitle: "Hardware-accelerated perspective", imageUrl: "" },
          { title: "Product Stage 03", subtitle: "Full lightbox view on click", imageUrl: "" },
        ],
      }),
  },
  {
    type: "3d-scene",
    label: "3D Interactive Scene (WebGL)",
    category: "3D & Immersive Experiences",
    description: "Lazy Three.js WebGL ambient orbital/particle scene hero container",
    isContainer: false,
    defaultName: "3D Scene Hero",
    createDefault: (name = "3D Scene Hero") =>
      baseNode("3d-scene", name, {
        scenePreset: "orbital-rings",
        primaryColor: "#0B0C10",
        accentColor: "#D5F36A",
        speed: 1,
        heightPx: 400,
        headline: "Engineered For Spatial Web",
        subtitle: "Full WebGL depth rendered lazily only on pages using 3D widgets.",
        ctaLabel: "Start Your Project",
        ctaHref: "#contact",
      }),
  },
  {
    type: "component-instance",
    label: "Reusable Component",
    category: "Cards",
    description: "Linked instance syncing design updates from Master Component",
    isContainer: false,
    defaultName: "Component Instance",
    createDefault: (name = "Component Instance") =>
      baseNode("component-instance", name, {
        componentId: "",
        componentName: name,
        variantId: "",
        propValues: {},
      }),
  },
];

export function getWidgetDefinition(type: StudioNodeType): StudioWidgetDefinition | undefined {
  return STUDIO_WIDGET_REGISTRY.find((def) => def.type === type);
}

/** Instantiates a fresh StudioNode with default content & styles from the registry. */
export function createStudioNode(type: StudioNodeType, name?: string): StudioNode {
  const def = getWidgetDefinition(type);
  if (!def) {
    return baseNode("text", name || "Text", { text: "" });
  }
  return def.createDefault(name || def.defaultName);
}
