import { prisma } from "@/lib/prisma";
import { parseJson, parseStringArray } from "@/lib/json";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SOLUTIONS,
  DEFAULT_PROJECTS,
  DEFAULT_ARTICLES,
  DEFAULT_LEAD_MAGNETS,
  DEFAULT_FAQS,
} from "@/lib/default-data";
import { ensureDatabaseSeededIfEmpty } from "@/lib/seed-runtime";
import {
  parseBuilderSections,
  type ParsedCmsPage,
} from "@/lib/page-builder";
import {
  parseStudioDocumentJson,
  resolveStudioDocument,
} from "@/lib/studio/convert";
import type { StudioDocument } from "@/lib/studio/types";
import { recordToFlatFields } from "@/lib/studio/data-binding";
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  DEFAULT_PRIMARY_MENU_ITEMS,
  matchesThemeConditions,
} from "@/lib/studio/theme-defaults";
import { getActivePluginRuntimeData } from "@/lib/plugins-sdk/service";
import type {
  BuilderComponentRecord,
  FooterConfig,
  HeaderConfig,
  NavMenuItem,
  ThemeCondition,
} from "@/lib/studio/theme-types";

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
  iconName?: string;
  ctaLabel?: string;
  ctaHref?: string;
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
  updatedAt?: string;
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
  clientName?: string;
  industry: string;
  audienceSegment: "ECOMMERCE" | "BUSINESS";
  platform: string;
  projectType: string;
  projectUrl?: string;
  shortDescription: string;
  overview: string;
  challenge: string;
  objectives: string[];
  strategy: string;
  implementation: string;
  deliverables: string[];
  toolsUsed?: string[];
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
  updatedAt?: string;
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

async function withSafeDb<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!process.env.DATABASE_URL) {
    return fallback;
  }
  try {
    await ensureDatabaseSeededIfEmpty();
    return await fn();
  } catch {
    return fallback;
  }
}

export async function getSiteSettings(): Promise<ParsedSiteSettings> {
  return withSafeDb(async () => {
    const row = await prisma.siteSettings.findUnique({
      where: { id: "global" },
    });
    if (!row) return DEFAULT_SITE_SETTINGS;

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
  }, DEFAULT_SITE_SETTINGS);
}

function mapService(
  row: NonNullable<Awaited<ReturnType<typeof prisma.service.findFirst>>>
): ParsedService {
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
    iconName: row.iconName,
    ctaLabel: row.ctaLabel,
    ctaHref: row.ctaHref,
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
    updatedAt: row.updatedAt?.toISOString?.() || undefined,
  };
}

export async function getPublishedServices(): Promise<ParsedService[]> {
  return withSafeDb(async () => {
    const rows = await prisma.service.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });
    return rows.length > 0 ? rows.map(mapService) : DEFAULT_SERVICES;
  }, DEFAULT_SERVICES);
}

export async function getServiceBySlug(
  slug: string
): Promise<ParsedService | null> {
  return withSafeDb(
    async () => {
      const row = await prisma.service.findFirst({
        where: { slug, status: "PUBLISHED" },
      });
      if (row) return mapService(row);
      return DEFAULT_SERVICES.find((s) => s.slug === slug) || null;
    },
    DEFAULT_SERVICES.find((s) => s.slug === slug) || null
  );
}

function mapSolution(
  row: NonNullable<Awaited<ReturnType<typeof prisma.solution.findFirst>>>
): ParsedSolution {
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
  return withSafeDb(async () => {
    const rows = await prisma.solution.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ displayOrder: "asc" }],
    });
    return rows.length > 0 ? rows.map(mapSolution) : DEFAULT_SOLUTIONS;
  }, DEFAULT_SOLUTIONS);
}

export async function getSolutionBySlug(
  slug: string
): Promise<ParsedSolution | null> {
  return withSafeDb(
    async () => {
      const row = await prisma.solution.findFirst({
        where: { slug, status: "PUBLISHED" },
      });
      if (row) return mapSolution(row);
      return DEFAULT_SOLUTIONS.find((s) => s.slug === slug) || null;
    },
    DEFAULT_SOLUTIONS.find((s) => s.slug === slug) || null
  );
}

