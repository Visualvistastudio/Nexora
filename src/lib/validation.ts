import { z } from "zod";

export const enquirySubmissionSchema = z.object({
  // Honeypot anti-spam field (must remain blank)
  hpField: z.string().max(0, "Spam check failed").optional().default(""),
  // Step 1: Contact Information
  fullName: z.string().trim().min(2, "Please enter your full name"),
  email: z.string().trim().email("Please enter a valid business email address"),
  company: z.string().trim().min(1, "Please enter your company or brand name"),
  websiteUrl: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const normalized = val.startsWith("http") ? val : `https://${val}`;
          const parsed = new URL(normalized);
          return Boolean(parsed.hostname && parsed.hostname.includes("."));
        } catch {
          return false;
        }
      },
      { message: "Please enter a valid website URL (e.g. https://yourbrand.com)" }
    ),
  phone: z.string().trim().max(40).optional().default(""),

  // Step 2: Business Information
  businessType: z.enum(["E-commerce", "Service business", "Startup", "Other"]),
  businessStage: z.string().trim().optional().default(""),
  industry: z.string().trim().optional().default(""),

  // Step 3: Main Challenge
  mainChallenge: z.string().trim().min(2, "Please select your main challenge"),

  // Step 4: Services Required
  servicesRequested: z
    .array(z.string().trim().min(1))
    .min(1, "Please select at least one area of interest"),

  // Conditional details (E-commerce or Business Growth)
  conditionalDetails: z.record(z.string(), z.string()).optional().default({}),

  // Step 5: Project Details
  projectDescription: z
    .string()
    .trim()
    .min(15, "Please share a brief overview of your project (at least 15 characters)"),
  desiredOutcome: z
    .string()
    .trim()
    .min(8, "Please describe your desired business outcome"),
  budgetRange: z.string().trim().optional().default(""),
  preferredTimeline: z.string().trim().optional().default(""),

  // Step 6: Consent & attribution
  privacyConsent: z.literal(true, {
    message: "Please confirm you consent to us processing your enquiry details",
  }),
  acquisitionSource: z.string().trim().optional().default(""),
  utmParams: z.record(z.string(), z.string()).optional().default({}),
});

export type EnquirySubmissionInput = z.infer<typeof enquirySubmissionSchema>;

export const serviceSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2),
  category: z.enum([
    "ECOMMERCE_WEB",
    "EMAIL_AUTOMATION",
    "DIGITAL_MARKETING",
    "SEO_GROWTH",
  ]),
  shortDescription: z.string().trim().min(5),
  fullDescription: z.string().trim().min(10),
  heroHeading: z.string().trim().min(3),
  heroDescription: z.string().trim().min(5),
  heroImage: z.string().trim().optional().default(""),
  iconName: z.string().trim().optional().default("sparkles"),
  ctaLabel: z.string().trim().optional().default(""),
  ctaHref: z.string().trim().optional().default(""),
  targetAudience: z.array(z.string()).default([]),
  problemsAddressed: z.array(z.string()).default([]),
  methodology: z
    .array(z.object({ title: z.string(), description: z.string() }))
    .default([]),
  deliverables: z.array(z.string()).default([]),
  benefits: z.array(z.string()).default([]),
  process: z
    .array(
      z.object({ step: z.string(), title: z.string(), description: z.string() })
    )
    .default([]),
  faqs: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .default([]),
  relatedProjectSlugs: z.array(z.string()).default([]),
  displayOrder: z.number().int().default(0),
  seoTitle: z.string().trim().optional().default(""),
  seoDescription: z.string().trim().optional().default(""),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
});

export const solutionSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2),
  audience: z.enum(["ECOMMERCE", "BUSINESS"]),
  badge: z.string().trim().optional().default(""),
  shortDescription: z.string().trim().min(5),
  heroHeading: z.string().trim().min(3),
  heroSubheading: z.string().trim().optional().default(""),
  heroDescription: z.string().trim().min(5),
  heroImage: z.string().trim().optional().default(""),
  mainChallenges: z
    .array(z.object({ title: z.string(), description: z.string() }))
    .default([]),
  methodology: z
    .array(z.object({ title: z.string(), description: z.string() }))
    .default([]),
  packages: z
    .array(
      z.object({
        name: z.string(),
        summary: z.string(),
        components: z.array(z.string()),
      })
    )
    .default([]),
  includedServiceSlugs: z.array(z.string()).default([]),
  deliverables: z.array(z.string()).default([]),
  faqs: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .default([]),
  ctaLabel: z.string().trim().default("Start a Project"),
  ctaHref: z.string().trim().default("/start-a-project"),
  seoTitle: z.string().trim().optional().default(""),
  seoDescription: z.string().trim().optional().default(""),
  displayOrder: z.number().int().default(0),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
});

export const projectSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2),
  classification: z.enum(["CLIENT", "INTERNAL", "CONCEPT"]),
  clientName: z.string().trim().optional().default(""),
  industry: z.string().trim().min(2),
  audienceSegment: z.enum(["ECOMMERCE", "BUSINESS"]),
  platform: z.string().trim().min(2),
  projectType: z.string().trim().min(2),
  projectUrl: z.string().trim().optional().default(""),
  shortDescription: z.string().trim().min(10),
  overview: z.string().trim().min(10),
  challenge: z.string().trim().min(10),
  objectives: z.array(z.string()).default([]),
  strategy: z.string().trim().min(10),
  implementation: z.string().trim().optional().default(""),
  deliverables: z.array(z.string()).default([]),
  toolsUsed: z.array(z.string()).default([]),
  coverImage: z.string().trim().optional().default(""),
  gallery: z
    .array(
      z.object({
        url: z.string(),
        caption: z.string().optional().default(""),
        alt: z.string().optional().default(""),
      })
    )
    .default([]),
  beforeAfter: z
    .object({
      beforeLabel: z.string(),
      beforeSummary: z.string(),
      afterLabel: z.string(),
      afterSummary: z.string(),
    })
    .nullable()
    .optional(),
  outcomes: z.array(z.string()).default([]),
  relatedServiceSlugs: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  seoTitle: z.string().trim().optional().default(""),
  seoDescription: z.string().trim().optional().default(""),
});

