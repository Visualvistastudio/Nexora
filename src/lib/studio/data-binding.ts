import type {
  DynamicFieldBinding,
  StudioDocument,
  StudioNode,
} from "@/lib/studio/types";

export interface DynamicActiveRecord {
  contentType: string;
  id: string;
  slug?: string;
  title: string;
  fields: Record<string, string>;
}

/**
 * Converts any authoritative CMS or DynamicContentEntry record into a flat, uniform
 * dictionary of strings usable by widget data bindings and dynamic collection cards.
 */
export function recordToFlatFields(
  contentType: string,
  raw: Record<string, unknown>
): Record<string, string> {
  const str = (key: string, altKey?: string): string => {
    const val = raw[key] ?? (altKey ? raw[altKey] : undefined);
    if (val === null || val === undefined) return "";
    if (Array.isArray(val)) return val.map(String).join("\n• ");
    return String(val);
  };
  const listText = (key: string): string => {
    const val = raw[key];
    if (Array.isArray(val)) {
      return val.map((item) => `• ${String(item)}`).join("\n");
    }
    if (typeof val === "string" && val.trim().startsWith("[")) {
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => `• ${String(item)}`).join("\n");
        }
      } catch {
        // fallback below
      }
    }
    return str(key);
  };

  if (contentType === "projects") {
    return {
      title: str("name"),
      name: str("name"),
      slug: str("slug"),
      classification: str("classification"),
      clientName: str("clientName"),
      industry: str("industry"),
      platform: str("platform"),
      projectType: str("projectType"),
      shortDescription: str("shortDescription"),
      overview: str("overview"),
      challenge: str("challenge"),
      strategy: str("strategy"),
      implementation: str("implementation"),
      deliverables: listText("deliverables"),
      toolsUsed: listText("toolsUsed"),
      coverImage: str("coverImage") || "/images/work/velora-beauty.svg",
      heroImage: str("coverImage") || "/images/work/velora-beauty.svg",
      projectUrl: str("projectUrl") || `/work/${str("slug")}`,
      badge: `${str("classification") || "CONCEPT"} · ${str("industry")}`.trim(),
      ctaLabel: "View Case Study",
      ctaHref: `/work/${str("slug")}`,
    };
  }

  if (contentType === "services") {
    return {
      title: str("name"),
      name: str("name"),
      slug: str("slug"),
      category: str("category").replace(/_/g, " "),
      badge: str("category").replace(/_/g, " "),
      shortDescription: str("shortDescription"),
      fullDescription: str("fullDescription"),
      heroHeading: str("heroHeading") || str("name"),
      heroDescription: str("heroDescription") || str("shortDescription"),
      heroImage: str("heroImage") || "/images/work/velora-beauty.svg",
      benefits: listText("benefits"),
      deliverables: listText("deliverables"),
      targetAudience: listText("targetAudience"),
      problemsAddressed: listText("problemsAddressed"),
      ctaLabel: str("ctaLabel") || `Enquire About ${str("name")}`,
      ctaHref:
        str("ctaHref") ||
        `/start-a-project?service=${encodeURIComponent(str("name"))}`,
    };
  }

  if (contentType === "solutions") {
    return {
      title: str("name"),
      name: str("name"),
      slug: str("slug"),
      badge: str("badge") || str("audience"),
      shortDescription: str("shortDescription"),
      heroHeading: str("heroHeading") || str("name"),
      heroSubheading: str("heroSubheading"),
      heroDescription: str("heroDescription") || str("shortDescription"),
      heroImage: str("heroImage") || "/images/work/northstar-consulting.svg",
      deliverables: listText("deliverables"),
      ctaLabel: str("ctaLabel") || "Start a Project",
      ctaHref: str("ctaHref") || "/start-a-project",
    };
  }

  if (contentType === "articles") {
    return {
      title: str("title"),
      name: str("title"),
      slug: str("slug"),
      category: str("category"),
      badge: str("category"),
      author: str("author"),
      shortDescription: str("summary"),
      summary: str("summary"),
      content: str("content"),
      coverImage: str("coverImage") || "/images/work/aurelle-studio.svg",
      heroImage: str("coverImage") || "/images/work/aurelle-studio.svg",
      ctaTitle: str("ctaTitle") || "Ready to put this strategy into practice?",
      ctaDescription: str("ctaDescription"),
      ctaLabel: str("ctaLabel") || "Start a Project",
      ctaHref: str("ctaHref") || "/start-a-project",
    };
  }

  if (contentType === "testimonials") {
    return {
      title: str("customerName"),
      name: str("customerName"),
      company: str("company"),
      role: `${str("role")}${str("company") ? ` · ${str("company")}` : ""}`,
      badge: str("audienceSegment") || "VERIFIED REVIEW",
      shortDescription: str("quoteText"),
      quoteText: str("quoteText"),
      heroImage: str("profileImage"),
      coverImage: str("profileImage"),
      ctaLabel: "Client Stories",
      ctaHref: "/testimonials",
    };
  }

  if (contentType === "team") {
    return {
      title: str("name"),
      name: str("name"),
      jobTitle: str("jobTitle"),
      badge: str("category") || str("jobTitle"),
      shortDescription: str("biography"),
      biography: str("biography"),
      heroImage: str("profileImage"),
      coverImage: str("profileImage"),
      email: str("email"),
      ctaLabel: "Meet the Team",
      ctaHref: "/about",
    };
  }

  // Generic Custom DynamicContentEntry (`dataJson` flat fields)
  const dataObj =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : typeof raw.dataJson === "string"
      ? (() => {
          try {
            return JSON.parse(raw.dataJson) as Record<string, unknown>;
          } catch {
            return {};
          }
        })()
      : {};

  const flatData: Record<string, string> = {};
  for (const [k, v] of Object.entries(dataObj)) {
    flatData[k] = Array.isArray(v) ? v.map(String).join("\n• ") : String(v ?? "");
  }

  return {
    ...flatData,
    title: str("title") || str("name"),
    name: str("title") || str("name"),
    slug: str("slug"),
    badge: flatData.category || flatData.badge || contentType.toUpperCase(),
    shortDescription: str("summary") || flatData.description || "",
    summary: str("summary"),
    heroImage: str("featuredImage") || flatData.image || "",
    coverImage: str("featuredImage") || flatData.image || "",
    ctaLabel: flatData.ctaLabel || "View Entry",
    ctaHref: flatData.ctaHref || `/collections/${contentType}/${str("slug")}`,
  };
}