function mapProject(
  row: NonNullable<Awaited<ReturnType<typeof prisma.project.findFirst>>>
): ParsedProject {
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
    classification:
      (row.classification as ParsedProject["classification"]) || "CONCEPT",
    clientName: row.clientName,
    industry: row.industry,
    audienceSegment:
      (row.audienceSegment as ParsedProject["audienceSegment"]) || "ECOMMERCE",
    platform: row.platform,
    projectType: row.projectType,
    projectUrl: row.projectUrl,
    shortDescription: row.shortDescription,
    overview: row.overview,
    challenge: row.challenge,
    objectives: parseStringArray(row.objectives),
    strategy: row.strategy,
    implementation: row.implementation,
    deliverables: parseStringArray(row.deliverables),
    toolsUsed: parseStringArray(row.toolsUsed),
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
    updatedAt: row.updatedAt?.toISOString?.() || undefined,
  };
}

export async function getPublishedProjects(
  featuredOnly = false
): Promise<ParsedProject[]> {
  const fallback = featuredOnly
    ? DEFAULT_PROJECTS.filter((p) => p.featured)
    : DEFAULT_PROJECTS;

  return withSafeDb(async () => {
    const rows = await prisma.project.findMany({
      where: {
        status: "PUBLISHED",
        ...(featuredOnly ? { featured: true } : {}),
      },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });
    return rows.length > 0 ? rows.map(mapProject) : fallback;
  }, fallback);
}

export async function getProjectBySlug(
  slug: string
): Promise<ParsedProject | null> {
  return withSafeDb(
    async () => {
      const row = await prisma.project.findFirst({
        where: { slug, status: "PUBLISHED" },
      });
      if (row) return mapProject(row);
      return DEFAULT_PROJECTS.find((p) => p.slug === slug) || null;
    },
    DEFAULT_PROJECTS.find((p) => p.slug === slug) || null
  );
}

export async function getPublishedTestimonials(options?: {
  featuredOnly?: boolean;
  projectId?: string;
}) {
  return withSafeDb(async () => {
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
      orderBy: [
        { featured: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
    });

    return rows.map((row) => ({
      ...row,
      serviceCategories: parseStringArray(row.serviceCategories),
    }));
  }, []);
}

export async function getPublishedMetrics(options?: {
  category?: string;
  projectId?: string;
}) {
  return withSafeDb(async () => {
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
  }, []);
}

export async function getPublishedTeamMembers() {
  return withSafeDb(async () => {
    const rows = await prisma.teamMember.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((row) => ({
      ...row,
      socialLinks: parseJson<{
        linkedin?: string;
        x?: string;
        website?: string;
      }>(row.socialLinks, {}),
    }));
  }, []);
}

export async function getPublishedArticles() {
  return withSafeDb(async () => {
    const now = new Date();
    const rows = await prisma.article.findMany({
      where: {
        OR: [
          { status: "PUBLISHED" },
          { status: "SCHEDULED", publishedAt: { lte: now } },
        ],
      },
      orderBy: [
        { featured: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
    });
    if (rows.length === 0) return DEFAULT_ARTICLES;
    return rows.map((row) => ({
      ...row,
      relatedArticleSlugs: parseStringArray(row.relatedArticleSlugs),
    }));
  }, DEFAULT_ARTICLES);
}

export async function getArticleBySlug(slug: string) {
  const fallback = DEFAULT_ARTICLES.find((a) => a.slug === slug) || null;
  return withSafeDb(async () => {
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
    if (!row) return fallback;
    return {
      ...row,
      relatedArticleSlugs: parseStringArray(row.relatedArticleSlugs),
    };
  }, fallback);
}

export async function getPublishedLeadMagnets() {
  return withSafeDb(async () => {
    const rows = await prisma.leadMagnet.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ createdAt: "asc" }],
    });
    if (rows.length === 0) return DEFAULT_LEAD_MAGNETS;
    return rows.map((row) => ({
      ...row,
      checklistItems: parseJson<
        Array<{ sectionTitle: string; items: string[] }>
      >(row.checklistItems, []),
    }));
  }, DEFAULT_LEAD_MAGNETS);
}

