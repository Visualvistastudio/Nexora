import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SOLUTIONS,
  DEFAULT_PROJECTS,
  DEFAULT_ARTICLES,
  DEFAULT_LEAD_MAGNETS,
  DEFAULT_FAQS,
} from "@/lib/default-data";
import {
  SYSTEM_PAGE_DEFINITIONS,
  createStarterSectionsForSystemPage,
} from "@/lib/page-builder";
import { createFullStudioDocumentForSystemPage } from "@/lib/studio/system-templates";
import { BUILT_IN_PLUGINS } from "@/lib/plugins";
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  DEFAULT_PRIMARY_MENU_ITEMS,
} from "@/lib/studio/theme-defaults";
import { createStudioNode } from "@/lib/studio/registry";
import { extractExposedPropsFromNode } from "@/lib/studio/components-runtime";
import { buildDefaultDynamicTemplate } from "@/lib/studio/data-binding";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

let seedPromise: Promise<void> | null = null;

export async function seedDatabaseRecords(): Promise<void> {
  const adminEmail = (
    process.env.ADMIN_EMAIL || "stackcodesign@gmail.com"
  ).toLowerCase();
  const adminPassword =
    process.env.ADMIN_PASSWORD || "nexora-admin-change-me";

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "Nexora Admin",
      passwordHash: hashPassword(adminPassword),
      role: "OWNER",
      isActive: true,
    },
  });

  await prisma.siteSettings.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      agencyName: DEFAULT_SITE_SETTINGS.agencyName,
      tagline: DEFAULT_SITE_SETTINGS.tagline,
      heroEyebrow: DEFAULT_SITE_SETTINGS.heroEyebrow,
      heroHeadline: DEFAULT_SITE_SETTINGS.heroHeadline,
      heroSubheadline: DEFAULT_SITE_SETTINGS.heroSubheadline,
      primaryCtaLabel: DEFAULT_SITE_SETTINGS.primaryCtaLabel,
      secondaryCtaLabel: DEFAULT_SITE_SETTINGS.secondaryCtaLabel,
      announcementEnabled: DEFAULT_SITE_SETTINGS.announcementEnabled,
      announcementText: DEFAULT_SITE_SETTINGS.announcementText,
      announcementHref: DEFAULT_SITE_SETTINGS.announcementHref,
      contactEmail: DEFAULT_SITE_SETTINGS.contactEmail,
      notificationEmail: DEFAULT_SITE_SETTINGS.notificationEmail,
      contactPhone: DEFAULT_SITE_SETTINGS.contactPhone,
      businessAddress: DEFAULT_SITE_SETTINGS.businessAddress,
      footerDescription: DEFAULT_SITE_SETTINGS.footerDescription,
      socialLinks: JSON.stringify(DEFAULT_SITE_SETTINGS.socialLinks),
      budgetOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.budgetOptions),
      timelineOptions: JSON.stringify(DEFAULT_SITE_SETTINGS.timelineOptions),
      defaultSeoTitle: DEFAULT_SITE_SETTINGS.defaultSeoTitle,
      defaultSeoDescription: DEFAULT_SITE_SETTINGS.defaultSeoDescription,
      aboutStoryContent: DEFAULT_SITE_SETTINGS.aboutStoryContent,
      privacyPolicyContent: DEFAULT_SITE_SETTINGS.privacyPolicyContent,
      termsContent: DEFAULT_SITE_SETTINGS.termsContent,
      cookiePolicyContent: DEFAULT_SITE_SETTINGS.cookiePolicyContent,
    },
  });

  for (const svc of DEFAULT_SERVICES) {
    await prisma.service.upsert({
      where: { slug: svc.slug },
      update: {},
      create: {
        name: svc.name,
        slug: svc.slug,
        category: svc.category,
        shortDescription: svc.shortDescription,
        fullDescription: svc.fullDescription,
        heroHeading: svc.heroHeading,
        heroDescription: svc.heroDescription,
        heroImage: svc.heroImage,
        targetAudience: JSON.stringify(svc.targetAudience),
        problemsAddressed: JSON.stringify(svc.problemsAddressed),
        methodology: JSON.stringify(svc.methodology),
        deliverables: JSON.stringify(svc.deliverables),
        benefits: JSON.stringify(svc.benefits),
        process: JSON.stringify(svc.process),
        faqs: JSON.stringify(svc.faqs),
        relatedProjectSlugs: JSON.stringify(svc.relatedProjectSlugs),
        displayOrder: svc.displayOrder,
        seoTitle: svc.seoTitle,
        seoDescription: svc.seoDescription,
        status: svc.status,
      },
    });
  }

  for (const sol of DEFAULT_SOLUTIONS) {
    await prisma.solution.upsert({
      where: { slug: sol.slug },
      update: {},
      create: {
        name: sol.name,
        slug: sol.slug,
        audience: sol.audience,
        badge: sol.badge,
        shortDescription: sol.shortDescription,
        heroHeading: sol.heroHeading,
        heroSubheading: sol.heroSubheading,
        heroDescription: sol.heroDescription,
        heroImage: sol.heroImage,
        mainChallenges: JSON.stringify(sol.mainChallenges),
        methodology: JSON.stringify(sol.methodology),
        packages: JSON.stringify(sol.packages),
        includedServiceSlugs: JSON.stringify(sol.includedServiceSlugs),
        deliverables: JSON.stringify(sol.deliverables),
        faqs: JSON.stringify(sol.faqs),
        ctaLabel: sol.ctaLabel,
        ctaHref: sol.ctaHref,
        seoTitle: sol.seoTitle,
        seoDescription: sol.seoDescription,
        displayOrder: sol.displayOrder,
        status: sol.status,
      },
    });
  }

  for (const proj of DEFAULT_PROJECTS) {
    await prisma.project.upsert({
      where: { slug: proj.slug },
      update: {},
      create: {
        name: proj.name,
        slug: proj.slug,
        classification: proj.classification,
        industry: proj.industry,
        audienceSegment: proj.audienceSegment,
        platform: proj.platform,
        projectType: proj.projectType,
        shortDescription: proj.shortDescription,
        overview: proj.overview,
        challenge: proj.challenge,
        objectives: JSON.stringify(proj.objectives),
        strategy: proj.strategy,
        implementation: proj.implementation,
        deliverables: JSON.stringify(proj.deliverables),
        coverImage: proj.coverImage,
        gallery: JSON.stringify(proj.gallery),
        beforeAfter: JSON.stringify(proj.beforeAfter),
        outcomes: JSON.stringify(proj.outcomes),
        relatedServiceSlugs: JSON.stringify(proj.relatedServiceSlugs),
        featured: proj.featured,
        displayOrder: proj.displayOrder,
        status: proj.status,
        seoTitle: proj.seoTitle,
        seoDescription: proj.seoDescription,
      },
    });
  }

  for (const art of DEFAULT_ARTICLES) {
    await prisma.article.upsert({
      where: { slug: art.slug },
      update: {},
      create: {
        title: art.title,
        slug: art.slug,
        author: art.author,
        category: art.category,
        coverImage: art.coverImage,
        summary: art.summary,
        content: art.content,
        readTimeMinutes: art.readTimeMinutes,
        publishedAt: art.publishedAt,
        seoTitle: art.seoTitle,
        seoDescription: art.seoDescription,
        relatedArticleSlugs: JSON.stringify(art.relatedArticleSlugs),
        ctaTitle: art.ctaTitle,
        ctaDescription: art.ctaDescription,
        ctaLabel: art.ctaLabel,
        ctaHref: art.ctaHref,
        featured: art.featured,
        status: art.status,
      },
    });
  }

  for (const lm of DEFAULT_LEAD_MAGNETS) {
    await prisma.leadMagnet.upsert({
      where: { slug: lm.slug },
      update: {},
      create: {
        title: lm.title,
        slug: lm.slug,
        category: lm.category,
        audienceSegment: lm.audienceSegment,
        shortDescription: lm.shortDescription,
        resourceFormat: lm.resourceFormat,
        checklistItems: JSON.stringify(lm.checklistItems),
        status: lm.status,
      },
    });
  }

  const faqCount = await prisma.faqItem.count();
  if (faqCount === 0) {
    await prisma.faqItem.createMany({
      data: DEFAULT_FAQS.map((f) => ({
        question: f.question,
        answer: f.answer,
        category: f.category,
        placements: JSON.stringify(f.placements),
        displayOrder: f.displayOrder,
        status: f.status,
      })),
    });
  }
  await ensureBuiltInPagesAndPlugins();
}