export const testimonialSchema = z
  .object({
    customerName: z.string().trim().min(2),
    company: z.string().trim().min(2),
    companyLogo: z.string().trim().optional().default(""),
    role: z.string().trim().optional().default(""),
    profileImage: z.string().trim().optional().default(""),
    rating: z.number().int().min(1).max(5).optional().default(5),
    displayOrder: z.number().int().optional().default(0),
    industry: z.string().trim().optional().default(""),
    audienceSegment: z.enum(["ECOMMERCE", "BUSINESS"]).default("ECOMMERCE"),
    serviceCategories: z.array(z.string()).default([]),
    quoteText: z.string().trim().min(10),
    videoUrl: z.string().trim().optional().default(""),
    videoTranscript: z.string().trim().optional().default(""),
    relatedProjectId: z.string().trim().nullable().optional(),
    featured: z.boolean().default(false),
    permissionConfirmed: z.boolean().default(false),
    approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("PENDING"),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  })
  .superRefine((data, ctx) => {
    if (data.status === "PUBLISHED") {
      if (!data.permissionConfirmed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["permissionConfirmed"],
          message:
            "Customer publication permission must be confirmed before publishing a testimonial.",
        });
      }
      if (data.approvalStatus !== "APPROVED") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["approvalStatus"],
          message: "Testimonial approval status must be APPROVED before publishing.",
        });
      }
    }
  });

export const metricSchema = z
  .object({
    name: z.string().trim().min(2),
    value: z.string().trim().min(1),
    unit: z.string().trim().optional().default(""),
    category: z.enum(["AGENCY", "ECOMMERCE", "BUSINESS_GROWTH"]),
    projectId: z.string().trim().nullable().optional(),
    baseline: z.string().trim(),
    measurementPeriod: z.string().trim(),
    measurementMethod: z.string().trim(),
    evidenceReference: z.string().trim(),
    permissionConfirmed: z.boolean().default(false),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  })
  .superRefine((data, ctx) => {
    if (data.status === "PUBLISHED") {
      if (!data.permissionConfirmed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["permissionConfirmed"],
          message:
            "Permission confirmation is required before publishing any performance metric.",
        });
      }
      if (!data.evidenceReference.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["evidenceReference"],
          message:
            "An evidence reference is required before publishing any performance metric.",
        });
      }
      if (!data.baseline.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["baseline"],
          message: "A baseline value is required before publishing any metric.",
        });
      }
    }
  });

export const teamMemberSchema = z.object({
  name: z.string().trim().min(2),
  jobTitle: z.string().trim().min(2),
  category: z.string().trim().default("Leadership"),
  biography: z.string().trim().min(10),
  profileImage: z.string().trim().optional().default(""),
  email: z.string().trim().optional().default(""),
  socialLinks: z
    .object({
      linkedin: z.string().optional().default(""),
      x: z.string().optional().default(""),
      website: z.string().optional().default(""),
    })
    .optional()
    .default({ linkedin: "", x: "", website: "" }),
  displayOrder: z.number().int().default(0),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
});

export const articleSchema = z.object({
  title: z.string().trim().min(3),
  slug: z.string().trim().min(2),
  author: z.string().trim().min(2),
  category: z.string().trim().min(2),
  coverImage: z.string().trim().optional().default(""),
  summary: z.string().trim().min(10),
  content: z.string().trim().min(20),
  readTimeMinutes: z.number().int().min(1).max(60).default(6),
  publishedAt: z.string().nullable().optional(),
  seoTitle: z.string().trim().optional().default(""),
  seoDescription: z.string().trim().optional().default(""),
  relatedArticleSlugs: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  ctaTitle: z.string().trim().optional().default(""),
  ctaDescription: z.string().trim().optional().default(""),
  ctaLabel: z.string().trim().optional().default("Start a Project"),
  ctaHref: z.string().trim().optional().default("/start-a-project"),
  featured: z.boolean().default(false),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("PUBLISHED"),
});

export const leadMagnetSchema = z.object({
  title: z.string().trim().min(3),
  slug: z.string().trim().min(2),
  category: z.string().trim().min(2),
  audienceSegment: z.enum(["ECOMMERCE", "BUSINESS", "BOTH"]).default("BOTH"),
  shortDescription: z.string().trim().min(10),
  resourceFormat: z.enum(["AUDIT", "CHECKLIST", "BLUEPRINT"]).default("CHECKLIST"),
  checklistItems: z
    .array(
      z.object({
        sectionTitle: z.string(),
        items: z.array(z.string()),
      })
    )
    .default([]),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
});

export const faqSchema = z.object({
  question: z.string().trim().min(5),
  answer: z.string().trim().min(5),
  category: z.string().trim().default("General"),
  placements: z.array(z.string()).default(["home"]),
  displayOrder: z.number().int().default(0),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
});

export const analyticsEventSchema = z.object({
  eventName: z.string().trim().min(1).max(80),
  path: z.string().trim().min(1).max(255),
  audience: z.string().trim().max(80).optional().default(""),
  label: z.string().trim().max(180).optional().default(""),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
  sessionId: z.string().trim().max(100).optional().default(""),
});
