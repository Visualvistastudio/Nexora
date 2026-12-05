import type {
  BuilderSection,
  BuilderWidget,
  BuilderWidgetStyle,
} from "@/lib/page-builder";
import { DEFAULT_PROJECTS } from "@/lib/default-data";
import { makeNodeId } from "@/lib/studio/tree";
import type {
  StudioDocument,
  StudioNode,
  StudioNodeType,
  StudioStyleProps,
} from "@/lib/studio/types";

const RADIUS_MAP: Record<string, string> = {
  none: "0px",
  md: "8px",
  xl: "16px",
  "2xl": "24px",
  full: "9999px",
};

const PAD_MAP: Record<string, number> = {
  none: 0,
  sm: 12,
  md: 24,
  lg: 32,
};

function convertWidgetStyle(legacy?: BuilderWidgetStyle): StudioStyleProps {
  if (!legacy) return {};
  const style: StudioStyleProps = {};
  if (legacy.textAlign) style.textAlign = legacy.textAlign;
  if (legacy.textColor) style.textColor = legacy.textColor;
  if (legacy.backgroundColor) {
    style.backgroundMode = "solid";
    style.backgroundColor = legacy.backgroundColor;
  }
  if (legacy.fontFamily) style.fontFamily = legacy.fontFamily;
  if (legacy.fontSize) style.fontSize = legacy.fontSize;
  if (legacy.fontWeight) style.fontWeight = legacy.fontWeight;
  if (legacy.padding && PAD_MAP[legacy.padding] !== undefined) {
    const p = PAD_MAP[legacy.padding];
    style.paddingTop = p;
    style.paddingRight = p;
    style.paddingBottom = p;
    style.paddingLeft = p;
  }
  if (legacy.borderRadius && RADIUS_MAP[legacy.borderRadius]) {
    style.borderRadius = RADIUS_MAP[legacy.borderRadius];
  }
  if (legacy.borderColor) {
    style.borderWidth = 1;
    style.borderStyle = "solid";
    style.borderColor = legacy.borderColor;
  }
  if (typeof legacy.marginTop === "number") style.marginTop = legacy.marginTop;
  if (typeof legacy.marginBottom === "number") {
    style.marginBottom = legacy.marginBottom;
  }
  return style;
}