export async function getPublishedFaqs(placement?: string) {
  const fallback = placement
    ? DEFAULT_FAQS.filter((f) => f.placements.includes(placement))
    : DEFAULT_FAQS;

  return withSafeDb(async () => {
    const rows = await prisma.faqItem.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });
    if (rows.length === 0) return fallback;
    const mapped = rows.map((row) => ({
      ...row,
      placements: parseStringArray(row.placements),
    }));
    if (!placement) return mapped;
    return mapped.filter((faq) => faq.placements.includes(placement));
  }, fallback);
}

export async function getPublishedCmsPageBySlug(
  slug: string
): Promise<ParsedCmsPage | null> {
  return withSafeDb(async () => {
    const row = await prisma.cmsPage.findFirst({
      where: { slug, status: "PUBLISHED" },
    });
    if (!row) return null;
    const document = resolveStudioDocument({
      publishedDocumentJson: row.publishedDocumentJson,
      draftDocumentJson: row.draftDocumentJson,
      elementsJson: row.elementsJson,
      preferPublished: true,
    });
    if (row.pageCss) {
      document.pageSettings = {
        ...(document.pageSettings || {}),
        pageCss: row.pageCss,
      };
    }
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      routePath: row.routePath,
      pageType: row.pageType === "SYSTEM" ? "SYSTEM" : "CUSTOM",
      renderMode:
        row.renderMode === "BUILDER_FULL"
          ? "BUILDER_FULL"
          : row.renderMode === "BUILDER_APPEND"
          ? "BUILDER_APPEND"
          : "DEFAULT",
      schemaVersion: row.schemaVersion,
      sections: parseBuilderSections(row.elementsJson),
      document,
      pageCss: row.pageCss,
      headerTemplateId: row.headerTemplateId,
      footerTemplateId: row.footerTemplateId,
      pageRole: row.pageRole,
      contentTypeKey: row.contentTypeKey,
      showInNav: row.showInNav,
      status: row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
    };
  }, null);
}

/** Loads the unpublished draft StudioDocument by slug (authenticated admin preview only). */
export async function getCmsPageDraftBySlug(
  slug: string
): Promise<ParsedCmsPage | null> {
  return withSafeDb(async () => {
    const row = await prisma.cmsPage.findUnique({ where: { slug } });
    if (!row) return null;
    const document = resolveStudioDocument({
      draftDocumentJson: row.draftDocumentJson,
      publishedDocumentJson: row.publishedDocumentJson,
      elementsJson: row.elementsJson,
      preferPublished: false,
    });
    if (row.pageCss) {
      document.pageSettings = {
        ...(document.pageSettings || {}),
        pageCss: row.pageCss,
      };
    }
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      routePath: row.routePath,
      pageType: row.pageType === "SYSTEM" ? "SYSTEM" : "CUSTOM",
      renderMode:
        row.renderMode === "BUILDER_FULL"
          ? "BUILDER_FULL"
          : row.renderMode === "BUILDER_APPEND"
          ? "BUILDER_APPEND"
          : "DEFAULT",
      schemaVersion: row.schemaVersion,
      sections: parseBuilderSections(row.elementsJson),
      document,
      pageCss: row.pageCss,
      headerTemplateId: row.headerTemplateId,
      footerTemplateId: row.footerTemplateId,
      pageRole: row.pageRole,
      contentTypeKey: row.contentTypeKey,
      showInNav: row.showInNav,
      status: row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
    };
  }, null);
}

