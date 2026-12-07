import type { StudioPluginManifest } from "@/lib/plugins-sdk/types";

export interface SeedMarketplaceEntry {
  manifest: StudioPluginManifest;
  isBuiltIn: boolean;
  defaultActive: boolean;
  isFeatured: boolean;
  isRecommended: boolean;
}

export const MARKETPLACE_PLUGIN_SEEDS: SeedMarketplaceEntry[] = [
  {
    isBuiltIn: true,
    defaultActive: true,
    isFeatured: true,
    isRecommended: true,
    manifest: {
      sdkVersion: "1.0",
      slug: "nexora-smtp",
      name: "Nexora Mail SMTP",
      version: "1.3.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "WordPress-style transactional SMTP & Resend mailer with team alerts.",
      description:
        "Routes project enquiry submissions and administrator invitations through Gmail App Password SMTP, Brevo SMTP, Resend API, or any custom SMTP server with one-click live delivery verification.",
      category: "Email",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Free",
      permissions: ["apis:external", "admin:panel"],
      adminPanelTitle: "Mail SMTP & API Settings",
      adminPanelDescription:
        "Configure outgoing SMTP host, port, credentials, and run live delivery diagnostics.",
      changelog: "v1.3.0 — Integrated Marketplace lifecycle & secret masking safeguards.",
      docsMarkdown:
        "Choose a preset (Gmail 465 SSL, Brevo 587 STARTTLS, Resend API, or Custom SMTP), save credentials securely, and send a test email from Plugins -> Configure.",
      screenshots: ["/images/work/velora-beauty.svg"],
    },
  },
  {
    isBuiltIn: true,
    defaultActive: true,
    isFeatured: true,
    isRecommended: true,
    manifest: {
      sdkVersion: "1.0",
      slug: "elementor-builder",
      name: "Studio Visual Page Builder",
      version: "2.2.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "Full Flexbox, Theme Builder, Dynamic Content & Visual Canvas engine.",
      description:
        "Core visual website building platform powering Studio Builder, Flexbox containers, Dynamic Templates, Global Header/Footer Chrome, Responsive Breakpoints, and Front-End Quick Edit.",
      category: "Page Builder Widgets",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Core Built-In",
      permissions: ["widgets:register", "controls:register", "content:read", "content:write"],
      changelog: "v2.2.0 — Added Plugin SDK runtime, Dynamic Templates & 3D transform hooks.",
      docsMarkdown: "Open Admin -> Studio Builder to edit any website page or dynamic template.",
    },
  },
  {
    isBuiltIn: true,
    defaultActive: false,
    isFeatured: false,
    isRecommended: true,
    manifest: {
      sdkVersion: "1.0",
      slug: "nexora-analytics",
      name: "Analytics & Conversion Tracking",
      version: "1.1.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "Consent-aware GA4 & Meta Pixel conversion telemetry.",
      description:
        "Configures Google Analytics 4 (GA4) Measurement IDs and Pixel events respecting cookie consent preferences across Nexora pages.",
      category: "Analytics",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Free",
      permissions: ["apis:external", "admin:panel"],
      changelog: "v1.1.0 — Added Marketplace detail view & RBAC gating.",
      docsMarkdown: "Activate and open Configure to enter your GA4 Measurement ID or Pixel ID.",
    },
  },
  {
    isBuiltIn: true,
    defaultActive: true,
    isFeatured: false,
    isRecommended: true,
    manifest: {
      sdkVersion: "1.0",
      slug: "nexora-seo-boost",
      name: "SEO Schema & Robots Control",
      version: "1.1.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "Structured SEO metadata hints, OG taglines & indexing governance.",
      description:
        "Adds site-wide OpenGraph taglines, robots indexing switches, and SEO hints across pages and dynamic collections.",
      category: "SEO",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Free",
      permissions: ["content:read", "admin:panel"],
      changelog: "v1.1.0 — Integrated SEO defaults with Dynamic Content Types.",
      docsMarkdown: "Configure default OG taglines and site indexing settings cleanly.",
    },
  },
  {
    isBuiltIn: false,
    defaultActive: false,
    isFeatured: true,
    isRecommended: true,
    manifest: {
      sdkVersion: "1.0",
      slug: "ea-3d-experience",
      name: "EA 3D Experience Plugin",
      version: "1.0.0",
      author: "Emmanuel Studio SDK",
      authorSlug: "emmanuel-studio-sdk",
      tagline: "Perspective depth stages, holographic hover tilts, and kinetic 3D cards.",
      description:
        "Extends Studio Builder with dedicated EA 3D Showcase widgets featuring multi-axis perspective tilt, dynamic specular highlight layers, and smooth GPU-accelerated scroll depth effects.",
      category: "3D and Interactive Experiences",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Free",
      permissions: ["widgets:register", "controls:register", "scripts:frontend"],
      widgetCategories: ["EA 3D Extensions"],
      widgets: [
        {
          type: "ea-holo-stage",
          label: "EA Holographic 3D Stage",
          category: "EA 3D Extensions",
          description: "Pointer-reactive 3D tilted showcase frame with specular depth ring.",
          defaultName: "EA 3D Holo Stage",
          supports3D: true,
          defaultContent: {
            badge: "EA 3D EXPERIENCE",
            title: "Interactive Spatial Frame",
            subtitle: "Hover or move your cursor across the card to inspect real-time perspective depth.",
            accentColor: "#D5F36A",
            ctaLabel: "Launch Experience",
            ctaHref: "/start-a-project",
          },
          controls: [
            { key: "badge", label: "Badge Label", tab: "content", type: "text", defaultValue: "EA 3D EXPERIENCE" },
            { key: "title", label: "3D Stage Title", tab: "content", type: "text", defaultValue: "Interactive Spatial Frame" },
            { key: "subtitle", label: "Subtitle", tab: "content", type: "textarea", defaultValue: "Hover to interact in 3D space." },
            { key: "ctaLabel", label: "Button Label", tab: "content", type: "text", defaultValue: "Launch Experience" },
            { key: "ctaHref", label: "Button URL", tab: "content", type: "url", defaultValue: "/start-a-project" },
            { key: "accentColor", label: "Glow Accent Color", tab: "style", type: "color", defaultValue: "#D5F36A" },
          ],
          templateHtml: `
            <div class="ea-3d-stage rounded-3xl border border-white/20 bg-black p-8 text-white shadow-2xl" data-ea-tilt="true" style="perspective:1200px;transform-style:preserve-3d;">
              <span class="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest mb-4" style="background:{{accentColor}};color:#000000;">{{badge}}</span>
              <h3 class="font-display text-3xl font-bold tracking-tight mb-3">{{title}}</h3>
              <p class="text-sm text-white/80 leading-relaxed mb-6">{{subtitle}}</p>
              <a href="{{ctaHref}}" class="inline-flex items-center px-5 py-2.5 rounded-full text-xs font-bold" style="background:{{accentColor}};color:#000000;">{{ctaLabel}} -></a>
            </div>
          `,
          scopedCss: `
            selector .ea-3d-stage { transition: transform 220ms ease, box-shadow 220ms ease; }
            selector .ea-3d-stage:hover { transform: perspective(1100px) rotateX(4deg) rotateY(-5deg) translateY(-4px); box-shadow: 0 28px 60px rgba(0,0,0,0.45); }
            @media (prefers-reduced-motion: reduce) {
              selector .ea-3d-stage:hover { transform: none; }
            }
          `,
        },
      ],
      motionPresets: [
        {
          id: "ea-float-3d",
          label: "EA 3D Soft Hover Float",
          cssKeyframes: "@keyframes eaFloat3d { 0%,100% { transform: translateY(0px) rotateX(0deg); } 50% { transform: translateY(-6px) rotateX(2deg); } }",
          animationValue: "eaFloat3d 5s ease-in-out infinite",
        },
      ],
      changelog: "v1.0.0 — Initial release with EA Holographic 3D Stage widget and hover motion preset.",
      docsMarkdown:
        "Install & activate EA 3D Experience Plugin. Its EA Holographic 3D Stage widget immediately becomes available inside Studio Builder.",
      screenshots: ["/images/work/aurelle-studio.svg"],
    },
  },
  {
    isBuiltIn: false,
    defaultActive: false,
    isFeatured: true,
    isRecommended: false,
    manifest: {
      sdkVersion: "1.0",
      slug: "nexora-conversion-timers",
      name: "Conversion Launch Ribbon & Deal Alert",
      version: "1.2.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "High-visibility launch ribbons & urgency notice cards for landing campaigns.",
      description:
        "Registers sleek conversion alert banners and limited-cohort availability callout widgets designed for product launches and sprint booking flows.",
      category: "Marketing and Conversion",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Free",
      permissions: ["widgets:register", "controls:register"],
      widgetCategories: ["Marketing Extensions"],
      widgets: [
        {
          type: "launch-cohort-ribbon",
          label: "Cohort Availability Alert",
          category: "Marketing Extensions",
          description: "Obsidian & lime launch cohort notice widget with direct booking CTA.",
          defaultName: "Launch Cohort Alert",
          defaultContent: {
            eyebrow: "Q1 GROWTH SPRINT",
            heading: "2 Strategy & Development Slots Open",
            actionText: "Reserve Discovery Call",
            actionUrl: "/start-a-project",
            accentBg: "#D5F36A",
          },
          controls: [
            { key: "eyebrow", label: "Cohort Eyebrow", tab: "content", type: "text", defaultValue: "Q1 GROWTH SPRINT" },
            { key: "heading", label: "Headline", tab: "content", type: "text", defaultValue: "2 Strategy & Development Slots Open" },
            { key: "actionText", label: "Action Button Label", tab: "content", type: "text", defaultValue: "Reserve Discovery Call" },
            { key: "actionUrl", label: "Action Link", tab: "content", type: "url", defaultValue: "/start-a-project" },
            { key: "accentBg", label: "Highlight Color", tab: "style", type: "color", defaultValue: "#D5F36A" },
          ],
          templateHtml: `
            <div class="rounded-2xl bg-black text-white p-6 border border-white/15 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p class="text-[11px] font-bold uppercase tracking-widest" style="color:{{accentBg}};">{{eyebrow}}</p>
                <p class="font-display text-xl font-bold mt-1">{{heading}}</p>
              </div>
              <a href="{{actionUrl}}" class="px-5 py-2.5 rounded-full text-xs font-bold text-black shrink-0" style="background:{{accentBg}};">{{actionText}}</a>
            </div>
          `,
        },
      ],
      changelog: "v1.2.0 — Supports customizable accent swatch and direct CTA destination.",
      docsMarkdown: "Install and activate to add Cohort Availability Alert into Marketing Extensions.",
    },
  },
  {
    isBuiltIn: false,
    defaultActive: false,
    isFeatured: false,
    isRecommended: true,
    manifest: {
      sdkVersion: "1.0",
      slug: "nexora-schema-badge-pack",
      name: "Trust & Compliance Badge Strip",
      version: "1.0.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "Clean WCAG, GDPR, and Core Web Vitals partner assurance strips.",
      description:
        "Adds accessible trust & SLA assurance banner widgets for service capability and checkout/contact conversion pages.",
      category: "Accessibility",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "FREE",
      priceLabel: "Free",
      permissions: ["widgets:register", "controls:register"],
      widgetCategories: ["Accessibility & Trust"],
      widgets: [
        {
          type: "sla-trust-strip",
          label: "SLA & WCAG Assurance Bar",
          category: "Accessibility & Trust",
          description: "Accessible multi-column assurance banner for footer/contact sections.",
          defaultName: "Trust Assurance Bar",
          defaultContent: {
            col1: "WCAG AA Contrast Verified",
            col2: "GDPR Privacy First Analytics",
            col3: "Mobile-First Performance SLA",
          },
          controls: [
            { key: "col1", label: "Badge 1 Text", tab: "content", type: "text", defaultValue: "WCAG AA Contrast Verified" },
            { key: "col2", label: "Badge 2 Text", tab: "content", type: "text", defaultValue: "GDPR Privacy First Analytics" },
            { key: "col3", label: "Badge 3 Text", tab: "content", type: "text", defaultValue: "Mobile-First Performance SLA" },
          ],
          templateHtml: `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[#F7F5EF] border border-black/15 p-4 text-xs font-bold text-black text-center">
              <div class="py-2 px-3 rounded-xl bg-white border border-black/10">{{col1}}</div>
              <div class="py-2 px-3 rounded-xl bg-white border border-black/10">{{col2}}</div>
              <div class="py-2 px-3 rounded-xl bg-white border border-black/10">{{col3}}</div>
            </div>
          `,
        },
      ],
      changelog: "v1.0.0 — Accessible semantic grid badges.",
      docsMarkdown: "Drop the Trust Assurance Bar widget inside contact or service pages.",
    },
  },
  {
    isBuiltIn: false,
    defaultActive: false,
    isFeatured: false,
    isRecommended: false,
    manifest: {
      sdkVersion: "1.0",
      slug: "nexora-pro-enterprise-connectors",
      name: "Webhook & CRM Bridge Pro",
      version: "1.0.0",
      author: "Nexora Studio",
      authorSlug: "nexora-studio",
      tagline: "Forward CMS enquiries to external Slack, HubSpot, or CRM webhook endpoints.",
      description:
        "Enterprise webhook extension for teams connecting website leads to external Slack channels or CRM automation pipelines.",
      category: "Integrations and APIs",
      minStudioVersion: "2.0.0",
      testedUpToVersion: "2.5.0",
      pricingTier: "PREMIUM",
      priceLabel: "Agency Pro",
      permissions: ["apis:external", "admin:panel"],
      globalSettingsSchema: [
        {
          key: "webhookUrl",
          label: "Destination Webhook URL",
          tab: "content",
          type: "url",
          defaultValue: "",
          helpText: "Receives JSON POST payloads on approved events.",
        },
        {
          key: "includeMetadata",
          label: "Include UTM & Page Path Metadata",
          tab: "content",
          type: "toggle",
          defaultValue: true,
        },
      ],
      changelog: "v1.0.0 — Initial webhook bridge settings schema.",
      docsMarkdown: "Requires ADMIN/OWNER role approval for external API access.",
    },
  },
];