/** Resolves bound widget content properties dynamically against an active record or global site settings. */
export function resolveBoundNodeContent(
  node: StudioNode,
  activeRecord?: DynamicActiveRecord | null,
  siteFields?: Record<string, string>
): Record<string, unknown> {
  const base = node.content || {};
  const bindings = node.bindings;
  if (!bindings || Object.keys(bindings).length === 0) {
    return base;
  }

  const next = { ...base };
  for (const [targetProp, binding] of Object.entries(bindings)) {
    const b = binding as DynamicFieldBinding;
    if (!b || !b.field) continue;
    const val =
      b.source === "site"
        ? siteFields?.[b.field]
        : activeRecord?.fields?.[b.field];
    if (val !== undefined && val !== "") {
      next[targetProp] = val;
    } else if (b.fallback !== undefined && b.fallback !== "") {
      next[targetProp] = b.fallback;
    }
  }
  return next;
}

/** Generates Flexbox-powered default Dynamic Templates for each website template slot. */
export function buildDefaultDynamicTemplate(
  type: string
): StudioDocument {
  if (type === "SINGLE_PROJECT") {
    return {
      version: 2,
      root: [
        {
          id: "tpl-proj-hero",
          type: "section",
          name: "Project Dynamic Hero",
          content: { backgroundPreset: "black", maxWidth: "boxed", paddingY: "spacious", borderBottom: true },
          styles: { display: "flex", flexDirection: "column", gapCss: "24px", backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF" },
          children: [
            {
              id: "tpl-proj-row",
              type: "container",
              name: "Hero Split Flexbox",
              content: {},
              styles: { display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center", gapCss: "36px" },
              responsive: { mobile: { flexDirection: "column", gapCss: "24px" } },
              children: [
                {
                  id: "tpl-proj-col-l",
                  type: "container",
                  name: "Hero Content Column",
                  content: {},
                  styles: { display: "flex", flexDirection: "column", gapCss: "16px", flexGrow: 1, flexBasis: "0%" },
                  children: [
                    {
                      id: "tpl-proj-hdg",
                      type: "heading",
                      name: "Bound Project Title",
                      content: { tag: "h1", eyebrow: "PROJECT SHOWCASE", text: "Dynamic Project Title" },
                      bindings: {
                        eyebrow: { source: "record", field: "badge" },
                        text: { source: "record", field: "name" },
                      },
                      styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textColor: "#FFFFFF" },
                      children: [],
                    },
                    {
                      id: "tpl-proj-desc",
                      type: "text",
                      name: "Bound Short Summary",
                      content: { text: "Project summary binds automatically from each portfolio record." },
                      bindings: { text: { source: "record", field: "shortDescription" } },
                      styles: { fontSize: "lg", textColor: "#E5E7EB" },
                      children: [],
                    },
                    {
                      id: "tpl-proj-btn",
                      type: "button",
                      name: "Start Project CTA",
                      content: { label: "Discuss a Similar System", href: "/start-a-project", variant: "lime" },
                      styles: {},
                      children: [],
                    },
                  ],
                },
                {
                  id: "tpl-proj-col-r",
                  type: "container",
                  name: "Hero Visual Column",
                  content: {},
                  styles: { display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: "0%" },
                  children: [
                    {
                      id: "tpl-proj-img",
                      type: "image",
                      name: "Bound Featured Image",
                      content: { url: "/images/work/velora-beauty.svg", alt: "Project cover", aspect: "16:9", objectFit: "cover" },
                      bindings: { url: { source: "record", field: "coverImage" }, alt: { source: "record", field: "name" } },
                      styles: { borderRadius: "24px", overflow: "hidden" },
                      children: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "tpl-proj-body",
          type: "section",
          name: "Challenge & Strategy Breakdown",
          content: { backgroundPreset: "ivory", maxWidth: "boxed", paddingY: "normal", borderBottom: true },
          styles: { display: "flex", flexDirection: "column", gapCss: "24px", backgroundMode: "solid", backgroundColor: "#F7F5EF" },
          children: [
            {
              id: "tpl-proj-cards",
              type: "container",
              name: "Overview Flex Row",
              content: {},
              styles: { display: "flex", flexDirection: "row", alignItems: "stretch", gapCss: "24px", flexWrap: "wrap" },
              children: [
                {
                  id: "tpl-proj-c1",
                  type: "card",
                  name: "Challenge Card",
                  content: { equalHeight: true },
                  styles: { display: "flex", flexDirection: "column", gapCss: "12px", flexGrow: 1, flexBasis: "280px", paddingTop: 24, paddingRight: 24, paddingBottom: 24, paddingLeft: 24, backgroundMode: "solid", backgroundColor: "#FFFFFF", borderRadius: "20px" },
                  children: [
                    { id: "tpl-c1-h", type: "heading", name: "Challenge Header", content: { tag: "h3", eyebrow: "01", text: "The Challenge" }, styles: { fontFamily: "display", fontSize: "xl", fontWeight: "bold" }, children: [] },
                    { id: "tpl-c1-t", type: "text", name: "Bound Challenge", content: { text: "Challenge binds per project record." }, bindings: { text: { source: "record", field: "challenge" } }, styles: { fontSize: "sm" }, children: [] },
                  ],
                },
                {
                  id: "tpl-proj-c2",
                  type: "card",
                  name: "Strategy Card",
                  content: { equalHeight: true },
                  styles: { display: "flex", flexDirection: "column", gapCss: "12px", flexGrow: 1, flexBasis: "280px", paddingTop: 24, paddingRight: 24, paddingBottom: 24, paddingLeft: 24, backgroundMode: "solid", backgroundColor: "#FFFFFF", borderRadius: "20px" },
                  children: [
                    { id: "tpl-c2-h", type: "heading", name: "Strategy Header", content: { tag: "h3", eyebrow: "02", text: "Strategy & Execution" }, styles: { fontFamily: "display", fontSize: "xl", fontWeight: "bold" }, children: [] },
                    { id: "tpl-c2-t", type: "text", name: "Bound Strategy", content: { text: "Strategy binds per project record." }, bindings: { text: { source: "record", field: "strategy" } }, styles: { fontSize: "sm" }, children: [] },
                  ],
                },
                {
                  id: "tpl-proj-c3",
                  type: "card",
                  name: "Deliverables Card",
                  content: { equalHeight: true },
                  styles: { display: "flex", flexDirection: "column", gapCss: "12px", flexGrow: 1, flexBasis: "280px", paddingTop: 24, paddingRight: 24, paddingBottom: 24, paddingLeft: 24, backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF", borderRadius: "20px" },
                  children: [
                    { id: "tpl-c3-h", type: "heading", name: "Deliverables Header", content: { tag: "h3", eyebrow: "03", text: "Deliverables" }, styles: { fontFamily: "display", fontSize: "xl", fontWeight: "bold", textColor: "#D5F36A" }, children: [] },
                    { id: "tpl-c3-t", type: "text", name: "Bound Deliverables", content: { text: "Deliverables bind automatically." }, bindings: { text: { source: "record", field: "deliverables" } }, styles: { fontSize: "sm", textColor: "#FFFFFF" }, children: [] },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "tpl-proj-rel",
          type: "section",
          name: "Related Portfolio Collection",
          content: { backgroundPreset: "white", maxWidth: "boxed", paddingY: "normal", borderBottom: false },
          styles: { display: "flex", flexDirection: "column", gapCss: "20px", backgroundMode: "solid", backgroundColor: "#FFFFFF" },
          children: [
            { id: "tpl-rel-h", type: "heading", name: "More Work", content: { tag: "h2", eyebrow: "EXPLORE MORE", text: "Related Case Studies" }, styles: { fontFamily: "display", fontSize: "2xl", fontWeight: "bold" }, children: [] },
            { id: "tpl-rel-col", type: "dynamic-collection", name: "Portfolio Collection", content: { contentType: "projects", layout: "grid", columnsDesktop: 3, columnsTablet: 2, columnsMobile: 1, limit: 3, showImage: true, showBadge: true, showExcerpt: true, showCta: true, ctaLabel: "View Case Study" }, styles: {}, children: [] },
          ],
        },
      ],
    };
  }

  if (type === "SINGLE_SERVICE") {
    return {
      version: 2,
      root: [
        {
          id: "tpl-svc-hero",
          type: "section",
          name: "Service Dynamic Hero",
          content: { backgroundPreset: "black", maxWidth: "boxed", paddingY: "spacious", borderBottom: true },
          styles: { display: "flex", flexDirection: "column", gapCss: "20px", backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF" },
          children: [
            { id: "tpl-svc-h", type: "heading", name: "Bound Service Heading", content: { tag: "h1", eyebrow: "AGENCY CAPABILITY", text: "Dynamic Service Heading" }, bindings: { eyebrow: { source: "record", field: "category" }, text: { source: "record", field: "heroHeading" } }, styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textColor: "#FFFFFF" }, children: [] },
            { id: "tpl-svc-d", type: "text", name: "Bound Service Hero Copy", content: { text: "Service hero description binds directly to the active service record." }, bindings: { text: { source: "record", field: "heroDescription" } }, styles: { fontSize: "lg", textColor: "#E5E7EB", maxWidth: "740px" }, children: [] },
            { id: "tpl-svc-b", type: "button", name: "Bound Service CTA", content: { label: "Start a Project", href: "/start-a-project", variant: "lime" }, bindings: { label: { source: "record", field: "ctaLabel" }, href: { source: "record", field: "ctaHref" } }, styles: {}, children: [] },
          ],
        },
        {
          id: "tpl-svc-body",
          type: "section",
          name: "Overview & Deliverables",
          content: { backgroundPreset: "ivory", maxWidth: "boxed", paddingY: "normal", borderBottom: false },
          styles: { display: "flex", flexDirection: "column", gapCss: "24px", backgroundMode: "solid", backgroundColor: "#F7F5EF" },
          children: [
            {
              id: "tpl-svc-row",
              type: "container",
              name: "Details Two-Column Row",
              content: {},
              styles: { display: "flex", flexDirection: "row", gapCss: "32px", flexWrap: "wrap" },
              children: [
                {
                  id: "tpl-svc-full",
                  type: "card",
                  name: "Full Description Card",
                  content: {},
                  styles: { flexGrow: 2, flexBasis: "340px", paddingTop: 28, paddingRight: 28, paddingBottom: 28, paddingLeft: 28, backgroundMode: "solid", backgroundColor: "#FFFFFF", borderRadius: "20px", gapCss: "12px" },
                  children: [
                    { id: "tpl-svc-fh", type: "heading", name: "About This Capability", content: { tag: "h2", eyebrow: "SCOPE", text: "What We Build" }, styles: { fontFamily: "display", fontSize: "2xl", fontWeight: "bold" }, children: [] },
                    { id: "tpl-svc-ft", type: "text", name: "Bound Full Description", content: { text: "Full description binds live from the Service CMS record." }, bindings: { text: { source: "record", field: "fullDescription" } }, styles: { fontSize: "base" }, children: [] },
                  ],
                },
                {
                  id: "tpl-svc-del",
                  type: "card",
                  name: "Benefits & Deliverables Card",
                  content: {},
                  styles: { flexGrow: 1, flexBasis: "260px", paddingTop: 28, paddingRight: 28, paddingBottom: 28, paddingLeft: 28, backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF", borderRadius: "20px", gapCss: "12px" },
                  children: [
                    { id: "tpl-svc-dh", type: "heading", name: "Deliverables Header", content: { tag: "h3", eyebrow: "INCLUDED", text: "Key Deliverables" }, styles: { fontFamily: "display", fontSize: "xl", fontWeight: "bold", textColor: "#D5F36A" }, children: [] },
                    { id: "tpl-svc-dt", type: "text", name: "Bound Deliverables", content: { text: "Deliverables list binds dynamically." }, bindings: { text: { source: "record", field: "deliverables" } }, styles: { fontSize: "sm", textColor: "#FFFFFF" }, children: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
  }

  if (type === "SINGLE_POST") {
    return {
      version: 2,
      root: [
        {
          id: "tpl-post-hero",
          type: "section",
          name: "Article Dynamic Header",
          content: { backgroundPreset: "black", maxWidth: "narrow", paddingY: "normal", borderBottom: true },
          styles: { display: "flex", flexDirection: "column", gapCss: "16px", backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF" },
          children: [
            { id: "tpl-post-h", type: "heading", name: "Bound Post Title", content: { tag: "h1", eyebrow: "INSIGHTS", text: "Article Headline" }, bindings: { eyebrow: { source: "record", field: "category" }, text: { source: "record", field: "title" } }, styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textColor: "#FFFFFF" }, children: [] },
            { id: "tpl-post-s", type: "text", name: "Bound Excerpt", content: { text: "Article summary excerpt." }, bindings: { text: { source: "record", field: "summary" } }, styles: { fontSize: "lg", textColor: "#E5E7EB" }, children: [] },
          ],
        },
        {
          id: "tpl-post-body",
          type: "section",
          name: "Article Content Section",
          content: { backgroundPreset: "white", maxWidth: "narrow", paddingY: "normal", borderBottom: false },
          styles: { display: "flex", flexDirection: "column", gapCss: "24px", backgroundMode: "solid", backgroundColor: "#FFFFFF" },
          children: [
            { id: "tpl-post-img", type: "image", name: "Bound Cover Image", content: { url: "/images/work/aurelle-studio.svg", alt: "Article cover", aspect: "16:9", objectFit: "cover" }, bindings: { url: { source: "record", field: "coverImage" }, alt: { source: "record", field: "title" } }, styles: { borderRadius: "20px", overflow: "hidden" }, children: [] },
            { id: "tpl-post-txt", type: "text", name: "Bound Article Content", content: { text: "Full article body binds from CMS record." }, bindings: { text: { source: "record", field: "content" } }, styles: { fontSize: "base" }, children: [] },
            { id: "tpl-post-cta", type: "cta-banner", name: "Post CTA Banner", content: { eyebrow: "NEXT STEP", heading: "Turn insights into measurable conversion.", description: "Speak directly with Nexora about implementing these systems.", buttonLabel: "Start a Project", buttonHref: "/start-a-project" }, styles: { borderRadius: "24px" }, children: [] },
          ],
        },
      ],
    };
  }

  if (type === "ERROR_404") {
    return {
      version: 2,
      root: [
        {
          id: "tpl-404-sec",
          type: "section",
          name: "Global 404 Hero",
          content: { backgroundPreset: "black", maxWidth: "narrow", paddingY: "spacious", borderBottom: false },
          styles: { display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gapCss: "20px", minHeight: "70vh", backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF" },
          children: [
            { id: "tpl-404-h", type: "heading", name: "404 Heading", content: { tag: "h1", eyebrow: "404 • PAGE NOT FOUND", text: "This page could not be found." }, styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textAlign: "center", textColor: "#FFFFFF" }, children: [] },
            { id: "tpl-404-t", type: "text", name: "404 Copy", content: { text: "Explore our solutions, agency capabilities, or start a conversation with our team." }, styles: { fontSize: "base", textAlign: "center", textColor: "#E5E7EB", maxWidth: "560px" }, children: [] },
            {
              id: "tpl-404-row",
              type: "container",
              name: "404 Action Buttons",
              content: {},
              styles: { display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", flexWrap: "wrap", gapCss: "12px" },
              children: [
                { id: "tpl-404-b1", type: "button", name: "Back Home", content: { label: "Back to Home", href: "/", variant: "lime" }, styles: {}, children: [] },
                { id: "tpl-404-b2", type: "button", name: "Explore Services", content: { label: "Explore Services", href: "/services", variant: "outline-light" }, styles: {}, children: [] },
              ],
            },
          ],
        },
      ],
    };
  }

  // Generic CUSTOM_SINGLE / SINGLE_SOLUTION / ARCHIVE default template
  return {
    version: 2,
    root: [
      {
        id: "tpl-gen-sec",
        type: "section",
        name: "Dynamic Template Hero",
        content: { backgroundPreset: "black", maxWidth: "boxed", paddingY: "spacious", borderBottom: true },
        styles: { display: "flex", flexDirection: "column", gapCss: "20px", backgroundMode: "solid", backgroundColor: "#000000", textColor: "#FFFFFF" },
        children: [
          { id: "tpl-gen-h", type: "heading", name: "Bound Title", content: { tag: "h1", eyebrow: "DYNAMIC RECORD", text: "Entry Title" }, bindings: { eyebrow: { source: "record", field: "badge" }, text: { source: "record", field: "title" } }, styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textColor: "#FFFFFF" }, children: [] },
          { id: "tpl-gen-d", type: "text", name: "Bound Summary", content: { text: "Summary binds dynamically from the content record." }, bindings: { text: { source: "record", field: "shortDescription" } }, styles: { fontSize: "lg", textColor: "#E5E7EB", maxWidth: "740px" }, children: [] },
          { id: "tpl-gen-b", type: "button", name: "Bound CTA", content: { label: "Start a Project", href: "/start-a-project", variant: "lime" }, bindings: { label: { source: "record", field: "ctaLabel" }, href: { source: "record", field: "ctaHref" } }, styles: {}, children: [] },
        ],
      },
      {
        id: "tpl-gen-body",
        type: "section",
        name: "Template Content & Image",
        content: { backgroundPreset: "ivory", maxWidth: "boxed", paddingY: "normal", borderBottom: false },
        styles: { display: "flex", flexDirection: "column", gapCss: "24px", backgroundMode: "solid", backgroundColor: "#F7F5EF" },
        children: [
          { id: "tpl-gen-img", type: "image", name: "Bound Featured Media", content: { url: "/images/work/velora-beauty.svg", alt: "Featured image", aspect: "16:9", objectFit: "cover" }, bindings: { url: { source: "record", field: "heroImage" }, alt: { source: "record", field: "title" } }, styles: { borderRadius: "24px", overflow: "hidden" }, children: [] },
        ],
      },
    ],
  };
}