export async function getPublishedCustomCmsPages(): Promise<ParsedCmsPage[]> {
  return withSafeDb(async () => {
    const rows = await prisma.cmsPage.findMany({
      where: { pageType: "CUSTOM", status: "PUBLISHED" },
      orderBy: [{ createdAt: "desc" }],
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      routePath: row.routePath,
      pageType: "CUSTOM",
      renderMode: "BUILDER_FULL",
      sections: parseBuilderSections(row.elementsJson),
      showInNav: row.showInNav,
      status: "PUBLISHED",
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
    }));
  }, []);
}

export async function getPublishedBuilderComponentsMap(): Promise<
  Record<string, BuilderComponentRecord>
> {
  return withSafeDb(async () => {
    const rows = await prisma.builderComponent.findMany({
      where: { status: "PUBLISHED" },
    });
    const map: Record<string, BuilderComponentRecord> = {};
    for (const row of rows) {
      map[row.id] = {
        id: row.id,
        name: row.name,
        slug: row.slug,
        category: row.category,
        description: row.description,
        masterNode: parseJson(row.masterNodeJson, {
          id: "fallback",
          type: "card",
          name: row.name,
          content: {},
          styles: {},
          children: [],
        }),
        exposedProps: parseJson(row.exposedPropsJson, []),
        variants: parseJson(row.variantsJson, []),
        status: row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      };
    }
    return map;
  }, {});
}

export async function getPublishedDynamicContentTypes() {
  return withSafeDb(async () => {
    const rows = await prisma.dynamicContentType.findMany({
      orderBy: [{ singularName: "asc" }],
    });
    return rows.map((row) => ({
      ...row,
      fields: parseJson<
        Array<{
          key: string;
          label: string;
          type: string;
          required?: boolean;
          options?: string[];
        }>
      >(row.fieldsSchemaJson, []),
    }));
  }, []);
}

export async function getPublishedDynamicEntries(typeKey: string) {
  return withSafeDb(async () => {
    const rows = await prisma.dynamicContentEntry.findMany({
      where: { typeKey, status: "PUBLISHED" },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });
    return rows.map((row) => ({
      ...row,
      data: parseJson<Record<string, unknown>>(row.dataJson, {}),
      document:
        row.useCustomLayout && row.publishedDocumentJson
          ? parseStudioDocumentJson(row.publishedDocumentJson)
          : null,
    }));
  }, []);
}

export async function getDynamicEntryBySlug(typeKey: string, slug: string) {
  return withSafeDb(async () => {
    const row = await prisma.dynamicContentEntry.findFirst({
      where: { typeKey, slug, status: "PUBLISHED" },
    });
    if (!row) return null;
    return {
      ...row,
      data: parseJson<Record<string, unknown>>(row.dataJson, {}),
      document:
        row.useCustomLayout && row.publishedDocumentJson
          ? parseStudioDocumentJson(row.publishedDocumentJson)
          : null,
    };
  }, null);
}

/**
 * Resolves whether an individual CMS record (service/project/article/solution) uses
 * a custom per-record Studio layout OR shares a published Dynamic Template.
 */