/** Converts a legacy flat BuilderWidget into a v2 StudioNode (decomposing card-grid into editable cards). */
export function v1WidgetToStudioNode(widget: BuilderWidget): StudioNode {
  if (widget.type === "card-grid") {
    const columns = Math.max(1, Math.min(4, Number(widget.content?.columns || 3)));
    const cards = Array.isArray(widget.content?.cards)
      ? (widget.content.cards as Array<{
          badge?: string;
          title?: string;
          description?: string;
        }>)
      : [];

    const childCards: StudioNode[] = cards.map((card, idx) => ({
      id: makeNodeId("crd"),
      type: "card",
      name: card.title ? `Card: ${card.title.slice(0, 28)}` : `Card ${idx + 1}`,
      content: { linkUrl: "" },
      styles: {
        display: "flex",
        flexDirection: "column",
        gap: 10,
        paddingTop: 24,
        paddingRight: 24,
        paddingBottom: 24,
        paddingLeft: 24,
        borderWidth: 1,
        borderStyle: "solid",
        borderColor: "rgba(37, 37, 37, 0.14)",
        borderRadius: "20px",
        hoverEffect: "lift",
      },
      children: [
        {
          id: makeNodeId("hdg"),
          type: "heading",
          name: "Card Heading",
          content: {
            tag: "h3",
            eyebrow: card.badge || "",
            text: card.title || "Card Title",
          },
          styles: {
            fontFamily: "display",
            fontSize: "sm",
            fontWeight: "bold",
          },
          children: [],
        },
        {
          id: makeNodeId("txt"),
          type: "text",
          name: "Card Summary",
          content: {
            text: card.description || "",
          },
          styles: {
            fontSize: "sm",
          },
          children: [],
        },
      ],
    }));

    return {
      id: widget.id || makeNodeId("grd"),
      type: "grid",
      name: "Cards Grid",
      content: { columns, preset: `${columns}-col` },
      styles: {
        display: "grid",
        gridColumns: columns,
        gap: 24,
      },
      children: childCards,
    };
  }

  if (widget.type === "projects-grid") {
    const limit = Math.max(1, Math.min(6, Number(widget.content?.limit || 3)));
    const projects = DEFAULT_PROJECTS.slice(0, limit);
    const projectCards: StudioNode[] = projects.map((proj) => ({
      id: makeNodeId("pcrd"),
      type: "card",
      name: `Project Card: ${proj.name}`,
      content: { linkUrl: "" },
      styles: {
        display: "flex",
        flexDirection: "column",
        gap: 12,
        paddingTop: 20,
        paddingRight: 20,
        paddingBottom: 20,
        paddingLeft: 20,
        backgroundMode: "solid",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderStyle: "solid",
        borderColor: "rgba(37, 37, 37, 0.14)",
        borderRadius: "24px",
        hoverEffect: "lift",
        entranceAnimation: "fade-up",
      },
      children: [
        {
          id: makeNodeId("pimg"),
          type: "image",
          name: "Project Image",
          content: {
            url: proj.coverImage || "/images/work/velora-beauty.svg",
            alt: proj.name,
            caption: "",
            aspect: "16:9",
            objectFit: "cover",
          },
          styles: { borderRadius: "16px", overflow: "hidden" },
          children: [],
        },
        {
          id: makeNodeId("phdg"),
          type: "heading",
          name: "Project Title",
          content: {
            tag: "h3",
            eyebrow: `${proj.industry} · ${proj.platform}`.toUpperCase(),
            text: proj.name,
          },
          styles: { fontFamily: "display", fontSize: "base", fontWeight: "bold" },
          children: [],
        },
        {
          id: makeNodeId("ptxt"),
          type: "text",
          name: "Project Description",
          content: { text: proj.shortDescription },
          styles: { fontSize: "sm" },
          children: [],
        },
        {
          id: makeNodeId("pbtn"),
          type: "button",
          name: "Project CTA",
          content: {
            label: "View Case Study",
            href: `/work/${proj.slug}`,
            variant: "outline-dark",
          },
          styles: { marginTop: 4 },
          children: [],
        },
      ],
    }));

    return {
      id: widget.id || makeNodeId("pgrd"),
      type: "grid",
      name: "Projects Case Studies Grid",
      content: { columns: Math.min(3, projectCards.length), preset: "3-col" },
      styles: {
        display: "grid",
        gridColumns: Math.min(3, projectCards.length),
        gap: 24,
      },
      children: projectCards,
    };
  }

  return {
    id: widget.id || makeNodeId("nod"),
    type: widget.type as StudioNodeType,
    name: formatWidgetLabel(widget.type),
    content: { ...(widget.content || {}) },
    styles: convertWidgetStyle(widget.style),
    children: [],
  };
}

function formatWidgetLabel(type: string): string {
  return type
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Upgrades a v1 BuilderSection[] array into a hierarchical v2 StudioDocument. */
export function v1SectionsToStudioDocument(
  sections: BuilderSection[]
): StudioDocument {
  const root: StudioNode[] = sections.map((sec, idx) => {
    const bgPreset = sec.settings?.background || "white";
    const bgColor =
      bgPreset === "black"
        ? "#000000"
        : bgPreset === "ivory"
        ? "#F7F5EF"
        : bgPreset === "lime"
        ? "#D5F36A"
        : bgPreset === "custom"
        ? sec.settings?.customBgColor || "#FFFFFF"
        : "#FFFFFF";
    const textColor =
      bgPreset === "black"
        ? "#FFFFFF"
        : bgPreset === "custom"
        ? sec.settings?.customTextColor || "#252525"
        : "#252525";

    const sectionStyles: StudioStyleProps = {
      backgroundMode: "solid",
      backgroundColor: bgColor,
      textColor,
      textAlign: sec.settings?.textAlign || "left",
    };

    const cols = sec.columns || [];
    let children: StudioNode[];
    if (cols.length <= 1) {
      children = (cols[0]?.widgets || []).map(v1WidgetToStudioNode);
    } else {
      const gridNode: StudioNode = {
        id: makeNodeId("grd"),
        type: "grid",
        name: `Layout (${sec.layout || "2-col"})`,
        content: {
          columns: cols.length,
          preset: sec.layout || "2-col",
        },
        styles: {
          display: "grid",
          gridColumns: cols.length,
          gap: 32,
        },
        children: cols.map((col, colIdx) => ({
          id: col.id || makeNodeId("col"),
          type: "column",
          name: `Column ${colIdx + 1}`,
          content: {},
          styles: { display: "flex", flexDirection: "column", gap: 16 },
          children: (col.widgets || []).map(v1WidgetToStudioNode),
        })),
      };
      children = [gridNode];
    }

    return {
      id: sec.id || makeNodeId("sec"),
      type: "section",
      name: sec.label || `Section ${idx + 1}`,
      content: {
        backgroundPreset: bgPreset,
        maxWidth: sec.settings?.maxWidth || "boxed",
        paddingY: sec.settings?.paddingY || "normal",
        borderBottom: sec.settings?.borderBottom ?? true,
      },
      styles: sectionStyles,
      advanced: sec.settings?.cssId ? { cssId: sec.settings.cssId } : undefined,
      children,
    };
  });

  return { version: 2, root };
}

/** Parses raw JSON into a StudioDocument if valid v2, else returns null. */
export function parseStudioDocumentJson(
  raw: string | null | undefined
): StudioDocument | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StudioDocument>;
    if (parsed && parsed.version === 2 && Array.isArray(parsed.root)) {
      return parsed as StudioDocument;
    }
    return null;
  } catch {
    return null;
  }
}

