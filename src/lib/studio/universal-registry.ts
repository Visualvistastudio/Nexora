export type ContentEditabilityMode =
  | "BOTH"
  | "STUDIO_BUILDER"
  | "STANDARD_EDITOR"
  | "SYSTEM_PROTECTED";

export interface ContentFieldDefinition {
  key: string;
  label: string;
  type: "text" | "textarea" | "image" | "url" | "boolean" | "select" | "list";
  bindableAs: Array<"text" | "image" | "url" | "list">;
  required?: boolean;
  options?: string[];
}

export interface RegisteredContentType {
  key:
    | "services"
    | "projects"
    | "solutions"
    | "testimonials"
    | "team"
    | "articles"
    | "lead-magnets"
    | "faqs"
    | "metrics"
    | string;
  singularName: string;
  pluralName: string;
  description: string;
  adminResource?: string;
  routePrefix: string | null;
  archiveRoute: string | null;
  templateType:
    | "SINGLE_SERVICE"
    | "SINGLE_PROJECT"
    | "SINGLE_SOLUTION"
    | "SINGLE_POST"
    | "CUSTOM_SINGLE"
    | null;
  supportsVisualBuilder: boolean;
  supportsStandardEditor: boolean;
  isSystem: boolean;
  fields: ContentFieldDefinition[];
}

