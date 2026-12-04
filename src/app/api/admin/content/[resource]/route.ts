import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import {
  serviceSchema,
  solutionSchema,
  projectSchema,
  testimonialSchema,
  teamMemberSchema,
  articleSchema,
  leadMagnetSchema,
  faqSchema,
  metricSchema,
} from "@/lib/validation";
import { slugify } from "@/lib/json";

async function requireAuth() {
  const session = await getAdminSession();
  if (!session) return null;
  return session;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { resource } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  try {
    switch (resource) {
      case "services": {
        const parsed = serviceSchema.safeParse({
          ...body,
          slug: body.slug || slugify(body.name || ""),
        });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.service.create({
          data: {
            name: d.name,
            slug: d.slug,
            category: d.category,
            shortDescription: d.shortDescription,
            fullDescription: d.fullDescription,
            heroHeading: d.heroHeading,
            heroDescription: d.heroDescription,
            heroImage: d.heroImage,
            targetAudience: JSON.stringify(d.targetAudience),
            problemsAddressed: JSON.stringify(d.problemsAddressed),
            methodology: JSON.stringify(d.methodology),
            deliverables: JSON.stringify(d.deliverables),
            benefits: JSON.stringify(d.benefits),
            process: JSON.stringify(d.process),
            faqs: JSON.stringify(d.faqs),
            relatedProjectSlugs: JSON.stringify(d.relatedProjectSlugs),
            displayOrder: d.displayOrder,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "solutions": {
        const parsed = solutionSchema.safeParse({
          ...body,
          slug: body.slug || slugify(body.name || ""),
        });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.solution.create({
          data: {
            name: d.name,
            slug: d.slug,
            audience: d.audience,
            badge: d.badge,
            shortDescription: d.shortDescription,
            heroHeading: d.heroHeading,
            heroSubheading: d.heroSubheading,
            heroDescription: d.heroDescription,
            heroImage: d.heroImage,
            mainChallenges: JSON.stringify(d.mainChallenges),
            methodology: JSON.stringify(d.methodology),
            packages: JSON.stringify(d.packages),
            includedServiceSlugs: JSON.stringify(d.includedServiceSlugs),
            deliverables: JSON.stringify(d.deliverables),
            faqs: JSON.stringify(d.faqs),
            ctaLabel: d.ctaLabel,
            ctaHref: d.ctaHref,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
            displayOrder: d.displayOrder,
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "projects": {
        const parsed = projectSchema.safeParse({
          ...body,
          slug: body.slug || slugify(body.name || ""),
        });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.project.create({
          data: {
            name: d.name,
            slug: d.slug,
            classification: d.classification,
            industry: d.industry,
            audienceSegment: d.audienceSegment,
            platform: d.platform,
            projectType: d.projectType,
            shortDescription: d.shortDescription,
            overview: d.overview,
            challenge: d.challenge,
            objectives: JSON.stringify(d.objectives),
            strategy: d.strategy,
            implementation: d.implementation,
            deliverables: JSON.stringify(d.deliverables),
            coverImage: d.coverImage,
            gallery: JSON.stringify(d.gallery),
            beforeAfter: d.beforeAfter ? JSON.stringify(d.beforeAfter) : "",
            outcomes: JSON.stringify(d.outcomes),
            relatedServiceSlugs: JSON.stringify(d.relatedServiceSlugs),
            featured: d.featured,
            displayOrder: d.displayOrder,
            status: d.status,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "testimonials": {
        const parsed = testimonialSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.testimonial.create({
          data: {
            customerName: d.customerName,
            company: d.company,
            role: d.role,
            profileImage: d.profileImage,
            industry: d.industry,
            audienceSegment: d.audienceSegment,
            serviceCategories: JSON.stringify(d.serviceCategories),
            quoteText: d.quoteText,
            videoUrl: d.videoUrl,
            videoTranscript: d.videoTranscript,
            relatedProjectId: d.relatedProjectId || null,
            featured: d.featured,
            permissionConfirmed: d.permissionConfirmed,
            approvalStatus: d.approvalStatus,
            status: d.status,
            publishedAt: d.status === "PUBLISHED" ? new Date() : null,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "team": {
        const parsed = teamMemberSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.teamMember.create({
          data: {
            name: d.name,
            jobTitle: d.jobTitle,
            category: d.category,
            biography: d.biography,
            profileImage: d.profileImage,
            socialLinks: JSON.stringify(d.socialLinks || {}),
            displayOrder: d.displayOrder,
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "articles": {
        const parsed = articleSchema.safeParse({
          ...body,
          slug: body.slug || slugify(body.title || ""),
        });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.article.create({
          data: {
            title: d.title,
            slug: d.slug,
            author: d.author,
            category: d.category,
            coverImage: d.coverImage,
            summary: d.summary,
            content: d.content,
            readTimeMinutes: d.readTimeMinutes,
            publishedAt: d.publishedAt
              ? new Date(d.publishedAt)
              : d.status === "PUBLISHED"
              ? new Date()
              : null,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
            relatedArticleSlugs: JSON.stringify(d.relatedArticleSlugs),
            ctaTitle: d.ctaTitle,
            ctaDescription: d.ctaDescription,
            ctaLabel: d.ctaLabel,
            ctaHref: d.ctaHref,
            featured: d.featured,
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "lead-magnets": {
        const parsed = leadMagnetSchema.safeParse({
          ...body,
          slug: body.slug || slugify(body.title || ""),
        });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.leadMagnet.create({
          data: {
            title: d.title,
            slug: d.slug,
            category: d.category,
            audienceSegment: d.audienceSegment,
            shortDescription: d.shortDescription,
            resourceFormat: d.resourceFormat,
            checklistItems: JSON.stringify(d.checklistItems),
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "faqs": {
        const parsed = faqSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.faqItem.create({
          data: {
            question: d.question,
            answer: d.answer,
            category: d.category,
            placements: JSON.stringify(d.placements),
            displayOrder: d.displayOrder,
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      case "metrics": {
        const parsed = metricSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.metric.create({
          data: {
            name: d.name,
            value: d.value,
            unit: d.unit,
            category: d.category,
            projectId: d.projectId || null,
            baseline: d.baseline,
            measurementPeriod: d.measurementPeriod,
            measurementMethod: d.measurementMethod,
            evidenceReference: d.evidenceReference,
            permissionConfirmed: d.permissionConfirmed,
            status: d.status,
          },
        });
        return NextResponse.json({ item }, { status: 201 });
      }

      default:
        return NextResponse.json({ error: "Unknown CMS resource." }, { status: 404 });
    }
  } catch (error) {
    console.error(`CMS create error (${resource}):`, error);
    return NextResponse.json(
      { error: "Failed to create entry. Ensure unique slug fields are not duplicated." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { resource } = await context.params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof body?.id === "string" ? body.id : "";

  if (!id || !body) {
    return NextResponse.json({ error: "Missing entry id." }, { status: 400 });
  }

  try {
    switch (resource) {
      case "services": {
        const parsed = serviceSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.service.update({
          where: { id },
          data: {
            name: d.name,
            slug: d.slug,
            category: d.category,
            shortDescription: d.shortDescription,
            fullDescription: d.fullDescription,
            heroHeading: d.heroHeading,
            heroDescription: d.heroDescription,
            heroImage: d.heroImage,
            targetAudience: JSON.stringify(d.targetAudience),
            problemsAddressed: JSON.stringify(d.problemsAddressed),
            methodology: JSON.stringify(d.methodology),
            deliverables: JSON.stringify(d.deliverables),
            benefits: JSON.stringify(d.benefits),
            process: JSON.stringify(d.process),
            faqs: JSON.stringify(d.faqs),
            relatedProjectSlugs: JSON.stringify(d.relatedProjectSlugs),
            displayOrder: d.displayOrder,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      case "solutions": {
        const parsed = solutionSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.solution.update({
          where: { id },
          data: {
            name: d.name,
            slug: d.slug,
            audience: d.audience,
            badge: d.badge,
            shortDescription: d.shortDescription,
            heroHeading: d.heroHeading,
            heroSubheading: d.heroSubheading,
            heroDescription: d.heroDescription,
            heroImage: d.heroImage,
            mainChallenges: JSON.stringify(d.mainChallenges),
            methodology: JSON.stringify(d.methodology),
            packages: JSON.stringify(d.packages),
            includedServiceSlugs: JSON.stringify(d.includedServiceSlugs),
            deliverables: JSON.stringify(d.deliverables),
            faqs: JSON.stringify(d.faqs),
            ctaLabel: d.ctaLabel,
            ctaHref: d.ctaHref,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
            displayOrder: d.displayOrder,
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      case "projects": {
        const parsed = projectSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.project.update({
          where: { id },
          data: {
            name: d.name,
            slug: d.slug,
            classification: d.classification,
            industry: d.industry,
            audienceSegment: d.audienceSegment,
            platform: d.platform,
            projectType: d.projectType,
            shortDescription: d.shortDescription,
            overview: d.overview,
            challenge: d.challenge,
            objectives: JSON.stringify(d.objectives),
            strategy: d.strategy,
            implementation: d.implementation,
            deliverables: JSON.stringify(d.deliverables),
            coverImage: d.coverImage,
            gallery: JSON.stringify(d.gallery),
            beforeAfter: d.beforeAfter ? JSON.stringify(d.beforeAfter) : "",
            outcomes: JSON.stringify(d.outcomes),
            relatedServiceSlugs: JSON.stringify(d.relatedServiceSlugs),
            featured: d.featured,
            displayOrder: d.displayOrder,
            status: d.status,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
          },
        });
        return NextResponse.json({ item });
      }

      case "testimonials": {
        const parsed = testimonialSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.testimonial.update({
          where: { id },
          data: {
            customerName: d.customerName,
            company: d.company,
            role: d.role,
            profileImage: d.profileImage,
            industry: d.industry,
            audienceSegment: d.audienceSegment,
            serviceCategories: JSON.stringify(d.serviceCategories),
            quoteText: d.quoteText,
            videoUrl: d.videoUrl,
            videoTranscript: d.videoTranscript,
            relatedProjectId: d.relatedProjectId || null,
            featured: d.featured,
            permissionConfirmed: d.permissionConfirmed,
            approvalStatus: d.approvalStatus,
            status: d.status,
            publishedAt: d.status === "PUBLISHED" ? new Date() : null,
          },
        });
        return NextResponse.json({ item });
      }

      case "team": {
        const parsed = teamMemberSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.teamMember.update({
          where: { id },
          data: {
            name: d.name,
            jobTitle: d.jobTitle,
            category: d.category,
            biography: d.biography,
            profileImage: d.profileImage,
            socialLinks: JSON.stringify(d.socialLinks || {}),
            displayOrder: d.displayOrder,
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      case "articles": {
        const parsed = articleSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.article.update({
          where: { id },
          data: {
            title: d.title,
            slug: d.slug,
            author: d.author,
            category: d.category,
            coverImage: d.coverImage,
            summary: d.summary,
            content: d.content,
            readTimeMinutes: d.readTimeMinutes,
            publishedAt: d.publishedAt
              ? new Date(d.publishedAt)
              : d.status === "PUBLISHED"
              ? new Date()
              : null,
            seoTitle: d.seoTitle,
            seoDescription: d.seoDescription,
            relatedArticleSlugs: JSON.stringify(d.relatedArticleSlugs),
            ctaTitle: d.ctaTitle,
            ctaDescription: d.ctaDescription,
            ctaLabel: d.ctaLabel,
            ctaHref: d.ctaHref,
            featured: d.featured,
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      case "lead-magnets": {
        const parsed = leadMagnetSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.leadMagnet.update({
          where: { id },
          data: {
            title: d.title,
            slug: d.slug,
            category: d.category,
            audienceSegment: d.audienceSegment,
            shortDescription: d.shortDescription,
            resourceFormat: d.resourceFormat,
            checklistItems: JSON.stringify(d.checklistItems),
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      case "faqs": {
        const parsed = faqSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.faqItem.update({
          where: { id },
          data: {
            question: d.question,
            answer: d.answer,
            category: d.category,
            placements: JSON.stringify(d.placements),
            displayOrder: d.displayOrder,
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      case "metrics": {
        const parsed = metricSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Validation failed" },
            { status: 400 }
          );
        }
        const d = parsed.data;
        const item = await prisma.metric.update({
          where: { id },
          data: {
            name: d.name,
            value: d.value,
            unit: d.unit,
            category: d.category,
            projectId: d.projectId || null,
            baseline: d.baseline,
            measurementPeriod: d.measurementPeriod,
            measurementMethod: d.measurementMethod,
            evidenceReference: d.evidenceReference,
            permissionConfirmed: d.permissionConfirmed,
            status: d.status,
          },
        });
        return NextResponse.json({ item });
      }

      default:
        return NextResponse.json({ error: "Unknown CMS resource." }, { status: 404 });
    }
  } catch (error) {
    console.error(`CMS update error (${resource}):`, error);
    return NextResponse.json({ error: "Failed to update entry." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { resource } = await context.params;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing entry id." }, { status: 400 });
  }

  try {
    switch (resource) {
      case "services":
        await prisma.service.delete({ where: { id } });
        break;
      case "solutions":
        await prisma.solution.delete({ where: { id } });
        break;
      case "projects":
        await prisma.project.delete({ where: { id } });
        break;
      case "testimonials":
        await prisma.testimonial.delete({ where: { id } });
        break;
      case "team":
        await prisma.teamMember.delete({ where: { id } });
        break;
      case "articles":
        await prisma.article.delete({ where: { id } });
        break;
      case "lead-magnets":
        await prisma.leadMagnet.delete({ where: { id } });
        break;
      case "faqs":
        await prisma.faqItem.delete({ where: { id } });
        break;
      case "metrics":
        await prisma.metric.delete({ where: { id } });
        break;
      default:
        return NextResponse.json({ error: "Unknown CMS resource." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`CMS delete error (${resource}):`, error);
    return NextResponse.json({ error: "Failed to delete entry." }, { status: 500 });
  }
}