export async function getPublishedDynamicVisualForRecord(params: {
  contentType: string;
  recordId: string;
  templateType: string;
  pathname: string;
}): Promise<{
  mode: "CUSTOM_RECORD" | "SHARED_TEMPLATE" | "DEFAULT_CODE";
  document: StudioDocument | null;
  templateId: string;
  templateName: string;
}> {
  return withSafeDb(
    async () => {
      const override = await prisma.contentRecordLayout.findUnique({
        where: {
          contentType_recordId: {
            contentType: params.contentType,
            recordId: params.recordId,
          },
        },
      });

      if (override && override.useCustomLayout && override.publishedDocumentJson) {
        const parsed = parseStudioDocumentJson(override.publishedDocumentJson);
        if (parsed && parsed.root.length > 0) {
          if (override.pageCss) {
            parsed.pageSettings = {
              ...(parsed.pageSettings || {}),
              pageCss: override.pageCss,
            };
          }
          return {
            mode: "CUSTOM_RECORD",
            document: parsed,
            templateId: override.templateId || "",
            templateName: "Custom Record Studio Layout",
          };
        }
      }

      const tplCandidates = await prisma.builderTemplate.findMany({
        where: { type: params.templateType, status: "PUBLISHED" },
        orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
      });

      const explicitTpl = override?.templateId
        ? tplCandidates.find((t) => t.id === override.templateId)
        : undefined;
      const matchedTpl =
        explicitTpl ||
        tplCandidates.find((t) =>
          matchesThemeConditions(
            parseJson<ThemeCondition[]>(t.conditionsJson, []),
            params.pathname,
            t.isDefault
          )
        ) ||
        tplCandidates.find((t) => t.isDefault);

      if (matchedTpl) {
        const tplDoc = parseStudioDocumentJson(matchedTpl.publishedConfigJson);
        if (tplDoc && tplDoc.root.length > 0) {
          return {
            mode: "SHARED_TEMPLATE",
            document: tplDoc,
            templateId: matchedTpl.id,
            templateName: matchedTpl.name,
          };
        }
      }

      return {
        mode: "DEFAULT_CODE",
        document: null,
        templateId: matchedTpl?.id || "",
        templateName: matchedTpl?.name || "",
      };
    },
    { mode: "DEFAULT_CODE", document: null, templateId: "", templateName: "" }
  );
}

export async function getPublishedSpecialTemplate(
  type: "ERROR_404" | "ARCHIVE" | "BANNER",
  pathname = "/"
): Promise<{ id: string; name: string; document: StudioDocument } | null> {
  return withSafeDb(async () => {
    const candidates = await prisma.builderTemplate.findMany({
      where: { type, status: "PUBLISHED" },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    });
    const matched =
      candidates.find((t) =>
        matchesThemeConditions(
          parseJson<ThemeCondition[]>(t.conditionsJson, []),
          pathname,
          t.isDefault
        )
      ) || candidates.find((t) => t.isDefault);

    if (!matched) return null;
    const doc = parseStudioDocumentJson(matched.publishedConfigJson);
    if (!doc || doc.root.length === 0) return null;
    return { id: matched.id, name: matched.name, document: doc };
  }, null);
}

export async function getPublishedThemeChrome(
  pathname = "/",
  explicitHeaderId?: string,
  explicitFooterId?: string
): Promise<{
  header: HeaderConfig;
  footer: FooterConfig;
  menusBySlug: Record<string, NavMenuItem[]>;
  headerMeta: { id: string; name: string; isGlobal: boolean };
  footerMeta: { id: string; name: string; isGlobal: boolean };
}> {
  const defaultMenus = { "primary-navigation": DEFAULT_PRIMARY_MENU_ITEMS };
  return withSafeDb(async () => {
    const [templates, menus] = await Promise.all([
      prisma.builderTemplate.findMany({
        where: { status: "PUBLISHED" },
        orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
      }),
      prisma.navMenu.findMany(),
    ]);

    const menusBySlug: Record<string, NavMenuItem[]> = { ...defaultMenus };
    for (const m of menus) {
      menusBySlug[m.slug] = parseJson<NavMenuItem[]>(m.itemsJson, []);
    }

    const headerCandidates = templates.filter((t) => t.type === "HEADER");
    const matchedHeader =
      (explicitHeaderId
        ? headerCandidates.find((t) => t.id === explicitHeaderId)
        : undefined) ||
      headerCandidates.find((t) =>
        matchesThemeConditions(
          parseJson<ThemeCondition[]>(t.conditionsJson, []),
          pathname,
          t.isDefault
        )
      ) ||
      headerCandidates.find((t) => t.isDefault);

    const footerCandidates = templates.filter((t) => t.type === "FOOTER");
    const matchedFooter =
      (explicitFooterId
        ? footerCandidates.find((t) => t.id === explicitFooterId)
        : undefined) ||
      footerCandidates.find((t) =>
        matchesThemeConditions(
          parseJson<ThemeCondition[]>(t.conditionsJson, []),
          pathname,
          t.isDefault
        )
      ) ||
      footerCandidates.find((t) => t.isDefault);

    const header: HeaderConfig = matchedHeader
      ? {
          ...DEFAULT_HEADER_CONFIG,
          ...parseJson<Partial<HeaderConfig>>(
            matchedHeader.publishedConfigJson,
            {}
          ),
        }
      : DEFAULT_HEADER_CONFIG;

    const footer: FooterConfig = matchedFooter
      ? {
          ...DEFAULT_FOOTER_CONFIG,
          ...parseJson<Partial<FooterConfig>>(
            matchedFooter.publishedConfigJson,
            {}
          ),
        }
      : DEFAULT_FOOTER_CONFIG;

    return {
      header,
      footer,
      menusBySlug,
      headerMeta: {
        id: matchedHeader?.id || "",
        name: matchedHeader?.name || "Primary Website Header",
        isGlobal: Boolean(!explicitHeaderId && (matchedHeader?.isDefault ?? true)),
      },
      footerMeta: {
        id: matchedFooter?.id || "",
        name: matchedFooter?.name || "Primary Website Footer",
        isGlobal: Boolean(!explicitFooterId && (matchedFooter?.isDefault ?? true)),
      },
    };
  }, {
    header: DEFAULT_HEADER_CONFIG,
    footer: DEFAULT_FOOTER_CONFIG,
    menusBySlug: defaultMenus,
    headerMeta: { id: "", name: "Primary Website Header", isGlobal: true },
    footerMeta: { id: "", name: "Primary Website Footer", isGlobal: true },
  });
}