export async function ensureBuiltInPagesAndPlugins(): Promise<void> {
  for (const def of SYSTEM_PAGE_DEFINITIONS) {
    const starterJson = JSON.stringify(
      createStarterSectionsForSystemPage(def.slug)
    );
    const fullDoc = createFullStudioDocumentForSystemPage(def.slug);
    const fullDocJson = JSON.stringify(fullDoc);
    const existing = await prisma.cmsPage.findUnique({
      where: { slug: def.slug },
      select: {
        id: true,
        renderMode: true,
        elementsJson: true,
        draftDocumentJson: true,
        publishedDocumentJson: true,
      },
    });
    if (!existing) {
      await prisma.cmsPage.create({
        data: {
          title: def.title,
          slug: def.slug,
          routePath: def.routePath,
          pageType: "SYSTEM",
          renderMode: "DEFAULT",
          schemaVersion: 2,
          elementsJson: starterJson,
          draftDocumentJson: fullDocJson,
          showInNav: false,
          status: "PUBLISHED",
          seoTitle: `${def.title} | Nexora`,
          seoDescription: def.seoDescription,
        },
      });
    } else if (existing.renderMode === "DEFAULT") {
      const needsStarter =
        !existing.elementsJson || existing.elementsJson.trim() === "[]";
      let needsFullDraft =
        !existing.draftDocumentJson ||
        existing.draftDocumentJson.trim() === "" ||
        existing.draftDocumentJson.trim() === "null";
      if (!needsFullDraft && !existing.publishedDocumentJson) {
        try {
          const parsedDraft = JSON.parse(existing.draftDocumentJson);
          const curLen = Array.isArray(parsedDraft?.root)
            ? parsedDraft.root.length
            : 0;
          if (curLen < fullDoc.root.length) {
            needsFullDraft = true;
          }
        } catch {
          needsFullDraft = true;
        }
      }
      if (needsStarter || needsFullDraft) {
        await prisma.cmsPage.update({
          where: { id: existing.id },
          data: {
            ...(needsStarter ? { elementsJson: starterJson } : {}),
            ...(needsFullDraft
              ? { draftDocumentJson: fullDocJson, schemaVersion: 2 }
              : {}),
          },
        });
      }
    }
  }

  for (const plugin of BUILT_IN_PLUGINS) {
    await prisma.cmsPlugin.upsert({
      where: { slug: plugin.slug },
      update: {},
      create: {
        slug: plugin.slug,
        name: plugin.name,
        description: plugin.description,
        category: plugin.category,
        version: plugin.version,
        author: plugin.author,
        isBuiltIn: plugin.isBuiltIn,
        enabled: plugin.defaultEnabled,
        configJson: JSON.stringify(plugin.defaultConfig),
      },
    });
  }

  // Seed default Primary Navigation Menu (never overwrite if admin edited it)
  await prisma.navMenu.upsert({
    where: { slug: "primary-navigation" },
    update: {},
    create: {
      name: "Primary Website Navigation",
      slug: "primary-navigation",
      location: "HEADER",
      itemsJson: JSON.stringify(DEFAULT_PRIMARY_MENU_ITEMS),
    },
  });

  // Seed default Global Header & Footer templates in Theme Builder
  const headerJson = JSON.stringify(DEFAULT_HEADER_CONFIG);
  await prisma.builderTemplate.upsert({
    where: { slug: "primary-header" },
    update: {},
    create: {
      name: "Primary Website Header",
      slug: "primary-header",
      type: "HEADER",
      isDefault: true,
      priority: 10,
      conditionsJson: JSON.stringify([
        { id: "cond-hdr-all", mode: "INCLUDE", target: "ALL" },
      ]),
      draftConfigJson: headerJson,
      publishedConfigJson: headerJson,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  const footerJson = JSON.stringify(DEFAULT_FOOTER_CONFIG);
  await prisma.builderTemplate.upsert({
    where: { slug: "primary-footer" },
    update: {},
    create: {
      name: "Primary Website Footer",
      slug: "primary-footer",
      type: "FOOTER",
      isDefault: true,
      priority: 10,
      conditionsJson: JSON.stringify([
        { id: "cond-ftr-all", mode: "INCLUDE", target: "ALL" },
      ]),
      draftConfigJson: footerJson,
      publishedConfigJson: footerJson,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  // Seed starter reusable component if none exist yet
  const compCount = await prisma.builderComponent.count();
  if (compCount === 0) {
    const starterCard = createStudioNode("card", "Reusable Service Card");
    await prisma.builderComponent.create({
      data: {
        name: "Reusable Service Card",
        slug: "reusable-service-card",
        category: "Cards",
        description:
          "Master service card component whose styling updates sync across every linked page instance.",
        masterNodeJson: JSON.stringify(starterCard),
        exposedPropsJson: JSON.stringify(extractExposedPropsFromNode(starterCard)),
        variantsJson: JSON.stringify([
          {
            id: "var-dark",
            name: "Obsidian Dark Card",
            rootStyleOverrides: {
              backgroundMode: "solid",
              backgroundColor: "#000000",
              textColor: "#FFFFFF",
              borderColor: "rgba(213, 243, 106, 0.35)",
            },
          },
          {
            id: "var-lime",
            name: "Lime Featured Card",
            rootStyleOverrides: {
              backgroundMode: "solid",
              backgroundColor: "#D5F36A",
              textColor: "#000000",
            },
          },
        ]),
        status: "PUBLISHED",
      },
    });
  }

  // Seed default Dynamic Templates as non-destructive DRAFTs so existing layouts remain intact
  // until an administrator edits and publishes the Studio template cleanly.
  const dynamicDefaults = [
    { slug: "single-project-template", name: "Default Portfolio Project Template", type: "SINGLE_PROJECT", target: "WORK" },
    { slug: "single-service-template", name: "Default Service Page Template", type: "SINGLE_SERVICE", target: "SERVICES" },
    { slug: "single-post-template", name: "Default Blog Post Template", type: "SINGLE_POST", target: "INSIGHTS" },
    { slug: "single-solution-template", name: "Default Solution Page Template", type: "SINGLE_SOLUTION", target: "SOLUTIONS" },
    { slug: "global-error-404-template", name: "Global 404 Page Template", type: "ERROR_404", target: "ALL" },
  ] as const;

  for (const dt of dynamicDefaults) {
    const docJson = JSON.stringify(buildDefaultDynamicTemplate(dt.type));
    await prisma.builderTemplate.upsert({
      where: { slug: dt.slug },
      update: {},
      create: {
        name: dt.name,
        slug: dt.slug,
        type: dt.type,
        isDefault: true,
        priority: 20,
        conditionsJson: JSON.stringify([
          { id: `cond-${dt.slug}`, mode: "INCLUDE", target: dt.target },
        ]),
        draftConfigJson: docJson,
        publishedConfigJson: "",
        status: "DRAFT",
      },
    });
  }
}

export async function ensureDatabaseSeededIfEmpty(): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const count = await prisma.service.count();
      if (count === 0) {
        await seedDatabaseRecords();
        return;
      }
      await ensureBuiltInPagesAndPlugins();
    } catch {
      // Ignore if DB is read-only / unconfigured
    }
  })();

  return seedPromise;
}