/** Resolves the active StudioDocument from v2 draft/published fields or falls back cleanly to v1 elementsJson. */
export function resolveStudioDocument(params: {
  draftDocumentJson?: string | null;
  publishedDocumentJson?: string | null;
  elementsJson?: string | null;
  preferPublished?: boolean;
}): StudioDocument {
  const primary = params.preferPublished
    ? parseStudioDocumentJson(params.publishedDocumentJson)
    : parseStudioDocumentJson(params.draftDocumentJson) ||
      parseStudioDocumentJson(params.publishedDocumentJson);
  if (primary) return primary;

  if (params.elementsJson) {
    try {
      const legacy = JSON.parse(params.elementsJson);
      if (Array.isArray(legacy)) {
        return v1SectionsToStudioDocument(legacy as BuilderSection[]);
      }
    } catch {
      // fall through
    }
  }
  return { version: 2, root: [] };
}

/** Generates starter template sections directly as v2 StudioNodes. */
export function createStudioTemplateSection(
  preset: "hero" | "split-feature" | "three-cards" | "cta-band"
): StudioNode {
  if (preset === "hero") {
    return {
      id: makeNodeId("sec"),
      type: "section",
      name: "Hero Section",
      content: {
        backgroundPreset: "black",
        maxWidth: "narrow",
        paddingY: "spacious",
        borderBottom: true,
      },
      styles: {
        backgroundMode: "solid",
        backgroundColor: "#000000",
        textColor: "#FFFFFF",
        textAlign: "center",
      },
      children: [
        {
          id: makeNodeId("hdg"),
          type: "heading",
          name: "Hero Heading",
          content: {
            tag: "h1",
            eyebrow: "STUDIO BUILDER PAGE",
            text: "High-converting digital systems built for measurable growth.",
          },
          styles: {
            fontFamily: "display",
            fontSize: "4xl",
            fontWeight: "bold",
            textAlign: "center",
          },
          children: [],
        },
        {
          id: makeNodeId("txt"),
          type: "text",
          name: "Hero Subheadline",
          content: {
            text: "Craft focused messaging, showcase offers cleanly, and route qualified buyers straight into your pipeline.",
          },
          styles: { fontSize: "lg", textAlign: "center" },
          children: [],
        },
        {
          id: makeNodeId("btn"),
          type: "button",
          name: "Primary CTA",
          content: {
            label: "Start a Project",
            href: "/start-a-project",
            variant: "lime",
          },
          styles: { textAlign: "center", marginTop: 12 },
          children: [],
        },
      ],
    };
  }

  if (preset === "split-feature") {
    return {
      id: makeNodeId("sec"),
      type: "section",
      name: "2-Column Feature",
      content: {
        backgroundPreset: "ivory",
        maxWidth: "boxed",
        paddingY: "normal",
        borderBottom: true,
      },
      styles: {
        backgroundMode: "solid",
        backgroundColor: "#F7F5EF",
        textColor: "#252525",
      },
      children: [
        {
          id: makeNodeId("grd"),
          type: "grid",
          name: "Split Grid",
          content: { columns: 2, preset: "2-col" },
          styles: { display: "grid", gridColumns: 2, gap: 32 },
          children: [
            {
              id: makeNodeId("col"),
              type: "column",
              name: "Content Column",
              content: {},
              styles: { display: "flex", flexDirection: "column", gap: 16 },
              children: [
                {
                  id: makeNodeId("hdg"),
                  type: "heading",
                  name: "Feature Heading",
                  content: {
                    tag: "h2",
                    eyebrow: "CORE ARCHITECTURE",
                    text: "Built around buyer clarity.",
                  },
                  styles: { fontFamily: "display", fontSize: "3xl", fontWeight: "bold" },
                  children: [],
                },
                {
                  id: makeNodeId("txt"),
                  type: "text",
                  name: "Feature Copy",
                  content: {
                    text: "Combine positioning clarity with modular speed so campaigns ship cleanly without bottlenecks.",
                  },
                  styles: { fontSize: "base" },
                  children: [],
                },
                {
                  id: makeNodeId("btn"),
                  type: "button",
                  name: "Explore CTA",
                  content: {
                    label: "Explore Services",
                    href: "/services",
                    variant: "black",
                  },
                  styles: {},
                  children: [],
                },
              ],
            },
            {
              id: makeNodeId("col"),
              type: "column",
              name: "Visual Column",
              content: {},
              styles: { display: "flex", flexDirection: "column", gap: 16 },
              children: [
                {
                  id: makeNodeId("img"),
                  type: "image",
                  name: "Feature Image",
                  content: {
                    url: "/images/work/velora-beauty.svg",
                    alt: "Feature visual",
                    caption: "",
                    aspect: "16:9",
                  },
                  styles: { borderRadius: "20px", overflow: "hidden" },
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    };
  }

  if (preset === "three-cards") {
    const cardsGrid = v1WidgetToStudioNode({
      id: makeNodeId("grd"),
      type: "card-grid",
      content: {
        columns: 3,
        cards: [
          { badge: "01", title: "Strategy", description: "Positioning, buyer clarity, and conversion audit." },
          { badge: "02", title: "Execution", description: "High-speed Shopify, WordPress, or Next.js build." },
          { badge: "03", title: "Scale", description: "Klaviyo flows, technical SEO, and paid demand." },
        ],
      },
      style: {},
    });
    return {
      id: makeNodeId("sec"),
      type: "section",
      name: "Feature Cards Grid",
      content: {
        backgroundPreset: "white",
        maxWidth: "boxed",
        paddingY: "normal",
        borderBottom: true,
      },
      styles: {
        backgroundMode: "solid",
        backgroundColor: "#FFFFFF",
        textColor: "#252525",
      },
      children: [
        {
          id: makeNodeId("hdg"),
          type: "heading",
          name: "Section Title",
          content: {
            tag: "h2",
            eyebrow: "WHAT IS INCLUDED",
            text: "Connected deliverables.",
          },
          styles: { fontFamily: "display", fontSize: "3xl", fontWeight: "bold", marginBottom: 20 },
          children: [],
        },
        cardsGrid,
      ],
    };
  }

  return {
    id: makeNodeId("sec"),
    type: "section",
    name: "CTA Callout",
    content: {
      backgroundPreset: "white",
      maxWidth: "boxed",
      paddingY: "normal",
      borderBottom: false,
    },
    styles: { backgroundMode: "solid", backgroundColor: "#FFFFFF", textColor: "#252525" },
    children: [
      {
        id: makeNodeId("cta"),
        type: "cta-banner",
        name: "CTA Banner",
        content: {
          eyebrow: "Ready to scale?",
          heading: "Turn traffic into a predictable pipeline.",
          description: "Combine strategy, storefront design, and retention into one cohesive system.",
          buttonLabel: "Book Discovery",
          buttonHref: "/start-a-project",
        },
        styles: { paddingTop: 32, paddingRight: 32, paddingBottom: 32, paddingLeft: 32, borderRadius: "24px" },
        children: [],
      },
    ],
  };
}
