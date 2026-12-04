import { prisma } from "@/lib/prisma";
import { parseJson, parseStringArray } from "@/lib/json";

export interface ParsedService {
  id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  heroHeading: string;
  heroDescription: string;
  heroImage: string;
  targetAudience: string[];
  problemsAddressed: string[];
  methodology: Array<{ title: string; description: string }>;
  deliverables: string[];
  benefits: string[];
  process: Array<{ step: string; title: string; description: string }>;
  faqs: Array<{ question: string; answer: string }>;
  relatedProjectSlugs: string[];
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
  status: string;
}

export interface ParsedSolution {
  id: string;
  name: string;
  slug: string;
  audience: string;
  badge: string;
  shortDescription: string;
  heroHeading: string;
  heroSubheading: string;
  heroDescription: string;
  heroImage: string;
  mainChallenges: Array<{ title: string; description: string }>;
  methodology: Array<{ title: string; description: string }>;
  packages: Array<{ name: string; summary: string; components: string[] }>;
  includedServiceSlugs: string[];
  deliverables: string[];
  faqs: Array<{ question: string; answer: string }>;
  ctaLabel: string;
  ctaHref: string;
  seoTitle: string;
  seoDescription: string;
  displayOrder: number;
  status: string;
}

export interface ParsedProject {
  id: string;
  name: string;
  slug: string;
  classification: "CLIENT" | "INTERNAL" | "CONCEPT";
  industry: string;
  audienceSegment: "ECOMMERCE" | "BUSINESS";
  platform: string;
  projectType: string;
  shortDescription: string;
  overview: string;
  challenge: string;
  objectives: string[];
  strategy: string;
  implementation: string;
  deliverables: string[];
  coverImage: string;
  gallery: Array<{ url: string; caption: string; alt: string }>;
  beforeAfter: {
    beforeLabel: string;
    beforeSummary: string;
    afterLabel: string;
    afterSummary: string;
  } | null;
  outcomes: string[];
  relatedServiceSlugs: string[];
  featured: boolean;
  displayOrder: number;
  status: string;
  seoTitle: string;
  seoDescription: string;
}

export interface ParsedSiteSettings {
  agencyName: string;
  tagline: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  contactEmail: string;
  notificationEmail: string;
  contactPhone: string;
  businessAddress: string;
  footerDescription: string;
  socialLinks: { linkedin?: string; instagram?: string; x?: string };
  budgetOptions: string[];
  timelineOptions: string[];
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  aboutStoryContent: string;
  privacyPolicyContent: string;
  termsContent: string;
  cookiePolicyContent: string;
}

export async function getSiteSettings(): Promise<ParsedSiteSettings> {
  const row = await prisma.siteSettings.findUnique({
    where: { id: "global" },
  });

  if (!row) {
    return {
      agencyName: "Nexora",
      tagline: "Digital Growth & Creative Agency",
      heroEyebrow: "DIGITAL GROWTH & CREATIVE AGENCY",
      heroHeadline: "We build the digital systems that help businesses grow.",
      heroSubheadline:
        "From high-converting e-commerce stores to powerful lead generation systems, we help businesses turn digital opportunities into measurable growth.",
      primaryCtaLabel: "Let's Build Your Growth System",
      secondaryCtaLabel: "View Our Work",
      announcementEnabled: false,
      announcementText: "",
      announcementHref: "",
      contactEmail: "stackcodesign@gmail.com",
      notificationEmail: "stackcodesign@gmail.com",
      contactPhone: "",
      businessAddress: "",
      footerDescription:
        "Nexora helps e-commerce brands and ambitious businesses attract more customers, convert more opportunities, and grow revenue through strategic design, technology, and digital marketing.",
      socialLinks: {},
      budgetOptions: [
        "Exploring scope — requesting guidance",
        "Starter engagement (single system or audit)",
        "Core growth build (website or storefront)",
        "Connected multi-channel growth system",
      ],
      timelineOptions: [
        "Priority / immediate start",
        "Within 2–4 weeks",
        "Within 1–2 months",
        "Flexible / planning ahead",
      ],
      defaultSeoTitle: "Nexora | Digital Growth & Creative Agency",
      defaultSeoDescription:
        "We help e-commerce brands and ambitious businesses attract more customers, convert more opportunities, and grow revenue through strategic design, technology, and digital marketing.",
      aboutStoryContent: "",
      privacyPolicyContent: "",
      termsContent: "",
      cookiePolicyContent: "",
    };
  }

  return {
    agencyName: row.agencyName,
    tagline: row.tagline,
    heroEyebrow: row.heroEyebrow,
    heroHeadline: row.heroHeadline,
    heroSubheadline: row.heroSubheadline,
    primaryCtaLabel: row.primaryCtaLabel,
    secondaryCtaLabel: row.secondaryCtaLabel,
    announcementEnabled: row.announcementEnabled,
    announcementText: row.announcementText,
    announcementHref: row.announcementHref,
    contactEmail: row.contactEmail,
    notificationEmail: row.notificationEmail,
    contactPhone: row.contactPhone,
    businessAddress: row.businessAddress,
    footerDescription: row.footerDescription,
    socialLinks: parseJson(row.socialLinks, {}),
    budgetOptions: parseStringArray(row.budgetOptions),
    timelineOptions: parseStringArray(row.timelineOptions),
    defaultSeoTitle: row.defaultSeoTitle,
    defaultSeoDescription: row.defaultSeoDescription,
    aboutStoryContent: row.aboutStoryContent,
    privacyPolicyContent: row.privacyPolicyContent,
    termsContent: row.termsContent,
    cookiePolicyContent: row.cookiePolicyContent,
  };
}