export const BUILT_IN_CONTENT_TYPES: RegisteredContentType[] = [
  {
    key: "services",
    singularName: "Service",
    pluralName: "Services",
    description: "Agency capabilities, benefits, deliverables, process steps & dynamic single pages",
    adminResource: "services",
    routePrefix: "/services",
    archiveRoute: "/services",
    templateType: "SINGLE_SERVICE",
    supportsVisualBuilder: true,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "name", label: "Service Title", type: "text", bindableAs: ["text"], required: true },
      { key: "category", label: "Category", type: "text", bindableAs: ["text"] },
      { key: "shortDescription", label: "Short Description", type: "textarea", bindableAs: ["text"], required: true },
      { key: "fullDescription", label: "Full Description", type: "textarea", bindableAs: ["text"] },
      { key: "heroHeading", label: "Hero Heading", type: "text", bindableAs: ["text"] },
      { key: "heroDescription", label: "Hero Description", type: "textarea", bindableAs: ["text"] },
      { key: "heroImage", label: "Featured Image", type: "image", bindableAs: ["image"] },
      { key: "benefits", label: "Service Benefits", type: "list", bindableAs: ["list", "text"] },
      { key: "deliverables", label: "Key Deliverables", type: "list", bindableAs: ["list", "text"] },
      { key: "ctaLabel", label: "CTA Button Text", type: "text", bindableAs: ["text"] },
      { key: "ctaHref", label: "CTA Link URL", type: "url", bindableAs: ["url"] },
    ],
  },
  {
    key: "projects",
    singularName: "Portfolio Project",
    pluralName: "Portfolio Projects",
    description: "Case studies, client/concept classifications, galleries & dynamic single showcase pages",
    adminResource: "projects",
    routePrefix: "/work",
    archiveRoute: "/work",
    templateType: "SINGLE_PROJECT",
    supportsVisualBuilder: true,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "name", label: "Project Title", type: "text", bindableAs: ["text"], required: true },
      { key: "clientName", label: "Client / Brand Name", type: "text", bindableAs: ["text"] },
      { key: "classification", label: "Classification", type: "text", bindableAs: ["text"] },
      { key: "industry", label: "Industry / Category", type: "text", bindableAs: ["text"] },
      { key: "platform", label: "Platform / Architecture", type: "text", bindableAs: ["text"] },
      { key: "shortDescription", label: "Short Description", type: "textarea", bindableAs: ["text"], required: true },
      { key: "overview", label: "Project Overview", type: "textarea", bindableAs: ["text"] },
      { key: "challenge", label: "Challenge", type: "textarea", bindableAs: ["text"] },
      { key: "strategy", label: "Solution & Strategy", type: "textarea", bindableAs: ["text"] },
      { key: "coverImage", label: "Featured Image", type: "image", bindableAs: ["image"] },
      { key: "projectUrl", label: "Live Project URL", type: "url", bindableAs: ["url"] },
      { key: "deliverables", label: "Services / Deliverables", type: "list", bindableAs: ["list", "text"] },
      { key: "toolsUsed", label: "Tools Used", type: "list", bindableAs: ["list", "text"] },
    ],
  },
  {
    key: "solutions",
    singularName: "Solution Pathway",
    pluralName: "Solutions",
    description: "Audience growth solutions (E-commerce Growth, Business Growth)",
    adminResource: "solutions",
    routePrefix: "/solutions",
    archiveRoute: "/solutions",
    templateType: "SINGLE_SOLUTION",
    supportsVisualBuilder: true,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "name", label: "Solution Name", type: "text", bindableAs: ["text"], required: true },
      { key: "badge", label: "Badge", type: "text", bindableAs: ["text"] },
      { key: "shortDescription", label: "Short Description", type: "textarea", bindableAs: ["text"] },
      { key: "heroHeading", label: "Hero Heading", type: "text", bindableAs: ["text"] },
      { key: "heroDescription", label: "Hero Description", type: "textarea", bindableAs: ["text"] },
      { key: "heroImage", label: "Featured Image", type: "image", bindableAs: ["image"] },
      { key: "ctaLabel", label: "CTA Text", type: "text", bindableAs: ["text"] },
      { key: "ctaHref", label: "CTA URL", type: "url", bindableAs: ["url"] },
    ],
  },
  {
    key: "articles",
    singularName: "Blog Post",
    pluralName: "Blog Posts & Insights",
    description: "Editorial insights, guides, categories & tags",
    adminResource: "articles",
    routePrefix: "/insights",
    archiveRoute: "/insights",
    templateType: "SINGLE_POST",
    supportsVisualBuilder: true,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "title", label: "Post Title", type: "text", bindableAs: ["text"], required: true },
      { key: "summary", label: "Excerpt", type: "textarea", bindableAs: ["text"] },
      { key: "content", label: "Post Content", type: "textarea", bindableAs: ["text"] },
      { key: "coverImage", label: "Featured Image", type: "image", bindableAs: ["image"] },
      { key: "author", label: "Author", type: "text", bindableAs: ["text"] },
      { key: "category", label: "Category", type: "text", bindableAs: ["text"] },
      { key: "tags", label: "Tags", type: "list", bindableAs: ["list", "text"] },
      { key: "ctaLabel", label: "CTA Label", type: "text", bindableAs: ["text"] },
      { key: "ctaHref", label: "CTA URL", type: "url", bindableAs: ["url"] },
    ],
  },
  {
    key: "testimonials",
    singularName: "Testimonial",
    pluralName: "Testimonials",
    description: "Verified & permissioned client quotes (protected approval workflow)",
    adminResource: "testimonials",
    routePrefix: null,
    archiveRoute: "/testimonials",
    templateType: null,
    supportsVisualBuilder: true,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "customerName", label: "Client Name", type: "text", bindableAs: ["text"], required: true },
      { key: "company", label: "Company", type: "text", bindableAs: ["text"] },
      { key: "role", label: "Client Role", type: "text", bindableAs: ["text"] },
      { key: "quoteText", label: "Testimonial Quote", type: "textarea", bindableAs: ["text"] },
      { key: "profileImage", label: "Client Image", type: "image", bindableAs: ["image"] },
      { key: "companyLogo", label: "Company Logo", type: "image", bindableAs: ["image"] },
    ],
  },
  {
    key: "team",
    singularName: "Team Member",
    pluralName: "Team Members",
    description: "Agency leadership & specialist profiles shown on About and collections",
    adminResource: "team",
    routePrefix: null,
    archiveRoute: "/about",
    templateType: null,
    supportsVisualBuilder: true,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "name", label: "Full Name", type: "text", bindableAs: ["text"], required: true },
      { key: "jobTitle", label: "Position", type: "text", bindableAs: ["text"] },
      { key: "biography", label: "Biography", type: "textarea", bindableAs: ["text"] },
      { key: "profileImage", label: "Profile Image", type: "image", bindableAs: ["image"] },
      { key: "email", label: "Public Email", type: "text", bindableAs: ["text"] },
    ],
  },
  {
    key: "faqs",
    singularName: "FAQ Item",
    pluralName: "FAQs",
    description: "Structured question/answer items embedded via FAQ widgets & placements",
    adminResource: "faqs",
    routePrefix: null,
    archiveRoute: "/",
    templateType: null,
    supportsVisualBuilder: false,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "question", label: "Question", type: "text", bindableAs: ["text"], required: true },
      { key: "answer", label: "Answer", type: "textarea", bindableAs: ["text"] },
      { key: "category", label: "Category", type: "text", bindableAs: ["text"] },
    ],
  },
  {
    key: "lead-magnets",
    singularName: "Lead Magnet",
    pluralName: "Lead Magnets",
    description: "Interactive downloadable checklists & conversion assets",
    adminResource: "lead-magnets",
    routePrefix: null,
    archiveRoute: "/insights",
    templateType: null,
    supportsVisualBuilder: false,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "title", label: "Title", type: "text", bindableAs: ["text"] },
      { key: "shortDescription", label: "Summary", type: "textarea", bindableAs: ["text"] },
    ],
  },
  {
    key: "metrics",
    singularName: "Metric Benchmark",
    pluralName: "Metrics",
    description: "Evidence-backed statistics (requires baseline & evidence verification)",
    adminResource: "metrics",
    routePrefix: null,
    archiveRoute: "/",
    templateType: null,
    supportsVisualBuilder: false,
    supportsStandardEditor: true,
    isSystem: true,
    fields: [
      { key: "name", label: "Metric Name", type: "text", bindableAs: ["text"] },
      { key: "value", label: "Value", type: "text", bindableAs: ["text"] },
    ],
  },
];