export async function getElementorLiveContext(options?: {
  activeRecord?: {
    contentType: string;
    id: string;
    slug?: string;
    title: string;
    raw: Record<string, unknown>;
  } | null;
}) {
  const [
    settings,
    services,
    projects,
    solutions,
    articles,
    testimonials,
    teamMembers,
    componentsMap,
    customTypes,
    pluginRuntime,
  ] = await Promise.all([
    getSiteSettings(),
    getPublishedServices(),
    getPublishedProjects(false),
    getPublishedSolutions(),
    getPublishedArticles(),
    getPublishedTestimonials(),
    getPublishedTeamMembers(),
    getPublishedBuilderComponentsMap(),
    getPublishedDynamicContentTypes(),
    getActivePluginRuntimeData(),
  ]);

  const customEntriesByType: Record<
    string,
    Array<{
      id: string;
      slug: string;
      title: string;
      summary: string;
      featuredImage?: string;
      data?: Record<string, unknown>;
    }>
  > = {};
  if (customTypes.length > 0 && process.env.DATABASE_URL) {
    const entries = await Promise.all(
      customTypes.map((ct) => getPublishedDynamicEntries(ct.key))
    );
    customTypes.forEach((ct, idx) => {
      customEntriesByType[ct.key] = (entries[idx] || []).map((e) => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        summary: e.summary,
        featuredImage: e.featuredImage,
        data: e.data,
      }));
    });
  }

  return {
    budgetOptions: settings.budgetOptions,
    timelineOptions: settings.timelineOptions,
    notificationEmail: settings.notificationEmail,
    componentsMap,
    siteFields: {
      agencyName: settings.agencyName,
      tagline: settings.tagline,
      heroHeadline: settings.heroHeadline,
      heroSubheadline: settings.heroSubheadline,
      contactEmail: settings.contactEmail,
      contactPhone: settings.contactPhone,
      footerDescription: settings.footerDescription,
    },
    activeRecord: options?.activeRecord
      ? {
          contentType: options.activeRecord.contentType,
          id: options.activeRecord.id,
          slug: options.activeRecord.slug,
          title: options.activeRecord.title,
          fields: recordToFlatFields(
            options.activeRecord.contentType,
            options.activeRecord.raw
          ),
        }
      : null,
    services: services.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      category: s.category,
      shortDescription: s.shortDescription,
      heroImage: s.heroImage,
    })),
    projects: projects.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      classification: p.classification,
      industry: p.industry,
      platform: p.platform,
      shortDescription: p.shortDescription,
      coverImage: p.coverImage,
    })),
    solutions: solutions.map((sol) => ({
      id: sol.id,
      slug: sol.slug,
      name: sol.name,
      audience: sol.audience,
      badge: sol.badge,
      shortDescription: sol.shortDescription,
      heroImage: sol.heroImage,
    })),
    articles: articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      category: a.category,
      author: a.author,
      summary: a.summary,
      coverImage: a.coverImage,
    })),
    testimonials: testimonials.map((t) => ({
      id: t.id,
      customerName: t.customerName,
      company: t.company,
      role: t.role,
      quoteText: t.quoteText,
      profileImage: t.profileImage,
      audienceSegment: t.audienceSegment,
    })),
    teamMembers: teamMembers.map((tm) => ({
      id: tm.id,
      name: tm.name,
      jobTitle: tm.jobTitle,
      category: tm.category,
      biography: tm.biography,
      profileImage: tm.profileImage,
    })),
    customEntriesByType,
    pluginRuntime,
  };
}

