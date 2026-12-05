import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import {
  SYSTEM_PAGE_DEFINITIONS,
  createStarterSectionsForSystemPage,
} from "../src/lib/page-builder";
import { BUILT_IN_PLUGINS } from "../src/lib/plugins";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding Nexora Digital Growth & Creative Agency database...");

  // 1. Admin User
  const adminEmail = process.env.ADMIN_EMAIL || "stackcodesign@gmail.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "nexora-admin-change-me";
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

  // 2. Global Site Settings
  await prisma.siteSettings.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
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
      socialLinks: JSON.stringify({
        linkedin: "",
        instagram: "",
        x: "",
      }),
      budgetOptions: JSON.stringify([
        "Exploring scope — requesting guidance",
        "Starter engagement (single system or audit)",
        "Core growth build (website or storefront)",
        "Connected multi-channel growth system",
        "Ongoing optimisation partnership",
      ]),
      timelineOptions: JSON.stringify([
        "Priority / immediate start",
        "Within 2–4 weeks",
        "Within 1–2 months",
        "Flexible / planning ahead",
      ]),
      defaultSeoTitle: "Nexora | Digital Growth & Creative Agency",
      defaultSeoDescription:
        "We help e-commerce brands and ambitious businesses attract more customers, convert more opportunities, and grow revenue through strategic design, technology, and digital marketing.",
      aboutStoryContent:
        "Built around a simple belief: digital should move businesses forward.\n\nToo many organisations invest in disconnected pieces — a website built without conversion thinking, advertising that sends traffic to unclear landing pages, or e-commerce stores operating without lifecycle retention.\n\nNexora brings strategy, design, reliable web technology, email automation, and targeted acquisition into one cohesive studio model so every touchpoint serves a clear commercial objective.\n\n[Founder note: This positioning narrative is editable in the Nexora CMS under Site Settings once additional founder milestones are approved for publication.]",
      privacyPolicyContent:
        "Nexora respects your privacy and handles all personal and business information submitted through this website responsibly.\n\n1. Information We Collect\nWhen you submit a project enquiry or download a resource, we collect the contact, business, and project details you provide (such as your name, business email address, company name, website URL, optional phone number, and project brief).\n\n2. How We Use Information\nEnquiry submissions are transmitted securely to our studio team (stackcodesign@gmail.com) and stored in our protected enquiry management system solely to review your requirements, respond to your request, and prepare relevant project proposals.\n\n3. Analytics & Cookies\nWe use privacy-conscious, consent-respecting analytics to understand page engagement and improve enquiry usability. Non-essential analytics tracking is only activated according to your cookie preferences.\n\n4. Data Retention & Rights\nWe retain enquiry records only as long as needed for legitimate business communication and project evaluation. To request access, correction, or deletion of your enquiry information, email stackcodesign@gmail.com.\n\n[Governance note: Review and tailor this policy with legal counsel before commercial launch.]",
      termsContent:
        "These Terms and Conditions govern your use of the Nexora website and digital resources.\n\n1. Website Information\nContent on this site describes Nexora's digital capabilities, methodologies, and clearly labelled concept showcases. Concept projects illustrate studio design and architectural thinking and do not represent commissioned client engagements or guaranteed commercial outcomes.\n\n2. Project Enquiries & Engagements\nSubmitting an enquiry through our website initiates a discovery discussion and does not establish a binding service contract. All commercial scopes, deliverables, timelines, and fees are governed by an explicit written proposal and agreement.\n\n3. Intellectual Property\nAll original editorial guides, checklists, architectures, and site materials remain the intellectual property of Nexora unless otherwise agreed in writing.\n\n4. Contact\nQuestions regarding these terms may be sent to stackcodesign@gmail.com.\n\n[Governance note: Review and finalise with legal counsel before commercial launch.]",
      cookiePolicyContent:
        "This Cookie Policy explains how Nexora uses cookies and browser storage technologies.\n\n1. Essential Cookies\nRequired for core site functionality, form security, admin authentication sessions, and saving your cookie preference.\n\n2. Analytics & Performance Cookies\nOptional telemetry used to measure page engagement, audience pathways, and enquiry form completion health without selling personal data.\n\n3. Managing Preferences\nYou can accept or limit non-essential analytics cookies using the consent banner or your browser settings at any time.",
    },
  });

  // 3. Services (12 Services across 4 Departments)
  const services = [
    {
      name: "Shopify Store Design & Development",
      slug: "shopify-development",
      category: "ECOMMERCE_WEB",
      shortDescription:
        "Custom Shopify storefronts engineered for brand clarity, intuitive product discovery, and smooth checkout conversion.",
      fullDescription:
        "We design, build, and refine Shopify experiences that translate product value clearly and remove purchase friction across desktop and mobile devices.",
      heroHeading: "Shopify stores structured to convert attention into orders.",
      heroDescription:
        "Whether launching a new direct-to-consumer storefront or re-architecting an existing store, we combine UX hierarchy, modular Shopify themes, and clean performance engineering.",
      targetAudience: [
        "Beauty & skincare brands",
        "Fashion & lifestyle labels",
        "Wellness & consumer product businesses",
        "Growing direct-to-consumer Shopify merchants",
      ],
      problemsAddressed: [
        "Generic theme layouts that fail to differentiate the brand",
        "Cluttered product pages that leave key buyer questions unanswered",
        "Slow mobile experiences and confusing collection navigation",
        "Low cart completion due to disconnected upsells and checkout friction",
      ],
      methodology: [
        {
          title: "Catalog & Navigation Architecture",
          description:
            "Structuring collections, filtering, and search around how customers actually evaluate products.",
        },
        {
          title: "Conversion-Focused Product Detail Pages",
          description:
            "Designing clear hierarchy for imagery, benefits, social proof containers, variants, and delivery confidence.",
        },
        {
          title: "Modular Theme Implementation",
          description:
            "Building clean, merchant-editable Shopify sections with strong Core Web Vitals and responsive precision.",
        },
      ],
      deliverables: [
        "Storefront UX strategy and sitemap",
        "Customised Shopify theme & modular section library",
        "Collection, product detail, and slide-cart templates",
        "Essential app integrations (email, reviews, analytics)",
        "Mobile optimisation and technical SEO foundation",
      ],
      benefits: [
        "Cohesive brand presentation across every shopping touchpoint",
        "Faster, clearer mobile buying journeys",
        "Flexible merchandising blocks your team can manage independently",
      ],
      process: [
        { step: "01", title: "Store Audit & Discovery", description: "Evaluate product catalog, positioning, and UX bottlenecks." },
        { step: "02", title: "UX Wireframes & Direction", description: "Map storefront architecture and visual design system." },
        { step: "03", title: "Shopify Build & Integrations", description: "Develop responsive templates and connect core tools." },
        { step: "04", title: "QA & Launch Readiness", description: "Cross-device testing, speed checks, and smooth rollout." },
      ],
      faqs: [
        {
          question: "Can you redesign an existing Shopify store without disrupting live orders?",
          answer:
            "Yes. Theme development and structural updates are staged in an unpublished environment and thoroughly tested prior to switching live.",
        },
        {
          question: "Do you connect Shopify with Klaviyo and paid acquisition tracking?",
          answer:
            "Yes. We ensure storefront events, product feeds, and pixel/analytics tracking are configured cleanly alongside the build.",
        },
      ],
      relatedProjectSlugs: ["velora-beauty", "aurelle-studio"],
      displayOrder: 1,
    },
    {
      name: "WordPress Website Development",
      slug: "wordpress-development",
      category: "ECOMMERCE_WEB",
      shortDescription:
        "Reliable, structured WordPress websites built for credibility, editorial publishing, and B2B lead capture.",
      fullDescription:
        "We build clean, maintainable WordPress platforms tailored to service providers, startups, and established organisations that need flexible content publishing without bloated page builders.",
      heroHeading: "WordPress engineering built for clarity, speed, and control.",
      heroDescription:
        "Give your marketing and leadership teams a dependable WordPress platform that communicates authority and converts visitors into enquiries.",
      targetAudience: [
        "Professional service firms & consultants",
        "Startups & scaling SMEs",
        "Established B2B organisations",
      ],
      problemsAddressed: [
        "Fragile plugin-heavy WordPress builds that are hard to update",
        "Outdated design that undermines commercial credibility",
        "Weak lead capture pathways and disjointed service pages",
      ],
      methodology: [
        {
          title: "Structured Content Modelling",
          description: "Organising services, case studies, and insights with clean custom post structures.",
        },
        {
          title: "Editorial & Lead Architecture",
          description: "Guiding decision-makers naturally from problem recognition to qualified enquiry.",
        },
        {
          title: "Lean Performance Build",
          description: "Avoiding unnecessary scripts while ensuring strong security and easy internal editing.",
        },
      ],
      deliverables: [
        "Custom WordPress theme architecture",
        "Service, industry, and case study templates",
        "Enquiry and lead-capture form setup",
        "On-page SEO structure and schema readiness",
      ],
      benefits: [
        "Independent content updates without developer dependency",
        "Credible digital presence aligned with business positioning",
        "Scalable foundation for content and campaign expansion",
      ],
      process: [
        { step: "01", title: "Information Architecture", description: "Define pages, user journeys, and content types." },
        { step: "02", title: "Interface Design", description: "Craft brand-aligned templates for key conversion pages." },
        { step: "03", title: "WordPress Implementation", description: "Build clean, accessible blocks and custom post types." },
        { step: "04", title: "Testing & Handover", description: "Verify performance, security hardening, and editor guidance." },
      ],
      faqs: [
        {
          question: "Will our team be able to edit pages and publish articles ourselves?",
          answer:
            "Yes. Every WordPress build is structured with intuitive editable fields and reusable sections so routine updates stay effortless.",
        },
      ],
      relatedProjectSlugs: ["northstar-consulting"],
      displayOrder: 2,
    },
    {
      name: "Website Design",
      slug: "website-design",
      category: "ECOMMERCE_WEB",
      shortDescription:
        "Strategic UI/UX and editorial website design focused on positioning, clarity, and conversion.",
      fullDescription:
        "Great design should do more than win compliments — it should help prospective buyers immediately understand what you do, why it matters, and what step to take next.",
      heroHeading: "Purposeful website design built around buyer comprehension.",
      heroDescription:
        "We craft modern editorial interfaces with deliberate typography, clear messaging hierarchy, and responsive layouts tailored to your target audience.",
      targetAudience: [
        "Businesses outgrowing an early DIY website",
        "Brands repositioning for higher-value customers",
        "E-commerce and service teams planning a full redesign",
      ],
      problemsAddressed: [
        "Websites that look generic and fail to communicate differentiation",
        "Dense, confusing layouts where visitors abandon before taking action",
        "Inconsistent visual systems across desktop and mobile",
      ],
      methodology: [
        { title: "Messaging & Hierarchy First", description: "Structuring narrative flow before styling visual surfaces." },
        { title: "Design Token Systems", description: "Building consistent typography, spacing, border, and colour rules." },
        { title: "Conversion UX Review", description: "Ensuring every section earns attention and connects to a clear CTA." },
      ],
      deliverables: [
        "Visual direction and component design system",
        "Responsive desktop, tablet, and mobile layouts",
        "Interactive prototypes and micro-interaction specs",
        "Developer-ready asset and token handoff",
      ],
      benefits: [
        "Immediate visual authority and brand coherence",
        "Reduced visitor confusion and stronger engagement depth",
        "Reusable components that accelerate future pages",
      ],
      process: [
        { step: "01", title: "Positioning Review", description: "Align visual identity with audience expectations." },
        { step: "02", title: "Wireframing", description: "Establish layout rhythm, copy slots, and conversion paths." },
        { step: "03", title: "Visual Craft", description: "Apply brand typography, colour contrast, and interactive states." },
        { step: "04", title: "Design QA", description: "Ensure responsive fidelity across viewports." },
      ],
      faqs: [
        {
          question: "Can we engage Nexora for website design and development together?",
          answer:
            "Yes — most clients pair Website Design with Shopify, WordPress, or custom web implementation so design intent carries cleanly into production.",
        },
      ],
      relatedProjectSlugs: ["velora-beauty", "northstar-consulting"],
      displayOrder: 3,
    },
    {
      name: "Landing Page Development",
      slug: "landing-page-development",
      category: "ECOMMERCE_WEB",
      shortDescription:
        "Dedicated campaign landing pages engineered to turn paid and organic clicks into qualified leads or sales.",
      fullDescription:
        "Sending paid traffic to a cluttered homepage wastes budget. We build focused, fast-loading landing pages aligned tightly with campaign intent.",
      heroHeading: "Give every campaign a destination built to convert.",
      heroDescription:
        "Purpose-built landing pages for product launches, Meta & Google Ads campaigns, and B2B lead generation funnels.",
      targetAudience: [
        "Brands running Meta or Google Ads",
        "Service businesses launching specific offers",
        "E-commerce teams promoting hero bundles or seasonal drops",
      ],
      problemsAddressed: [
        "High ad click-through rates paired with weak conversion on generic pages",
        "Message mismatch between ad creative and destination page",
        "Slow-loading pages inflating customer acquisition costs",
      ],
      methodology: [
        { title: "Message-Match Alignment", description: "Mirroring the exact promise and visual cue from the upstream ad." },
        { title: "Frictionless Form or Cart Path", description: "Eliminating distracting navigation detours and clarifying next steps." },
        { title: "Modular A/B Ready Blocks", description: "Structuring headlines, proof blocks, and offers for fast iteration." },
      ],
      deliverables: [
        "Conversion-focused landing page copy structure & layout",
        "Responsive build integrated with CMS or Shopify/WordPress",
        "Analytics event tracking for scroll, CTA, and form completion",
      ],
      benefits: [
        "Stronger return on paid acquisition spend",
        "Clearer qualification of inbound enquiries",
        "Faster campaign launch cycles",
      ],
      process: [
        { step: "01", title: "Offer & Audience Brief", description: "Clarify campaign intent and buyer objections." },
        { step: "02", title: "Page Architecture", description: "Sequence hero proof, value blocks, and action triggers." },
        { step: "03", title: "Build & Tracking", description: "Implement fast responsive code and conversion events." },
        { step: "04", title: "Review & Iterate", description: "Refine based on real visitor engagement data." },
      ],
      faqs: [
        {
          question: "Can landing pages connect directly to our CRM or email list?",
          answer:
            "Yes. Forms and lead magnets can route directly into your CRM, email platform, or notification workflows.",
        },
      ],
      relatedProjectSlugs: ["northstar-consulting"],
      displayOrder: 4,
    },
    {
      name: "Email Marketing",
      slug: "email-marketing",
      category: "EMAIL_AUTOMATION",
      shortDescription:
        "Strategic email campaigns and lifecycle communication that build lasting customer relationships.",
      fullDescription:
        "Acquiring a customer once is expensive. We help brands communicate consistently with subscribers through thoughtful campaign calendars, editorial design, and clear segmentation.",
      heroHeading: "Turn subscribers into repeat customers through intentional email.",
      heroDescription:
        "Structured campaign strategy, modular email templates, and segmentation practices designed to deepen retention without fatigue.",
      targetAudience: [
        "E-commerce brands seeking consistent repeat orders",
        "Product businesses launching collections or seasonal promotions",
        "Organisations nurturing long-consideration B2B leads",
      ],
      problemsAddressed: [
        "Sporadic, purely discount-led email blasts that erode brand equity",
        "Low open and click engagement due to unsegmented lists",
        "Inconsistent visual identity between storefront and inbox",
      ],
      methodology: [
        { title: "Campaign Cadence Planning", description: "Balancing product education, editorial storytelling, and timely offers." },
        { title: "Segmented Audience Targeting", description: "Sending relevant messages by engagement recency and purchase history." },
        { title: "Clean Responsive Templates", description: "Designing readable, accessible layouts across mobile and desktop clients." },
      ],
      deliverables: [
        "Monthly or quarterly campaign roadmap",
        "Reusable branded email design system",
        "Audience segment definitions and hygiene rules",
        "Campaign execution and reporting cadence",
      ],
      benefits: [
        "Higher customer lifetime value and repeat purchase intent",
        "Reduced reliance on constant paid ad spend",
        "Predictable communication rhythm around launches",
      ],
      process: [
        { step: "01", title: "Account & List Audit", description: "Review deliverability, segments, and historical engagement." },
        { step: "02", title: "Editorial & Offer Calendar", description: "Plan campaigns aligned with commercial goals." },
        { step: "03", title: "Design & Copy Production", description: "Craft mobile-first emails with clear CTAs." },
        { step: "04", title: "Send & Optimise", description: "Analyse click behaviour and refine cadence." },
      ],
      faqs: [
        {
          question: "Do we need to run constant discounts for email marketing to work?",
          answer:
            "No. Strong lifecycle storytelling, product education, social proof, and timely replenishment reminders drive engagement without eroding margin.",
        },
      ],
      relatedProjectSlugs: ["aurelle-studio"],
      displayOrder: 5,
    },
    {
      name: "Klaviyo Automation",
      slug: "klaviyo-automation",
      category: "EMAIL_AUTOMATION",
      shortDescription:
        "End-to-end Klaviyo integration, event tracking, and automated lifecycle flows for e-commerce retention.",
      fullDescription:
        "We build connected Klaviyo systems that respond automatically to storefront behaviour — welcoming new subscribers, recovering abandoned carts, guiding post-purchase adoption, and re-engaging lapsed buyers.",
      heroHeading: "Always-on Klaviyo lifecycle flows tailored to buyer behaviour.",
      heroDescription:
        "From clean Shopify-Klaviyo data integration to conditional welcome, cart recovery, browse abandonment, post-purchase, and win-back flows.",
      targetAudience: [
        "Shopify and DTC e-commerce brands",
        "Brands installing Klaviyo for the first time",
        "Stores with outdated or under-segmented automated flows",
      ],
      problemsAddressed: [
        "Abandoned carts and high-intent browsers leaving without follow-up",
        "Broken storefront tracking events or poorly configured pop-ups",
        "Single-email flows missing conditional customer splits",
      ],
      methodology: [
        { title: "Event & Data Verification", description: "Auditing viewed product, added to cart, and checkout events." },
        { title: "Core Flow Architecture", description: "Implementing Welcome, Cart Recovery, Browse Abandonment, Post-Purchase, and Win-Back journeys." },
        { title: "Conditional Branching", description: "Tailoring messaging for first-time shoppers versus repeat buyers." },
      ],
      deliverables: [
        "Klaviyo setup and e-commerce platform integration",
        "Pop-up / subscriber capture form design",
        "Welcome, Abandoned Cart, Browse Abandonment, Post-Purchase & Win-Back flows",
        "Core retention segments and exclusion logic",
      ],
      benefits: [
        "Automated recovery of high-intent shopping sessions",
        "Consistent onboarding and post-purchase customer care",
        "Clean segmentation protecting sender reputation",
      ],
      process: [
        { step: "01", title: "Technical Integration Audit", description: "Verify tracking snippets, domain authentication, and sync." },
        { step: "02", title: "Flow Mapping", description: "Define triggers, delays, splits, and messaging angles." },
        { step: "03", title: "Build & QA Testing", description: "Design emails and test conditional logic end-to-end." },
        { step: "04", title: "Live Monitoring", description: "Track flow engagement and refine timing splits." },
      ],
      faqs: [
        {
          question: "Which Klaviyo flows should we prioritise first?",
          answer:
            "Typically Welcome, Abandoned Cart, Browse Abandonment, and Post-Purchase form the core retention foundation, followed by Win-Back automation.",
        },
      ],
      relatedProjectSlugs: ["aurelle-studio"],
      displayOrder: 6,
    },
    {
      name: "Digital Marketing",
      slug: "digital-marketing",
      category: "DIGITAL_MARKETING",
      shortDescription:
        "Integrated multi-channel demand generation aligning creative, acquisition channels, and landing destinations.",
      fullDescription:
        "Digital marketing works best when acquisition channels, website messaging, and follow-up systems operate as one connected strategy rather than isolated silos.",
      heroHeading: "Coordinated digital marketing built around commercial outcomes.",
      heroDescription:
        "We connect audience strategy, channel selection, creative direction, and landing conversion so every marketing effort reinforces the funnel.",
      targetAudience: [
        "Growing businesses entering new markets",
        "E-commerce brands scaling customer acquisition",
        "Service firms seeking repeatable enquiry pipelines",
      ],
      problemsAddressed: [
        "Disconnected agencies or freelancers running ads without landing-page alignment",
        "Unclear attribution across social, search, and website forms",
        "Wasted spend targeting broad audiences without conversion readiness",
      ],
      methodology: [
        { title: "Funnel & Readiness Alignment", description: "Ensuring website pages and tracking are ready before scaling traffic." },
        { title: "Channel-Fit Prioritisation", description: "Selecting the mix of Meta, Google, social, and email suited to buyer intent." },
        { title: "Feedback Loop Optimisation", description: "Using lead quality and storefront behaviour to refine targeting." },
      ],
      deliverables: [
        "Multi-channel acquisition roadmap",
        "Audience & funnel messaging framework",
        "Campaign coordination & landing recommendations",
        "Structured KPI & conversion reporting",
      ],
      benefits: [
        "Unified narrative from first impression to enquiry or checkout",
        "Clearer visibility into what drives qualified pipeline",
        "More disciplined allocation of marketing budget",
      ],
      process: [
        { step: "01", title: "Channel & Funnel Review", description: "Assess current traffic, conversion readiness, and tracking." },
        { step: "02", title: "Strategy Blueprint", description: "Define target segments, channels, and conversion goals." },
        { step: "03", title: "Campaign Rollout", description: "Launch coordinated creative, ads, and landing destinations." },
        { step: "04", title: "Ongoing Refinement", description: "Review quality signals and optimise systematically." },
      ],
      faqs: [
        {
          question: "How do you connect digital marketing with our website?",
          answer:
            "Because we handle web design, CRO, and marketing together, we tighten landing pages, tracking, and forms alongside your campaigns.",
        },
      ],
      relatedProjectSlugs: ["aurelle-studio", "northstar-consulting"],
      displayOrder: 7,
    },
    {
      name: "Meta Advertising",
      slug: "meta-ads",
      category: "DIGITAL_MARKETING",
      shortDescription:
        "Structured Facebook and Instagram ad campaigns built on disciplined creative testing and conversion tracking.",
      fullDescription:
        "We plan, launch, and optimise Meta advertising across Instagram and Facebook — pairing clear audience structure and creative hypotheses with accurate conversion tracking.",
      heroHeading: "Meta campaigns engineered for qualified demand and clear feedback.",
      heroDescription:
        "Full-funnel Instagram and Facebook acquisition for e-commerce brands and lead-focused businesses.",
      targetAudience: [
        "Beauty, skincare, fashion, and lifestyle e-commerce brands",
        "Service businesses generating high-intent enquiries",
        "Brands launching new products or regional campaigns",
      ],
      problemsAddressed: [
        "Boosted posts and ad sets running without conversion strategy",
        "Creative fatigue causing rising acquisition costs",
        "Unreliable pixel and Conversion API measurement",
      ],
      methodology: [
        { title: "Tracking Foundation", description: "Verifying pixel events, domain verification, and funnel attribution." },
        { title: "Creative & Angle Testing", description: "Testing distinct buyer hooks, product demos, and value propositions." },
        { title: "Landing Page Coordination", description: "Routing ad traffic to tailored landing or collection experiences." },
      ],
      deliverables: [
        "Meta Business & tracking configuration audit",
        "Full-funnel campaign structure (prospecting & retargeting)",
        "Creative brief frameworks & ad copy variations",
        "Ongoing bid, audience, and creative optimisation",
      ],
      benefits: [
        "Disciplined creative learning cycles",
        "Clear separation between awareness and conversion performance",
        "Tighter alignment with landing and storefront UX",
      ],
      process: [
        { step: "01", title: "Account & Tracking Audit", description: "Inspect historical data, pixel setup, and funnel leaks." },
        { step: "02", title: "Creative & Audience Strategy", description: "Map angles, formats, and destination pages." },
        { step: "03", title: "Launch & Testing", description: "Deploy structured ad sets with clean naming and tracking." },
        { step: "04", title: "Weekly Iteration", description: "Retire underperformers and scale winning angles." },
      ],
      faqs: [
        {
          question: "Do you handle Meta ad creative direction too?",
          answer:
            "Yes. We provide creative strategy, hooks, copy, and visual framing guidelines so ads match your brand and destination pages.",
        },
      ],
      relatedProjectSlugs: ["velora-beauty"],
      displayOrder: 8,
    },
    {
      name: "Google Advertising",
      slug: "google-ads",
      category: "DIGITAL_MARKETING",
      shortDescription:
        "Intent-driven Google Search and Shopping campaigns built to capture buyers actively looking for solutions.",
      fullDescription:
        "Capture high-intent search demand with tightly structured Google Ads campaigns, negative keyword discipline, Shopping feed hygiene, and dedicated landing pages.",
      heroHeading: "Reach buyers the moment they actively search for what you offer.",
      heroDescription:
        "Targeted Search, Shopping, and lead generation campaigns structured to minimise wasted clicks and maximise qualified conversions.",
      targetAudience: [
        "B2B service providers and consultants",
        "E-commerce merchants scaling Google Shopping",
        "Businesses expanding into competitive regional markets",
      ],
      problemsAddressed: [
        "Broad-match keyword budgets leaking into irrelevant search queries",
        "Disorganised Google Shopping product feeds",
        "Lack of conversion-level tracking across calls and enquiry forms",
      ],
      methodology: [
        { title: "High-Intent Keyword Mapping", description: "Grouping commercial-intent search terms with tight message match." },
        { title: "Negative Keyword Hygiene", description: "Continuously pruning non-commercial queries to protect spend." },
        { title: "Conversion-Synced Landing Pages", description: "Connecting ad groups directly to relevant offer pages." },
      ],
      deliverables: [
        "Keyword research & campaign architecture",
        "Search & Shopping campaign setup and feed review",
        "Conversion tracking & GA4 goal alignment",
        "Ongoing search-term audits and bid refinements",
      ],
      benefits: [
        "High-intent traffic from active problem-aware buyers",
        "Cleaner spend efficiency through negative-keyword discipline",
        "Measurable cost-per-enquiry or purchase tracking",
      ],
      process: [
        { step: "01", title: "Search Demand Research", description: "Identify high-intent keyword clusters and competition." },
        { step: "02", title: "Account Structure & Tracking", description: "Configure conversion actions and campaign segmentation." },
        { step: "03", title: "Campaign Launch", description: "Publish tailored ad copy, extensions, and landing links." },
        { step: "04", title: "Continuous Pruning & Scaling", description: "Refine search terms, bids, and landing conversion." },
      ],
      faqs: [
        {
          question: "Should we run Google Ads or Meta Ads first?",
          answer:
            "Google Ads excels when buyers already search for your category; Meta Ads excels at creating demand visually. We advise based on your offer and market maturity.",
        },
      ],
      relatedProjectSlugs: ["northstar-consulting"],
      displayOrder: 9,
    },
    {
      name: "Social Media Marketing",
      slug: "social-media-marketing",
      category: "DIGITAL_MARKETING",
      shortDescription:
        "Cohesive social media strategy and content systems that build brand recognition and support acquisition.",
      fullDescription:
        "We treat social media as a brand-building and demand-supporting channel — anchored in consistent visual standards, clear messaging pillars, and purposeful distribution.",
      heroHeading: "Consistent, brand-true social presence aligned with growth goals.",
      heroDescription:
        "Strategic content pillars, editorial calendars, and community alignment designed to reinforce trust across your buyer journey.",
      targetAudience: [
        "Consumer & lifestyle brands",
        "Service businesses strengthening market credibility",
        "Founders seeking structured content operations",
      ],
      problemsAddressed: [
        "Inconsistent posting with no strategic link to business priorities",
        "Disconnect between social visual tone and website experience",
        "Content created without audience or funnel clarity",
      ],
      methodology: [
        { title: "Content Pillar Definition", description: "Establishing recurring themes across authority, proof, product, and education." },
        { title: "Visual System Alignment", description: "Ensuring social templates mirror brand typography and art direction." },
        { title: "Distribution & Feedback", description: "Connecting organic insights to paid creative and website content." },
      ],
      deliverables: [
        "Channel strategy and content pillar playbook",
        "Editorial calendar & creative templates",
        "Publishing cadence and engagement review",
      ],
      benefits: [
        "Stronger brand recall across prospects researching your company",
        "Cohesive visual quality matching your website",
        "Steady library of creative assets usable across campaigns",
      ],
      process: [
        { step: "01", title: "Brand & Channel Audit", description: "Review voice, visual standards, and current channels." },
        { step: "02", title: "Content System Design", description: "Build pillars, formats, and repeatable templates." },
        { step: "03", title: "Production & Scheduling", description: "Execute planned editorial calendars smoothly." },
        { step: "04", title: "Performance Review", description: "Track resonance and refine content themes." },
      ],
      faqs: [
        {
          question: "How is social media integrated with the rest of our growth strategy?",
          answer:
            "We align social messaging directly with your site launches, insights articles, and paid campaigns rather than operating in isolation.",
        },
      ],
      relatedProjectSlugs: ["velora-beauty", "aurelle-studio"],
      displayOrder: 10,
    },
    {
      name: "Search Engine Optimisation (SEO)",
      slug: "seo",
      category: "SEO_GROWTH",
      shortDescription:
        "Technical SEO, on-page architecture, and search-aligned content built for durable organic visibility.",
      fullDescription:
        "Sustainable organic growth requires clean technical foundations, clear information hierarchy, and genuinely useful pages mapped to real buyer search intent.",
      heroHeading: "Build durable search visibility grounded in technical clarity.",
      heroDescription:
        "Technical audits, keyword architecture, collection/service page optimisation, and editorial SEO built for long-term compounding traffic.",
      targetAudience: [
        "E-commerce brands expanding non-branded collection traffic",
        "Service providers targeting commercial search queries",
        "Businesses undergoing redesigns or platform migrations",
      ],
      problemsAddressed: [
        "Crawlability issues, duplicate URLs, and slow mobile templates",
        "Service or collection pages missing clear search intent targeting",
        "Traffic drops caused by unmapped URL changes during redesigns",
      ],
      methodology: [
        { title: "Technical Foundation Audit", description: "Resolving indexing, canonicals, sitemaps, semantic HTML, and speed bottlenecks." },
        { title: "Commercial Keyword Mapping", description: "Assigning clear search topics to collections, services, and insight articles." },
        { title: "On-Page & Internal Linking", description: "Strengthening topical relevance and user navigation simultaneously." },
      ],
      deliverables: [
        "Technical SEO & Core Web Vitals audit",
        "Keyword & page-mapping blueprint",
        "On-page metadata, headings, and structured data implementation",
        "Internal linking and content optimisation guidance",
      ],
      benefits: [
        "Compounding organic acquisition less dependent on ad auctions",
        "Cleaner site architecture that improves both search bots and human UX",
        "Safe site migrations that preserve earned rankings",
      ],
      process: [
        { step: "01", title: "Technical & Search Audit", description: "Assess crawl health, speed, and existing visibility." },
        { step: "02", title: "Keyword & Content Plan", description: "Prioritise high-intent commercial and educational topics." },
        { step: "03", title: "On-Site Implementation", description: "Ship technical fixes, metadata, and optimised pages." },
        { step: "04", title: "Monitoring & Expansion", description: "Track indexing, search queries, and conversion paths." },
      ],
      faqs: [
        {
          question: "Do you handle technical SEO during a website or Shopify redesign?",
          answer:
            "Yes. Redirect mapping, URL continuity, metadata migration, and structured data checks are built into our web development process.",
        },
      ],
      relatedProjectSlugs: ["velora-beauty", "northstar-consulting"],
      displayOrder: 11,
    },
    {
      name: "Conversion Rate Optimisation (CRO)",
      slug: "conversion-optimisation",
      category: "SEO_GROWTH",
      shortDescription:
        "Data-informed UX audits, hypothesis testing, and page improvements that convert more existing traffic.",
      fullDescription:
        "Before spending more to acquire traffic, fix what leaks conversion on your existing site. We diagnose friction across product pages, landing funnels, and enquiry forms.",
      heroHeading: "Capture more value from the visitors you already earn.",
      heroDescription:
        "Structured UX diagnostics, checkout and form friction removal, messaging clarity improvements, and disciplined page optimisation.",
      targetAudience: [
        "E-commerce stores with healthy traffic but soft cart/checkout rates",
        "Businesses paying for ads whose landing pages under-convert",
        "Organisations wanting higher quality from inbound enquiry forms",
      ],
      problemsAddressed: [
        "High product-page or service-page drop-off rates",
        "Unclear value propositions and buried calls to action",
        "Multi-field enquiry forms that overwhelm prospects",
      ],
      methodology: [
        { title: "Funnel & Friction Diagnostics", description: "Reviewing analytics drop-offs, mobile layouts, and buyer comprehension." },
        { title: "Prioritised Hypothesis Backlog", description: "Ranking UX and messaging changes by expected impact and effort." },
        { title: "Implementation & Verification", description: "Shipping cleaner layouts, clearer proof placement, and measuring behaviour." },
      ],
      deliverables: [
        "Full UX & conversion heuristic audit",
        "Page-by-page friction and messaging recommendations",
        "Redesigned key conversion sections, PDP modules, or forms",
        "Analytics event tracking verification",
      ],
      benefits: [
        "Higher return from existing organic and paid visitors",
        "Clearer customer understanding and stronger buyer confidence",
        "Repeatable optimisation rhythm rather than guesswork",
      ],
      process: [
        { step: "01", title: "Analytics & UX Audit", description: "Identify key drop-off points across devices." },
        { step: "02", title: "Hypothesis Roadmap", description: "Prioritise high-leverage UI and copy improvements." },
        { step: "03", title: "Design & Build Updates", description: "Implement cleaner flows and clearer CTA pathways." },
        { step: "04", title: "Measure & Refine", description: "Validate behavioural improvements post-release." },
      ],
      faqs: [
        {
          question: "Can CRO be performed without a complete website rebuild?",
          answer:
            "Yes. Targeted upgrades to hero hierarchy, product pages, carts, landing pages, and enquiry forms often improve conversion without full replatforming.",
        },
      ],
      relatedProjectSlugs: ["velora-beauty", "aurelle-studio"],
      displayOrder: 12,
    },
  ];

  for (const svc of services) {
    await prisma.service.upsert({
      where: { slug: svc.slug },
      update: {
        name: svc.name,
        category: svc.category,
        shortDescription: svc.shortDescription,
        fullDescription: svc.fullDescription,
        heroHeading: svc.heroHeading,
        heroDescription: svc.heroDescription,
        targetAudience: JSON.stringify(svc.targetAudience),
        problemsAddressed: JSON.stringify(svc.problemsAddressed),
        methodology: JSON.stringify(svc.methodology),
        deliverables: JSON.stringify(svc.deliverables),
        benefits: JSON.stringify(svc.benefits),
        process: JSON.stringify(svc.process),
        faqs: JSON.stringify(svc.faqs),
        relatedProjectSlugs: JSON.stringify(svc.relatedProjectSlugs),
        displayOrder: svc.displayOrder,
        seoTitle: `${svc.name} | Nexora`,
        seoDescription: svc.shortDescription,
        status: "PUBLISHED",
      },
      create: {
        name: svc.name,
        slug: svc.slug,
        category: svc.category,
        shortDescription: svc.shortDescription,
        fullDescription: svc.fullDescription,
        heroHeading: svc.heroHeading,
        heroDescription: svc.heroDescription,
        targetAudience: JSON.stringify(svc.targetAudience),
        problemsAddressed: JSON.stringify(svc.problemsAddressed),
        methodology: JSON.stringify(svc.methodology),
        deliverables: JSON.stringify(svc.deliverables),
        benefits: JSON.stringify(svc.benefits),
        process: JSON.stringify(svc.process),
        faqs: JSON.stringify(svc.faqs),
        relatedProjectSlugs: JSON.stringify(svc.relatedProjectSlugs),
        displayOrder: svc.displayOrder,
        seoTitle: `${svc.name} | Nexora`,
        seoDescription: svc.shortDescription,
        status: "PUBLISHED",
      },
    });
  }

  // 4. Solutions (2 Flagship Solutions)
  const solutions = [
    {
      name: "E-commerce Growth",
      slug: "ecommerce-growth",
      audience: "ECOMMERCE",
      badge: "MARKET PATHWAY A",
      shortDescription:
        "Connected Shopify storefronts, conversion architecture, Klaviyo retention automation, and acquisition systems built for online retailers.",
      heroHeading: "Build an online store designed to do more than look good.",
      heroSubheading:
        "Storefront experience, customer acquisition, conversion, and retention engineered as one connected e-commerce system.",
      heroDescription:
        "Designed for Shopify brands, beauty and skincare labels, fashion retailers, wellness companies, and growing direct-to-consumer businesses.",
      mainChallenges: [
        {
          title: "Attractive storefronts that struggle to convert",
          description:
            "Generic templates or cluttered product pages fail to answer buyer questions or guide confident add-to-cart decisions.",
        },
        {
          title: "One-and-done customer acquisition",
          description:
            "Relying solely on paid traffic without lifecycle email flows leaves substantial repeat purchase value untapped.",
        },
        {
          title: "Disconnected store, email, and ad channels",
          description:
            "When creative, landing pages, and Klaviyo flows are built separately, friction undermines return on effort.",
        },
      ],
      methodology: [
        {
          title: "1. Storefront Conversion Foundation",
          description:
            "Structure navigation, collections, product pages, and mobile cart flow around clarity and buying confidence.",
        },
        {
          title: "2. Automated Lifecycle Retention",
          description:
            "Connect Klaviyo to storefront events so welcome, cart recovery, browse abandonment, post-purchase, and win-back flows work continuously.",
        },
        {
          title: "3. Demand & Search Compounding",
          description:
            "Pair technical e-commerce SEO with Meta and Google campaigns aimed directly at conversion-ready pages.",
        },
      ],
      packages: [
        {
          name: "A. E-commerce Launch System",
          summary: "For businesses preparing to launch an online store with confidence.",
          components: [
            "Shopify store strategy",
            "Store design and development",
            "Product and collection structure",
            "Responsive storefront",
            "Essential integrations",
            "Conversion-focused layouts",
            "Basic SEO configuration",
            "Launch preparation",
          ],
        },
        {
          name: "B. E-commerce Optimisation System",
          summary: "For businesses with an existing store seeking stronger conversion.",
          components: [
            "Shopify store audit",
            "Website redesign",
            "User experience improvements",
            "Product page optimisation",
            "Checkout experience review",
            "Conversion optimisation",
            "Performance improvements",
          ],
        },
        {
          name: "C. Customer Retention System",
          summary: "For brands looking to deepen relationships and repeat orders.",
          components: [
            "Klaviyo integration",
            "Welcome automation",
            "Abandoned cart automation",
            "Browse abandonment automation",
            "Post-purchase automation",
            "Win-back automation",
            "Segmentation",
            "Email campaign management",
          ],
        },
      ],
      includedServiceSlugs: [
        "shopify-development",
        "klaviyo-automation",
        "email-marketing",
        "conversion-optimisation",
        "meta-ads",
        "seo",
      ],
      deliverables: [
        "Configurable scope tailored to launch, optimisation, or retention",
        "Shopify storefront strategy & responsive implementation",
        "Klaviyo retention flows & subscriber segmentation",
        "Technical e-commerce SEO & analytics tracking",
        "Optional Meta/Google acquisition integration",
      ],
      faqs: [
        {
          question: "Are all components in every package included automatically?",
          answer:
            "No — our solutions are configurable. During discovery, we scope only the systems and deliverables that match your store's current stage and priorities.",
        },
        {
          question: "Can we start with Shopify optimisation before adding Klaviyo or paid ads?",
          answer:
            "Yes. Many brands tighten storefront conversion first, then layer retention automation and paid acquisition cleanly on top.",
        },
      ],
      ctaLabel: "Grow My E-commerce Business",
      ctaHref: "/start-a-project?audience=ecommerce",
      displayOrder: 1,
    },
    {
      name: "Business Growth",
      slug: "business-growth",
      audience: "BUSINESS",
      badge: "MARKET PATHWAY B",
      shortDescription:
        "High-credibility websites, dedicated landing pages, SEO, and targeted lead generation systems for ambitious organisations.",
      heroHeading: "Build a stronger digital presence. Attract better opportunities.",
      heroSubheading:
        "Unify brand positioning, website experience, search visibility, and lead capture into a coherent acquisition engine.",
      heroDescription:
        "Built for professional service providers, consultants, startups, SMEs, and established organisations entering new markets.",
      mainChallenges: [
        {
          title: "Websites that look fine but fail to generate enquiries",
          description:
            "Without clear positioning, structured proof, and purposeful calls to action, visitors browse briefly and leave.",
        },
        {
          title: "Advertising without conversion-ready destinations",
          description:
            "Sending search or social clicks to generic pages lowers lead quality and increases acquisition costs.",
        },
        {
          title: "Hard-to-manage websites limiting marketing agility",
          description:
            "Teams get stuck waiting on developers to launch new landing pages, service updates, or insights.",
        },
      ],
      methodology: [
        {
          title: "1. Positioning & Credibility Architecture",
          description:
            "Clarify who you serve, the problems you solve, and why prospective clients should engage.",
        },
        {
          title: "2. Conversion-Ready Digital Infrastructure",
          description:
            "Build clean WordPress or custom websites paired with focused campaign landing pages and structured enquiry forms.",
        },
        {
          title: "3. Search & Demand Activation",
          description:
            "Combine technical SEO, helpful editorial insights, Google Ads, and Meta campaigns to capture qualified pipeline.",
        },
      ],
      packages: [
        {
          name: "A. Business Launch System",
          summary: "For new or repositioning businesses establishing digital authority.",
          components: [
            "Business website strategy",
            "WordPress website design and development",
            "Brand-aligned website experience",
            "Service pages",
            "Contact and enquiry forms",
            "Responsive implementation",
            "Essential SEO configuration",
          ],
        },
        {
          name: "B. Lead Generation System",
          summary: "For organisations focused on capturing and qualifying prospects.",
          components: [
            "Landing page development",
            "Lead generation strategy",
            "Conversion-focused messaging",
            "Meta advertising",
            "Google advertising",
            "Enquiry form optimisation",
            "Lead capture setup",
          ],
        },
        {
          name: "C. Digital Growth System",
          summary: "For businesses improving end-to-end digital presence and pipeline.",
          components: [
            "Website optimisation",
            "SEO",
            "Social media marketing",
            "Paid advertising",
            "Landing page optimisation",
            "Lead generation",
            "Performance monitoring",
          ],
        },
      ],
      includedServiceSlugs: [
        "wordpress-development",
        "website-design",
        "landing-page-development",
        "digital-marketing",
        "google-ads",
        "seo",
      ],
      deliverables: [
        "Configurable engagement tailored to launch, lead gen, or full growth",
        "Strategy-led business website or WordPress build",
        "Dedicated conversion landing pages & enquiry flows",
        "SEO foundations, analytics tracking, and optional ad campaigns",
      ],
      faqs: [
        {
          question: "How do you make solutions configurable rather than one-size-fits-all?",
          answer:
            "We map your commercial goals first, then assemble only the website, landing page, SEO, or advertising components your business actually needs right now.",
        },
      ],
      ctaLabel: "Build My Business Growth System",
      ctaHref: "/start-a-project?audience=business",
      displayOrder: 2,
    },
  ];

  for (const sol of solutions) {
    await prisma.solution.upsert({
      where: { slug: sol.slug },
      update: {
        name: sol.name,
        audience: sol.audience,
        badge: sol.badge,
        shortDescription: sol.shortDescription,
        heroHeading: sol.heroHeading,
        heroSubheading: sol.heroSubheading,
        heroDescription: sol.heroDescription,
        mainChallenges: JSON.stringify(sol.mainChallenges),
        methodology: JSON.stringify(sol.methodology),
        packages: JSON.stringify(sol.packages),
        includedServiceSlugs: JSON.stringify(sol.includedServiceSlugs),
        deliverables: JSON.stringify(sol.deliverables),
        faqs: JSON.stringify(sol.faqs),
        ctaLabel: sol.ctaLabel,
        ctaHref: sol.ctaHref,
        seoTitle: `${sol.name} | Nexora`,
        seoDescription: sol.shortDescription,
        displayOrder: sol.displayOrder,
        status: "PUBLISHED",
      },
      create: {
        name: sol.name,
        slug: sol.slug,
        audience: sol.audience,
        badge: sol.badge,
        shortDescription: sol.shortDescription,
        heroHeading: sol.heroHeading,
        heroSubheading: sol.heroSubheading,
        heroDescription: sol.heroDescription,
        mainChallenges: JSON.stringify(sol.mainChallenges),
        methodology: JSON.stringify(sol.methodology),
        packages: JSON.stringify(sol.packages),
        includedServiceSlugs: JSON.stringify(sol.includedServiceSlugs),
        deliverables: JSON.stringify(sol.deliverables),
        faqs: JSON.stringify(sol.faqs),
        ctaLabel: sol.ctaLabel,
        ctaHref: sol.ctaHref,
        seoTitle: `${sol.name} | Nexora`,
        seoDescription: sol.shortDescription,
        displayOrder: sol.displayOrder,
        status: "PUBLISHED",
      },
    });
  }

  // 5. Projects (The 3 PRD Concept Projects — strictly classified as CONCEPT)
  const projects = [
    {
      name: "VELORA BEAUTY",
      slug: "velora-beauty",
      classification: "CONCEPT",
      industry: "Beauty & Skincare",
      audienceSegment: "ECOMMERCE",
      platform: "Shopify",
      projectType: "E-commerce",
      shortDescription:
        "A premium beauty and skincare e-commerce storefront concept engineered for editorial product storytelling and high-clarity mobile purchasing.",
      overview:
        "Velora Beauty is an agency concept project demonstrating how modern botanical skincare brands can elevate digital merchandising without sacrificing fast mobile usability or checkout clarity.",
      challenge:
        "Skincare shoppers often face overwhelming product assortments, unclear ingredient benefits, and cluttered product pages that hesitate to guide regimen selection.",
      objectives: [
        "Present clinical and botanical formulations with calm editorial authority",
        "Simplify collection discovery across skin goals and product steps",
        "Design modular product detail pages and a frictionless slide-out cart",
      ],
      strategy:
        "Pair editorial brand pacing on the homepage with structured skincare benefit tags, transparent ingredient breakdowns, regimen pairing modules, and mobile-thumb-friendly variant selection.",
      implementation:
        "Designed as a modular Shopify storefront architecture encompassing homepage merchandising, filtered collection templates, benefit-led product detail pages, slide-cart cross-sells, and responsive layouts across all breakpoints. (Note: Concept project — no live client sales metrics are claimed.)",
      deliverables: [
        "Homepage merchandising architecture",
        "Collection filtering & product presentation system",
        "Product detail page templates",
        "Slide-out shopping cart UX",
        "Responsive mobile & desktop storefront system",
      ],
      coverImage: "/images/work/velora-beauty.jpg",
      gallery: [
        {
          url: "/images/work/velora-beauty.jpg",
          caption: "Velora Beauty Shopify storefront & botanical skincare packaging concept",
          alt: "Velora Beauty Shopify storefront concept photograph",
        },
        {
          url: "/images/work/velora-beauty.svg",
          caption: "PDP system, slide-cart cross-sell & collection hierarchy blueprint",
          alt: "Velora Beauty architecture wireframe",
        },
      ],
      beforeAfter: {
        beforeLabel: "Typical Theme Friction",
        beforeSummary:
          "Dense product grids, generic hero banners, and hidden regimen guidance forcing shoppers to hunt across tabs.",
        afterLabel: "Velora Concept System",
        afterSummary:
          "Guided skin-concern filtering, scannable formulation proof blocks, and an integrated routine slide-cart.",
      },
      outcomes: [
        "Demonstrates a repeatable Shopify product presentation system for skincare brands",
        "Establishes clear visual separation between editorial storytelling and conversion triggers",
        "Concept showcase only — ready to adapt to live brand catalogs",
      ],
      relatedServiceSlugs: [
        "shopify-development",
        "website-design",
        "conversion-optimisation",
      ],
      featured: true,
      displayOrder: 1,
    },
    {
      name: "AURELLE STUDIO",
      slug: "aurelle-studio",
      classification: "CONCEPT",
      industry: "Fashion & Lifestyle",
      audienceSegment: "ECOMMERCE",
      platform: "Shopify & Klaviyo",
      projectType: "Email Marketing",
      shortDescription:
        "An editorial fashion storefront concept paired with an end-to-end Klaviyo lifecycle automation architecture.",
      overview:
        "Aurelle Studio explores how contemporary fashion and lifestyle brands can connect lookbook-led Shopify shopping with automated customer lifecycle journeys in Klaviyo.",
      challenge:
        "Fashion brands frequently invest heavily in visual lookbooks while neglecting post-visit retention, leading to single-session traffic leakage and unsegmented broadcast emails.",
      objectives: [
        "Unify editorial lookbook browsing with quick-add shopping UX",
        "Map behavioural storefront triggers to dedicated Klaviyo lifecycle journeys",
        "Balance brand warmth with automated cart recovery and post-purchase education",
      ],
      strategy:
        "Connect clean collection architecture and quick-size selection in Shopify directly to four structured lifecycle flows: Welcome, Abandoned Cart, Post-Purchase Care, and Win-Back.",
      implementation:
        "Built as an integrated storefront and retention blueprint showcasing how visual brand consistency carries from lookbook product cards into inbox storytelling. (Note: Concept project — no live Klaviyo revenue data is claimed.)",
      deliverables: [
        "Shopify editorial storefront concept",
        "Welcome email automation flow",
        "Abandoned cart & browse recovery blueprint",
        "Post-purchase garment care sequence",
        "Lapsed-customer win-back automation",
      ],
      coverImage: "/images/work/aurelle-studio.jpg",
      gallery: [
        {
          url: "/images/work/aurelle-studio.jpg",
          caption: "Aurelle Studio editorial lookbook & minimal digital storefront concept",
          alt: "Aurelle Studio fashion storefront concept photograph",
        },
        {
          url: "/images/work/aurelle-studio.svg",
          caption: "Connected Shopify storefront & 4-flow Klaviyo lifecycle architecture",
          alt: "Aurelle Studio Klaviyo automation blueprint",
        },
      ],
      beforeAfter: {
        beforeLabel: "Disconnected Stack",
        beforeSummary:
          "Standalone storefront and sporadic newsletter blasts disconnected from shopper browse and purchase stages.",
        afterLabel: "Aurelle Lifecycle Blueprint",
        afterSummary:
          "Behaviour-triggered flows aligning lookbook browsing, cart recovery, and post-purchase loyalty.",
      },
      outcomes: [
        "Illustrates unified visual continuity across storefront and email",
        "Provides a clear four-flow retention blueprint ready for Klaviyo implementation",
        "Concept showcase only — zero fabricated revenue claims",
      ],
      relatedServiceSlugs: [
        "shopify-development",
        "klaviyo-automation",
        "email-marketing",
      ],
      featured: true,
      displayOrder: 2,
    },
    {
      name: "NORTHSTAR CONSULTING",
      slug: "northstar-consulting",
      classification: "CONCEPT",
      industry: "Professional Services",
      audienceSegment: "BUSINESS",
      platform: "WordPress",
      projectType: "WordPress",
      shortDescription:
        "An authoritative B2B consulting website concept designed to translate complex advisory expertise into qualified client enquiries.",
      overview:
        "Northstar Consulting demonstrates how management, operational, and professional service firms can move past static corporate brochures toward structured lead-generation websites.",
      challenge:
        "Many advisory and B2B service sites bury core capabilities behind vague copy and generic contact forms that fail to qualify prospective engagements.",
      objectives: [
        "Establish executive-level clarity across homepage and service architecture",
        "Connect practice-area pages directly to structured consultation enquiries",
        "Design a clean, modular WordPress structure manageable without technical friction",
      ],
      strategy:
        "Combine crisp editorial typography, clear practice-area framing, structured trust principles, and multi-field enquiry capture tuned for B2B decision-makers.",
      implementation:
        "Architected as a modular WordPress site system spanning Homepage, Services, About, Contact, and guided enquiry workflows across desktop and mobile viewports. (Note: Concept project — no live lead volume is claimed.)",
      deliverables: [
        "Homepage positioning architecture",
        "Structured Services practice-area templates",
        "Editorial About & capability layout",
        "Contact & guided enquiry form UX",
        "Responsive WordPress implementation blueprint",
      ],
      coverImage: "/images/work/northstar-consulting.svg",
      gallery: [
        {
          url: "/images/work/northstar-consulting.svg",
          caption: "B2B advisory homepage & lead-qualification architecture (Concept Showcase)",
          alt: "Northstar Consulting WordPress concept website",
        },
      ],
      beforeAfter: {
        beforeLabel: "Legacy Brochure Site",
        beforeSummary:
          "Generic corporate copy, buried practice links, and a bare email link with zero qualification context.",
        afterLabel: "Northstar Lead System",
        afterSummary:
          "Problem-first service architecture paired with clear consultation CTAs and structured enquiry intake.",
      },
      outcomes: [
        "Showcases editorial clarity tailored to B2B consulting buyers",
        "Demonstrates clean alignment between service pages and enquiry capture",
        "Concept showcase only — no unverified client metrics claimed",
      ],
      relatedServiceSlugs: [
        "wordpress-development",
        "website-design",
        "landing-page-development",
        "seo",
      ],
      featured: true,
      displayOrder: 3,
    },
  ];

  for (const proj of projects) {
    await prisma.project.upsert({
      where: { slug: proj.slug },
      update: {
        name: proj.name,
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
        seoTitle: `${proj.name} (${proj.classification} Case Study) | Nexora`,
        seoDescription: proj.shortDescription,
        status: "PUBLISHED",
      },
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
        seoTitle: `${proj.name} (${proj.classification} Case Study) | Nexora`,
        seoDescription: proj.shortDescription,
        status: "PUBLISHED",
      },
    });
  }

  // 6. Testimonial Templates (Seeded strictly as DRAFT + unapproved per PRD 14.8 & 28)
  const existingTestimonials = await prisma.testimonial.count();
  if (existingTestimonials === 0) {
    await prisma.testimonial.createMany({
      data: [
        {
          customerName: "[Template — Website Development Client]",
          company: "[Confirm Real Company Before Publishing]",
          role: "[Approved Role]",
          industry: "Professional Services",
          audienceSegment: "BUSINESS",
          serviceCategories: JSON.stringify(["Website Development"]),
          quoteText:
            "[Content Template Only] Replace this draft with an approved quote describing clarity, collaboration, and business website impact before marking Approved & Published.",
          featured: false,
          permissionConfirmed: false,
          approvalStatus: "PENDING",
          status: "DRAFT",
        },
        {
          customerName: "[Template — Shopify Development Client]",
          company: "[Confirm Real Brand Before Publishing]",
          role: "[Approved Role]",
          industry: "Beauty & Skincare",
          audienceSegment: "ECOMMERCE",
          serviceCategories: JSON.stringify(["Shopify Development"]),
          quoteText:
            "[Content Template Only] Replace with a genuine, client-approved Shopify storefront review before publishing.",
          featured: false,
          permissionConfirmed: false,
          approvalStatus: "PENDING",
          status: "DRAFT",
        },
        {
          customerName: "[Template — Email Marketing Client]",
          company: "[Confirm Real Brand Before Publishing]",
          role: "[Approved Role]",
          industry: "Fashion & Lifestyle",
          audienceSegment: "ECOMMERCE",
          serviceCategories: JSON.stringify(["Email Marketing"]),
          quoteText:
            "[Content Template Only] Replace with a genuine, client-approved Klaviyo or lifecycle email testimonial before publishing.",
          featured: false,
          permissionConfirmed: false,
          approvalStatus: "PENDING",
          status: "DRAFT",
        },
        {
          customerName: "[Template — Digital Marketing Client]",
          company: "[Confirm Real Company Before Publishing]",
          role: "[Approved Role]",
          industry: "B2B Services",
          audienceSegment: "BUSINESS",
          serviceCategories: JSON.stringify(["Digital Marketing"]),
          quoteText:
            "[Content Template Only] Replace with a genuine, client-approved paid acquisition or digital growth review before publishing.",
          featured: false,
          permissionConfirmed: false,
          approvalStatus: "PENDING",
          status: "DRAFT",
        },
      ],
    });
  }

  // 7. Metric Governance Template (Seeded strictly as DRAFT + unapproved per PRD 28.4)
  const existingMetrics = await prisma.metric.count();
  if (existingMetrics === 0) {
    await prisma.metric.create({
      data: {
        name: "[Draft Metric Template — Verified Engagement]",
        value: "0%",
        unit: "Template",
        category: "ECOMMERCE",
        baseline: "Document pre-project baseline before publishing",
        measurementPeriod: "e.g. 90 days post-launch",
        measurementMethod: "e.g. GA4 + Shopify Analytics verified export",
        evidenceReference: "",
        permissionConfirmed: false,
        status: "DRAFT",
      },
    });
  }

  // 8. Articles (3 substantive editorial articles)
  const articles = [
    {
      title: "High-Converting Shopify Architecture: Beyond Aesthetic Storefronts",
      slug: "high-converting-shopify-architecture",
      author: "Nexora Editorial Team",
      category: "E-commerce",
      coverImage: "/images/insights/shopify-conversion.svg",
      summary:
        "Why visual polish alone rarely moves conversion rates — and how product discovery, PDP clarity, and cart architecture work together on Shopify.",
      readTimeMinutes: 6,
      featured: true,
      relatedArticleSlugs: ["klaviyo-lifecycle-automation-blueprint"],
      ctaTitle: "Evaluating your Shopify storefront architecture?",
      ctaDescription:
        "Explore how our E-commerce Growth system aligns UX, speed, and retention.",
      ctaLabel: "Explore E-commerce Growth",
      ctaHref: "/solutions/ecommerce-growth",
      content: `## Why Visual Polish Isn't Enough

Many online retailers invest months refining brand photography and typography, yet conversion still lags behind expectations. The gap is rarely aesthetic taste — it is structural friction along the decision path.

A high-converting Shopify storefront acts as a calm, persuasive guide. Every section answers a silent question in the shopper's mind: *Is this product for me? What makes it credible? How quickly can I evaluate options and check out?*

## 1. Collection Architecture Built Around Buyer Intent

Shoppers rarely think in internal SKU categories. Organising navigation by **skin goal, use case, collection story, or bestsellers** shortens the path from landing to product discovery.

- Keep top-level navigation scannable and focused on primary product pathways.
- Pair collection headers with clear visual filters on mobile.
- Avoid forcing visitors through multiple clicks just to view price and key benefits.

## 2. Product Detail Pages That Resolve Doubt

Your product detail page (PDP) is your primary salesperson. Strong PDPs balance inspiration above the fold with structured proof below:

1. **Clear title, concise benefit summary, and legible pricing.**
2. **Accessible variant selectors** with immediate stock clarity.
3. **Scannable ingredient, material, or sizing breakdowns** inside clean accordions.
4. **Shipping, returns, and support reassurance** placed close to the add-to-cart action.

## 3. Frictionless Cart & Lifecycle Continuity

The cart drawer should confirm selection clearly, surface helpful routine pairings without feeling pushy, and transition seamlessly into checkout. Once a shopper engages or purchases, connected Klaviyo events ensure the relationship continues well beyond the first session.`,
    },
    {
      title: "Lifecycle Email Automation Blueprint for DTC Retention",
      slug: "klaviyo-lifecycle-automation-blueprint",
      author: "Nexora Editorial Team",
      category: "Email & Retention",
      coverImage: "/images/insights/klaviyo-lifecycle.svg",
      summary:
        "A practical breakdown of the five core Klaviyo automations every direct-to-consumer store needs before scaling ad spend.",
      readTimeMinutes: 7,
      featured: true,
      relatedArticleSlugs: ["high-converting-shopify-architecture"],
      ctaTitle: "Want automated flows tailored to your storefront?",
      ctaDescription:
        "See how we implement Klaviyo integrations, segmentation, and lifecycle journeys.",
      ctaLabel: "View Klaviyo Automation",
      ctaHref: "/services/klaviyo-automation",
      content: `## Why Retention Protects Acquisition Economics

Rising paid media costs mean single-order profitability is harder to sustain in isolation. Lifecycle email automation converts existing attention and first-time buyers into long-term customer equity without increasing ad spend.

## The Five Core Flows

### 1. Welcome Sequence
Introduce your brand philosophy, highlight hero entry products, and guide subscribers toward their first confident purchase rather than relying purely on urgency blasts.

### 2. Browse Abandonment
When a subscriber views a product without adding to cart, send a helpful follow-up reinforcing product benefits, care instructions, or category alternatives.

### 3. Abandoned Cart Recovery
Split flows logically between first-time shoppers and repeat buyers. Address practical barriers — shipping clarity, sizing questions, or product comparisons — before introducing any incentive.

### 4. Post-Purchase Onboarding
The window immediately after checkout shapes repeat purchase intent. Confirm what happens next, share product usage tips so customers experience real value, and invite authentic feedback at the right moment.

### 5. Win-Back Sequence
Recognise when a customer crosses their expected reorder window and re-introduce new arrivals or curated bundles thoughtfully.`,
    },
    {
      title: "Building Connected B2B Lead Generation Systems",
      slug: "connected-b2b-lead-generation-systems",
      author: "Nexora Editorial Team",
      category: "Business Growth",
      coverImage: "/images/insights/b2b-lead-system.svg",
      summary:
        "How service providers and SMEs can align positioning, dedicated landing pages, search visibility, and structured enquiry forms.",
      readTimeMinutes: 6,
      featured: false,
      relatedArticleSlugs: ["high-converting-shopify-architecture"],
      ctaTitle: "Ready to strengthen your lead generation pipeline?",
      ctaDescription:
        "Discover our configurable Business Growth systems for service companies and SMEs.",
      ctaLabel: "Explore Business Growth",
      ctaHref: "/solutions/business-growth",
      content: `## Why Brochure Websites Underperform

Most business websites look presentable on the surface yet fail to generate meaningful enquiries. The problem usually comes down to three gaps: unclear positioning, generic service descriptions, and friction-heavy contact pages.

## Connecting the Three Pillars

### 1. Problem-Led Messaging & Service Pages
Decision-makers arrive with a specific operational pain point. Service pages should articulate who you serve, what challenges you solve, your process, and transparent deliverables — rather than vague agency slogans.

### 2. Dedicated Landing Destinations for Campaigns
When running Google Search or Meta lead generation campaigns, send prospects to tailored landing pages aligned strictly with the promise of the ad, free from unnecessary navigation leaks.

### 3. Guided Enquiry Qualification
Replacing a vague 'Message us' box with a structured, thoughtful multi-step enquiry form helps prospects clarify their objectives while giving your team actionable context before the very first call.`,
    },
  ];

  for (const art of articles) {
    await prisma.article.upsert({
      where: { slug: art.slug },
      update: {
        title: art.title,
        author: art.author,
        category: art.category,
        coverImage: art.coverImage,
        summary: art.summary,
        content: art.content,
        readTimeMinutes: art.readTimeMinutes,
        publishedAt: new Date("2026-12-01T09:00:00Z"),
        seoTitle: `${art.title} | Nexora Insights`,
        seoDescription: art.summary,
        relatedArticleSlugs: JSON.stringify(art.relatedArticleSlugs),
        ctaTitle: art.ctaTitle,
        ctaDescription: art.ctaDescription,
        ctaLabel: art.ctaLabel,
        ctaHref: art.ctaHref,
        featured: art.featured,
        status: "PUBLISHED",
      },
      create: {
        title: art.title,
        slug: art.slug,
        author: art.author,
        category: art.category,
        coverImage: art.coverImage,
        summary: art.summary,
        content: art.content,
        readTimeMinutes: art.readTimeMinutes,
        publishedAt: new Date("2026-12-01T09:00:00Z"),
        seoTitle: `${art.title} | Nexora Insights`,
        seoDescription: art.summary,
        relatedArticleSlugs: JSON.stringify(art.relatedArticleSlugs),
        ctaTitle: art.ctaTitle,
        ctaDescription: art.ctaDescription,
        ctaLabel: art.ctaLabel,
        ctaHref: art.ctaHref,
        featured: art.featured,
        status: "PUBLISHED",
      },
    });
  }

  // 9. Lead Magnets (The 3 real downloadable resources from PRD 16.3)
  const leadMagnets = [
    {
      title: "Free Shopify Store Audit",
      slug: "free-shopify-store-audit",
      category: "E-commerce",
      audienceSegment: "ECOMMERCE",
      shortDescription:
        "A structured 20-point self-audit covering storefront hierarchy, product detail clarity, mobile checkout friction, and retention readiness.",
      resourceFormat: "AUDIT",
      checklistItems: [
        {
          sectionTitle: "1. Homepage & Storefront Navigation",
          items: [
            "Value proposition communicates who the brand serves within 5 seconds above the fold.",
            "Primary CTA leads directly to hero collections or flagship formulations/products.",
            "Collection menu mirrors buyer intent (concern, category, new arrivals) without clutter.",
            "Mobile sticky header remains lightweight with quick search and cart access.",
          ],
        },
        {
          sectionTitle: "2. Product Detail Page (PDP) Conversion Clarity",
          items: [
            "Product gallery balances hero visual quality with practical scale/usage shots.",
            "Key benefits, ingredients/materials, and sizing details are scannable without scrolling endlessly.",
            "Variant selection states clearly indicate availability and pricing.",
            "Shipping expectations and return confidence appear close to the Add to Cart button.",
          ],
        },
        {
          sectionTitle: "3. Cart, Speed & Lifecycle Readiness",
          items: [
            "Slide-cart makes quantity changes, free-shipping progress, and checkout effortless.",
            "Storefront browse, cart, and purchase events sync accurately to Klaviyo.",
            "Welcome, Abandoned Cart, and Post-Purchase flows are active and mobile-tested.",
            "Technical SEO titles, canonical URLs, and image alt attributes are cleanly populated.",
          ],
        },
      ],
    },
    {
      title: "Website Conversion Checklist",
      slug: "website-conversion-checklist",
      category: "Conversion & UX",
      audienceSegment: "BOTH",
      shortDescription:
        "An actionable diagnostic checklist for reviewing usability, messaging clarity, accessibility, and enquiry conversion across business websites.",
      resourceFormat: "CHECKLIST",
      checklistItems: [
        {
          sectionTitle: "1. Positioning & First Impression",
          items: [
            "Hero headline states clearly what you do, who you help, and the core business benefit.",
            "Primary CTA uses clear, action-oriented wording and stands out visually.",
            "Navigation links remain concise and focused on key buyer decisions.",
          ],
        },
        {
          sectionTitle: "2. Credibility & Problem Alignment",
          items: [
            "Visitors recognise their core business challenge before being pitched features.",
            "Case studies and capabilities match the audience segment viewing the page.",
            "Any published testimonials and metrics include transparent attribution and verification.",
          ],
        },
        {
          sectionTitle: "3. Forms, Accessibility & Speed",
          items: [
            "Enquiry forms ask only relevant contextual questions with clear inline validation.",
            "All interactive buttons, links, and menus support keyboard navigation and visible focus rings.",
            "No horizontal overflow occurs across mobile, tablet, or desktop viewports.",
          ],
        },
      ],
    },
    {
      title: "E-commerce Email Automation Blueprint",
      slug: "ecommerce-email-automation-blueprint",
      category: "Email & Retention",
      audienceSegment: "ECOMMERCE",
      shortDescription:
        "Complete lifecycle blueprint detailing triggers, timing cadence, segmentation splits, and copy angles for essential Klaviyo flows.",
      resourceFormat: "BLUEPRINT",
      checklistItems: [
        {
          sectionTitle: "Flow 1 — Welcome & First-Order Onboarding",
          items: [
            "Trigger: Subscribed to main list (exclude existing purchasers).",
            "Touch 1 (Immediate): Brand story, positioning promise, and curated bestseller navigation.",
            "Touch 2 (+2 days): Social proof, buyer guidance, or product comparison overview.",
            "Touch 3 (+4 days): Answers to top pre-purchase objections and clear entry CTA.",
          ],
        },
        {
          sectionTitle: "Flow 2 — Abandoned Cart & Checkout Recovery",
          items: [
            "Trigger: Checkout Started (exit on Placed Order).",
            "Conditional Split: Separate first-time prospects from returning customers.",
            "Touch 1 (+2–4 hours): Helpful reminder highlighting cart items and support options.",
            "Touch 2 (+24 hours): Reassurance on shipping, returns, and product quality.",
          ],
        },
        {
          sectionTitle: "Flow 3 & 4 — Post-Purchase Care & Win-Back",
          items: [
            "Post-Purchase: Product setup/care tips sent shortly after delivery to boost product satisfaction.",
            "Win-Back: Triggered after typical repurchase cycle for customers with zero recent orders.",
            "Hygiene: Suppress unengaged profiles periodically to preserve strong inbox deliverability.",
          ],
        },
      ],
    },
  ];

  for (const lm of leadMagnets) {
    await prisma.leadMagnet.upsert({
      where: { slug: lm.slug },
      update: {
        title: lm.title,
        category: lm.category,
        audienceSegment: lm.audienceSegment,
        shortDescription: lm.shortDescription,
        resourceFormat: lm.resourceFormat,
        checklistItems: JSON.stringify(lm.checklistItems),
        status: "PUBLISHED",
      },
      create: {
        title: lm.title,
        slug: lm.slug,
        category: lm.category,
        audienceSegment: lm.audienceSegment,
        shortDescription: lm.shortDescription,
        resourceFormat: lm.resourceFormat,
        checklistItems: JSON.stringify(lm.checklistItems),
        status: "PUBLISHED",
      },
    });
  }

  // 10. FAQs (PRD 8.15 topics)
  const existingFaqs = await prisma.faqItem.count();
  if (existingFaqs === 0) {
    await prisma.faqItem.createMany({
      data: [
        {
          question: "Who does Nexora typically work with?",
          answer:
            "We partner with two core groups through unified capabilities: e-commerce & direct-to-consumer brands (Shopify, beauty, skincare, fashion, wellness) and ambitious B2B or service businesses (startups, consultants, SMEs, and established organisations).",
          category: "Services",
          placements: JSON.stringify(["home", "services"]),
          displayOrder: 1,
          status: "PUBLISHED",
        },
        {
          question: "Do we need to buy an entire solution package or can services be tailored?",
          answer:
            "Every solution is configurable. We assess your business stage and priorities first, then assemble only the website, Shopify, email automation, SEO, or advertising components that create real value right now.",
          category: "Solutions",
          placements: JSON.stringify(["home", "services", "ecommerce", "business"]),
          displayOrder: 2,
          status: "PUBLISHED",
        },
        {
          question: "Which platforms do you build and integrate with?",
          answer:
            "Our primary web and retention stack covers Shopify for e-commerce storefronts, WordPress and modern custom web builds for business websites and landing pages, Klaviyo for lifecycle email automation, and Meta, Google Ads, and GA4 for acquisition and measurement.",
          category: "Platforms",
          placements: JSON.stringify(["home", "services"]),
          displayOrder: 3,
          status: "PUBLISHED",
        },
        {
          question: "How does your four-stage project process work?",
          answer:
            "Every engagement moves through Discover (auditing goals, audience friction, and infrastructure), Strategise (mapping clear architecture and channels), Create & Execute (designing, building, and integrating), and Optimise & Grow (refining conversion based on live feedback).",
          category: "Process",
          placements: JSON.stringify(["home", "services"]),
          displayOrder: 4,
          status: "PUBLISHED",
        },
        {
          question: "How do you approach project timelines and pricing?",
          answer:
            "Because scopes vary widely between a focused landing page, a full Shopify + Klaviyo system, or ongoing acquisition support, we do not publish arbitrary flat-rate promises. After reviewing your enquiry, we share a clear, tailored scope breakdown with realistic milestones.",
          category: "Pricing & Timelines",
          placements: JSON.stringify(["home", "services", "ecommerce", "business"]),
          displayOrder: 5,
          status: "PUBLISHED",
        },
        {
          question: "Can we update our website content ourselves after launch?",
          answer:
            "Yes. We structure your CMS, Shopify theme sections, or WordPress templates cleanly so your team can edit copy, publish articles, and update key pages without needing developer intervention for routine changes.",
          category: "Support",
          placements: JSON.stringify(["home", "business"]),
          displayOrder: 6,
          status: "PUBLISHED",
        },
      ],
    });
  }

  for (const def of SYSTEM_PAGE_DEFINITIONS) {
    await prisma.cmsPage.upsert({
      where: { slug: def.slug },
      update: {},
      create: {
        title: def.title,
        slug: def.slug,
        routePath: def.routePath,
        pageType: "SYSTEM",
        renderMode: "DEFAULT",
        elementsJson: JSON.stringify(
          createStarterSectionsForSystemPage(def.slug)
        ),
        showInNav: false,
        status: "PUBLISHED",
        seoTitle: `${def.title} | Nexora`,
        seoDescription: def.seoDescription,
      },
    });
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

  console.log("Database seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