export interface RouteInventoryEntry {
  routePattern: string;
  slug: string;
  title: string;
  kind:
    | "STATIC_PAGE"
    | "DYNAMIC_SINGLE"
    | "DYNAMIC_ARCHIVE"
    | "SEARCH"
    | "ERROR_404"
    | "CUSTOM_PAGE"
    | "SYSTEM_PROTECTED";
  contentTypeKey: string | null;
  templateType: string | null;
  editability: ContentEditabilityMode;
  renderingComponent: string;
  notes: string;
}

export const WEBSITE_ROUTE_INVENTORY: RouteInventoryEntry[] = [
  {
    routePattern: "/",
    slug: "home",
    title: "Home",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/page.tsx -> SystemPageWrapper",
    notes: "Hero, benchmarks, services & portfolio showcase managed by Studio Builder & Site Settings.",
  },
  {
    routePattern: "/about",
    slug: "about",
    title: "About",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/about/page.tsx -> SystemPageWrapper",
    notes: "Agency story, values, disciplines & Team Members managed via Studio Builder & Team CMS.",
  },
  {
    routePattern: "/services",
    slug: "services",
    title: "Services Overview",
    kind: "DYNAMIC_ARCHIVE",
    contentTypeKey: "services",
    templateType: "ARCHIVE",
    editability: "BOTH",
    renderingComponent: "src/app/services/page.tsx -> SystemPageWrapper",
    notes: "Supports full Studio page override and dynamic service catalog rendering.",
  },
  {
    routePattern: "/services/[slug]",
    slug: "service-single",
    title: "Individual Service Page",
    kind: "DYNAMIC_SINGLE",
    contentTypeKey: "services",
    templateType: "SINGLE_SERVICE",
    editability: "BOTH",
    renderingComponent: "src/app/services/[slug]/page.tsx",
    notes: "Supports shared SINGLE_SERVICE template, per-service Studio override, and Standard Form editing.",
  },
  {
    routePattern: "/solutions",
    slug: "solutions",
    title: "Solutions Hub",
    kind: "STATIC_PAGE",
    contentTypeKey: "solutions",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/solutions/page.tsx -> SystemPageWrapper",
    notes: "Growth pathways overview managed in Studio Builder.",
  },
  {
    routePattern: "/solutions/ecommerce-growth",
    slug: "solutions-ecommerce-growth",
    title: "E-commerce Growth Solution",
    kind: "DYNAMIC_SINGLE",
    contentTypeKey: "solutions",
    templateType: "SINGLE_SOLUTION",
    editability: "BOTH",
    renderingComponent: "src/app/solutions/ecommerce-growth/page.tsx -> SystemPageWrapper",
    notes: "Backed by Solutions CMS record + SINGLE_SOLUTION template / page builder override.",
  },
  {
    routePattern: "/solutions/business-growth",
    slug: "solutions-business-growth",
    title: "Business Growth Solution",
    kind: "DYNAMIC_SINGLE",
    contentTypeKey: "solutions",
    templateType: "SINGLE_SOLUTION",
    editability: "BOTH",
    renderingComponent: "src/app/solutions/business-growth/page.tsx -> SystemPageWrapper",
    notes: "Backed by Solutions CMS record + SINGLE_SOLUTION template / page builder override.",
  },
  {
    routePattern: "/work",
    slug: "work",
    title: "Portfolio Archive",
    kind: "DYNAMIC_ARCHIVE",
    contentTypeKey: "projects",
    templateType: "ARCHIVE",
    editability: "BOTH",
    renderingComponent: "src/app/work/page.tsx -> SystemPageWrapper",
    notes: "Portfolio archive with classification/industry filtering & editable Studio layout.",
  },
  {
    routePattern: "/work/[slug]",
    slug: "work-single",
    title: "Individual Portfolio / Case Study",
    kind: "DYNAMIC_SINGLE",
    contentTypeKey: "projects",
    templateType: "SINGLE_PROJECT",
    editability: "BOTH",
    renderingComponent: "src/app/work/[slug]/page.tsx",
    notes: "Supports shared SINGLE_PROJECT template, per-project Studio override & Standard CMS form.",
  },
  {
    routePattern: "/testimonials",
    slug: "testimonials",
    title: "Testimonials Page",
    kind: "STATIC_PAGE",
    contentTypeKey: "testimonials",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/testimonials/page.tsx -> SystemPageWrapper",
    notes: "Testimonials directory & editable Studio page layout.",
  },
  {
    routePattern: "/insights",
    slug: "insights",
    title: "Blog & Insights Archive",
    kind: "DYNAMIC_ARCHIVE",
    contentTypeKey: "articles",
    templateType: "ARCHIVE",
    editability: "BOTH",
    renderingComponent: "src/app/insights/page.tsx -> SystemPageWrapper",
    notes: "Supports category filtering, search & Studio page / archive builder.",
  },
  {
    routePattern: "/insights/[slug]",
    slug: "article-single",
    title: "Individual Blog Post",
    kind: "DYNAMIC_SINGLE",
    contentTypeKey: "articles",
    templateType: "SINGLE_POST",
    editability: "BOTH",
    renderingComponent: "src/app/insights/[slug]/page.tsx",
    notes: "Supports shared SINGLE_POST template, per-post Studio override & Standard Article Editor.",
  },
  {
    routePattern: "/contact",
    slug: "contact",
    title: "Contact Page",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "STUDIO_BUILDER",
    renderingComponent: "src/app/contact/page.tsx -> SystemPageWrapper",
    notes: "Studio-editable layout with interactive enquiry wizard & agency contact details.",
  },
  {
    routePattern: "/start-a-project",
    slug: "start-a-project",
    title: "Start a Project Wizard",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "STUDIO_BUILDER",
    renderingComponent: "src/app/start-a-project/page.tsx -> SystemPageWrapper",
    notes: "Guided 6-step discovery flow wrapped for Studio Builder customization.",
  },
  {
    routePattern: "/privacy-policy",
    slug: "privacy-policy",
    title: "Privacy Policy",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/privacy-policy/page.tsx -> SystemPageWrapper",
    notes: "Editable via Studio Builder or Site Settings legal copy.",
  },
  {
    routePattern: "/terms-and-conditions",
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/terms-and-conditions/page.tsx -> SystemPageWrapper",
    notes: "Editable via Studio Builder or Site Settings legal copy.",
  },
  {
    routePattern: "/cookie-policy",
    slug: "cookie-policy",
    title: "Cookie Policy",
    kind: "STATIC_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "BOTH",
    renderingComponent: "src/app/cookie-policy/page.tsx -> SystemPageWrapper",
    notes: "Editable via Studio Builder or Site Settings legal copy.",
  },
  {
    routePattern: "/search",
    slug: "search",
    title: "Site Search & Category Results",
    kind: "SEARCH",
    contentTypeKey: "page",
    templateType: "ARCHIVE",
    editability: "BOTH",
    renderingComponent: "src/app/search/page.tsx",
    notes: "Cross-site search across pages, projects, services, insights, and custom content types.",
  },
  {
    routePattern: "/collections/[typeKey] & /[slug]",
    slug: "dynamic-collections",
    title: "Custom Content Archives & Entries",
    kind: "DYNAMIC_SINGLE",
    contentTypeKey: "custom",
    templateType: "CUSTOM_SINGLE",
    editability: "BOTH",
    renderingComponent: "src/app/collections/[typeKey]/page.tsx & [slug]/page.tsx",
    notes: "Dynamic rendering for admin-created Custom Content Types via Dynamic Templates.",
  },
  {
    routePattern: "/404 (Not Found)",
    slug: "error-404",
    title: "Global 404 Error Template",
    kind: "ERROR_404",
    contentTypeKey: "template",
    templateType: "ERROR_404",
    editability: "STUDIO_BUILDER",
    renderingComponent: "src/app/not-found.tsx",
    notes: "Controlled dynamically via Studio Theme Builder ERROR_404 template with safe fallback.",
  },
  {
    routePattern: "/[slug]",
    slug: "custom-pages",
    title: "Custom Landing Pages",
    kind: "CUSTOM_PAGE",
    contentTypeKey: "page",
    templateType: null,
    editability: "STUDIO_BUILDER",
    renderingComponent: "src/app/[slug]/page.tsx -> StudioPageRenderer",
    notes: "Arbitrary administrator-created landing pages with Flexbox & responsive editing.",
  },
  {
    routePattern: "/admin/*, /preview/*, /api/*",
    slug: "system-admin",
    title: "Admin, Auth, Preview & API Endpoints",
    kind: "SYSTEM_PROTECTED",
    contentTypeKey: null,
    templateType: null,
    editability: "SYSTEM_PROTECTED",
    renderingComponent: "src/app/admin/*, src/app/api/*",
    notes: "Intentionally protected security boundaries, RBAC auth, and SMTP/DB endpoints.",
  },
];

export function getRegisteredContentType(
  key: string
): RegisteredContentType | undefined {
  return BUILT_IN_CONTENT_TYPES.find((t) => t.key === key);
}