export const DEFAULT_PUBLIC_DESIGN_TOKENS = {
  colors: {
    brandBlack: "#000000",
    brandCharcoal: "#252525",
    brandLime: "#D5F36A",
    brandPeach: "#E7A17B",
    brandIvory: "#F7F5EF",
    surfaceWhite: "#FFFFFF",
  },
  typography: {
    displayFont: "Archivo",
    bodyFont: "Instrument Sans",
    accentFont: "Caveat",
    baseSizePx: 16,
    headingWeight: "700",
  },
  buttons: {
    borderRadiusPx: 9999,
    paddingX: 24,
    paddingY: 12,
  },
  radii: {
    cardRadiusPx: 20,
    inputRadiusPx: 12,
  },
  spacing: {
    containerMaxWidthPx: 1280,
    sectionPaddingYPx: 80,
  },
  customCss: "",
  customJs: "",
};

export async function getPublishedGlobalDesignTokens() {
  return withSafeDb(async () => {
    const row = await prisma.globalDesignToken.findUnique({
      where: { id: "global" },
    });
    if (!row) return DEFAULT_PUBLIC_DESIGN_TOKENS;
    return {
      colors: {
        ...DEFAULT_PUBLIC_DESIGN_TOKENS.colors,
        ...parseJson<Record<string, string>>(row.colorsJson, {}),
      },
      typography: {
        ...DEFAULT_PUBLIC_DESIGN_TOKENS.typography,
        ...parseJson<Record<string, unknown>>(row.typographyJson, {}),
      },
      buttons: {
        ...DEFAULT_PUBLIC_DESIGN_TOKENS.buttons,
        ...parseJson<Record<string, unknown>>(row.buttonsJson, {}),
      },
      radii: {
        ...DEFAULT_PUBLIC_DESIGN_TOKENS.radii,
        ...parseJson<Record<string, unknown>>(row.radiiJson, {}),
      },
      spacing: {
        ...DEFAULT_PUBLIC_DESIGN_TOKENS.spacing,
        ...parseJson<Record<string, unknown>>(row.spacingJson, {}),
      },
      customCss: row.customCss || "",
      customJs: row.customJs || "",
    };
  }, DEFAULT_PUBLIC_DESIGN_TOKENS);
}

export async function getPublishedBuilderPopups() {
  return withSafeDb(async () => {
    const rows = await prisma.builderPopup.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ updatedAt: "desc" }],
    });
    return rows.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      pageCss: p.pageCss,
      document: parseStudioDocumentJson(p.documentJson),
      trigger: parseJson<{
        type: "delay" | "scroll" | "exit-intent" | "click";
        delaySeconds?: number;
        scrollPercent?: number;
        clickSelector?: string;
        showOncePerSession?: boolean;
      }>(p.triggerJson, { type: "delay", delaySeconds: 6, showOncePerSession: true }),
      conditions: parseJson<ThemeCondition[]>(p.conditionsJson, []),
    }));
  }, []);
}