function mapService(row: NonNullable<Awaited<ReturnType<typeof prisma.service.findFirst>>>): ParsedService {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    shortDescription: row.shortDescription,
    fullDescription: row.fullDescription,
    heroHeading: row.heroHeading,
    heroDescription: row.heroDescription,
    heroImage: row.heroImage,
    targetAudience: parseStringArray(row.targetAudience),
    problemsAddressed: parseStringArray(row.problemsAddressed),
    methodology: parseJson(row.methodology, []),
    deliverables: parseStringArray(row.deliverables),
    benefits: parseStringArray(row.benefits),
    process: parseJson(row.process, []),
    faqs: parseJson(row.faqs, []),
    relatedProjectSlugs: parseStringArray(row.relatedProjectSlugs),
    displayOrder: row.displayOrder,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    status: row.status,
  };
}

export async function getPublishedServices(): Promise<ParsedService[]> {
  const rows = await prisma.service.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(mapService);
}

export async function getServiceBySlug(slug: string): Promise<ParsedService | null> {
  const row = await prisma.service.findFirst({
    where: { slug, status: "PUBLISHED" },
  });
  return row ? mapService(row) : null;
}

function mapSolution(row: NonNullable<Awaited<ReturnType<typeof prisma.solution.findFirst>>>): ParsedSolution {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    audience: row.audience,
    badge: row.badge,
    shortDescription: row.shortDescription,
    heroHeading: row.heroHeading,
    heroSubheading: row.heroSubheading,
    heroDescription: row.heroDescription,
    heroImage: row.heroImage,
    mainChallenges: parseJson(row.mainChallenges, []),
    methodology: parseJson(row.methodology, []),
    packages: parseJson(row.packages, []),
    includedServiceSlugs: parseStringArray(row.includedServiceSlugs),
    deliverables: parseStringArray(row.deliverables),
    faqs: parseJson(row.faqs, []),
    ctaLabel: row.ctaLabel,
    ctaHref: row.ctaHref,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    displayOrder: row.displayOrder,
    status: row.status,
  };
}

export async function getPublishedSolutions(): Promise<ParsedSolution[]> {
  const rows = await prisma.solution.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ displayOrder: "asc" }],
  });
  return rows.map(mapSolution);
}

export async function getSolutionBySlug(slug: string): Promise<ParsedSolution | null> {
  const row = await prisma.solution.findFirst({
    where: { slug, status: "PUBLISHED" },
  });
  return row ? mapSolution(row) : null;
}

function mapProject(row: NonNullable<Awaited<ReturnType<typeof prisma.project.findFirst>>>): ParsedProject {
  const parsedBeforeAfter = parseJson<{
    beforeLabel?: string;
    beforeSummary?: string;
    afterLabel?: string;
    afterSummary?: string;
  } | null>(row.beforeAfter, null);

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    classification: (row.classification as ParsedProject["classification"]) || "CONCEPT",
    industry: row.industry,
    audienceSegment: (row.audienceSegment as ParsedProject["audienceSegment"]) || "ECOMMERCE",
    platform: row.platform,
    projectType: row.projectType,
    shortDescription: row.shortDescription,
    overview: row.overview,
    challenge: row.challenge,
    objectives: parseStringArray(row.objectives),
    strategy: row.strategy,
    implementation: row.implementation,
    deliverables: parseStringArray(row.deliverables),
    coverImage: row.coverImage,
    gallery: parseJson(row.gallery, []),
    beforeAfter:
      parsedBeforeAfter && parsedBeforeAfter.beforeLabel
        ? {
            beforeLabel: parsedBeforeAfter.beforeLabel,
            beforeSummary: parsedBeforeAfter.beforeSummary || "",
            afterLabel: parsedBeforeAfter.afterLabel || "",
            afterSummary: parsedBeforeAfter.afterSummary || "",
          }
        : null,
    outcomes: parseStringArray(row.outcomes),
    relatedServiceSlugs: parseStringArray(row.relatedServiceSlugs),
    featured: row.featured,
    displayOrder: row.displayOrder,
    status: row.status,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
  };
}

export async function getPublishedProjects(featuredOnly = false): Promise<ParsedProject[]> {
  const rows = await prisma.project.findMany({
    where: {
      status: "PUBLISHED",
      ...(featuredOnly ? { featured: true } : {}),
    },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });
  return rows.map(mapProject);
}

export async function getProjectBySlug(slug: string): Promise<ParsedProject | null> {
  const row = await prisma.project.findFirst({
    where: { slug, status: "PUBLISHED" },
  });
  return row ? mapProject(row) : null;
}

export async function getPublishedTestimonials(options?: {
  featuredOnly?: boolean;
  projectId?: string;
}) {
  const rows = await prisma.testimonial.findMany({
    where: {
      status: "PUBLISHED",
      permissionConfirmed: true,
      approvalStatus: "APPROVED",
      ...(options?.featuredOnly ? { featured: true } : {}),
      ...(options?.projectId ? { relatedProjectId: options.projectId } : {}),
    },
    include: {
      relatedProject: {
        select: { id: true, name: true, slug: true, classification: true },
      },
    },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
  });

  return rows.map((row) => ({
    ...row,
    serviceCategories: parseStringArray(row.serviceCategories),
  }));
}

export async function getPublishedMetrics(options?: {
  category?: string;
  projectId?: string;
}) {
  return prisma.metric.findMany({
    where: {
      status: "PUBLISHED",
      permissionConfirmed: true,
      evidenceReference: { not: "" },
      ...(options?.category ? { category: options.category } : {}),
      ...(options?.projectId ? { projectId: options.projectId } : {}),
    },
    include: {
      project: {
        select: { id: true, name: true, slug: true, classification: true },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });
}

export async function getPublishedTeamMembers() {
  const rows = await prisma.teamMember.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    socialLinks: parseJson<{ linkedin?: string; x?: string; website?: string }>(
      row.socialLinks,
      {}
    ),
  }));
}

export async function getPublishedArticles() {
  const now = new Date();
  const rows = await prisma.article.findMany({
    where: {
      OR: [
        { status: "PUBLISHED" },
        { status: "SCHEDULED", publishedAt: { lte: now } },
      ],
    },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
  });
  return rows.map((row) => ({
    ...row,
    relatedArticleSlugs: parseStringArray(row.relatedArticleSlugs),
  }));
}

export async function getArticleBySlug(slug: string) {
  const now = new Date();
  const row = await prisma.article.findFirst({
    where: {
      slug,
      OR: [
        { status: "PUBLISHED" },
        { status: "SCHEDULED", publishedAt: { lte: now } },
      ],
    },
  });
  if (!row) return null;
  return {
    ...row,
    relatedArticleSlugs: parseStringArray(row.relatedArticleSlugs),
  };
}

export async function getPublishedLeadMagnets() {
  const rows = await prisma.leadMagnet.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ createdAt: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    checklistItems: parseJson<Array<{ sectionTitle: string; items: string[] }>>(
      row.checklistItems,
      []
    ),
  }));
}

export async function getPublishedFaqs(placement?: string) {
  const rows = await prisma.faqItem.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
  const mapped = rows.map((row) => ({
    ...row,
    placements: parseStringArray(row.placements),
  }));
  if (!placement) return mapped;
  return mapped.filter((faq) => faq.placements.includes(placement));
}
