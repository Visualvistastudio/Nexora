import type {
  FooterConfig,
  HeaderConfig,
  NavMenuItem,
  ThemeCondition,
} from "@/lib/studio/theme-types";

export const DEFAULT_PRIMARY_MENU_ITEMS: NavMenuItem[] = [
  { id: "nav-home", label: "Home", href: "/" },
  { id: "nav-services", label: "Services", href: "/services" },
  {
    id: "nav-solutions",
    label: "Solutions",
    href: "/solutions",
    children: [
      {
        id: "nav-sol-ec",
        label: "E-commerce Growth",
        description: "Shopify storefronts, CRO & Klaviyo retention",
        href: "/solutions/ecommerce-growth",
      },
      {
        id: "nav-sol-b2b",
        label: "Business Growth",
        description: "Websites, landing pages & lead generation",
        href: "/solutions/business-growth",
      },
    ],
  },
  { id: "nav-work", label: "Our Work", href: "/work" },
  { id: "nav-about", label: "About", href: "/about" },
  { id: "nav-insights", label: "Insights", href: "/insights" },
  { id: "nav-contact", label: "Contact", href: "/contact" },
];

export const DEFAULT_HEADER_CONFIG: HeaderConfig = {
  logoMode: "svg-mark",
  logoImageUrl: "",
  lightLogoUrl: "",
  darkLogoUrl: "",
  mobileLogoUrl: "",
  logoAlt: "Nexora Logo",
  logoWidthPx: 132,
  logoHeightPx: 34,
  companyName: "Nexora",
  layout: "logo-left-nav-right",
  menuSlug: "primary-navigation",
  sticky: true,
  transparent: false,
  hideOnScrollDown: false,
  shrinkOnScroll: false,
  backgroundColor: "#000000",
  textColor: "#FFFFFF",
  accentColor: "#D5F36A",
  heightPx: 72,
  maxWidth: "boxed",
  ctaEnabled: true,
  ctaLabel: "Start a Project",
  ctaHref: "/start-a-project",
  ctaBgColor: "#D5F36A",
  ctaTextColor: "#000000",
  showAnnouncement: true,
  showPhone: false,
  phoneText: "",
  showEmail: false,
  emailText: "stackcodesign@gmail.com",
};

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  logoMode: "svg-mark",
  logoImageUrl: "",
  logoAlt: "Nexora Logo",
  logoWidthPx: 132,
  companyName: "Nexora",
  description:
    "Nexora is a digital growth and creative agency building connected websites, e-commerce stores, retention systems, and acquisition campaigns.",
  contactEmail: "stackcodesign@gmail.com",
  contactPhone: "",
  businessAddress: "",
  showSocialLinks: true,
  socialLinks: [],
  backgroundColor: "#000000",
  gradientCss: "",
  textColor: "#FFFFFF",
  accentColor: "#D5F36A",
  columns: [
    {
      id: "fcol-explore",
      title: "Explore",
      type: "links",
      links: [
        { id: "fl-home", label: "Home", href: "/" },
        { id: "fl-about", label: "About", href: "/about" },
        { id: "fl-work", label: "Our Work", href: "/work" },
        { id: "fl-testimonials", label: "Testimonials", href: "/testimonials" },
        { id: "fl-insights", label: "Insights", href: "/insights" },
        { id: "fl-contact", label: "Contact", href: "/contact" },
      ],
    },
    {
      id: "fcol-solutions",
      title: "Solutions & Services",
      type: "links",
      links: [
        { id: "fl-ec", label: "E-commerce Growth", href: "/solutions/ecommerce-growth" },
        { id: "fl-bg", label: "Business Growth", href: "/solutions/business-growth" },
        { id: "fl-svc", label: "All Agency Services", href: "/services" },
        { id: "fl-shop", label: "Shopify Development", href: "/services/shopify-development" },
        { id: "fl-klav", label: "Klaviyo Automation", href: "/services/klaviyo-automation" },
        { id: "fl-wp", label: "WordPress Development", href: "/services/wordpress-development" },
      ],
    },
    {
      id: "fcol-cta",
      title: "Get Started",
      type: "cta",
      links: [],
      ctaEyebrow: "Let's map your next stage",
      ctaHeading: "Start a project tailored to your business goals.",
      ctaButtonLabel: "Start a Project",
      ctaButtonHref: "/start-a-project",
    },
  ],
  copyrightText: `© ${new Date().getFullYear()} Nexora. All rights reserved.`,
  legalLinks: [
    { id: "fleg-priv", label: "Privacy Policy", href: "/privacy-policy" },
    { id: "fleg-terms", label: "Terms & Conditions", href: "/terms-and-conditions" },
    { id: "fleg-cookie", label: "Cookie Policy", href: "/cookie-policy" },
  ],
  showBackToTop: false,
};

function matchesSingleCondition(c: ThemeCondition, pathname: string): boolean {
  const path = pathname || "/";
  switch (c.target) {
    case "ALL":
      return true;
    case "HOME":
      return path === "/";
    case "SERVICES":
      return path === "/services" || path.startsWith("/services/");
    case "SOLUTIONS":
      return path === "/solutions" || path.startsWith("/solutions/");
    case "WORK":
      return path === "/work" || path.startsWith("/work/");
    case "INSIGHTS":
      return path === "/insights" || path.startsWith("/insights/");
    case "PAGE": {
      const target = (c.value || "").trim().toLowerCase();
      if (!target) return false;
      const norm = target.startsWith("/") ? target : `/${target}`;
      return path.toLowerCase() === norm;
    }
    default:
      return false;
  }
}

/** Evaluates ordered include/exclude rules to pick a matching Theme Builder template. */
export function matchesThemeConditions(
  conditions: ThemeCondition[],
  pathname: string,
  isDefault: boolean
): boolean {
  if (!conditions || conditions.length === 0) {
    return isDefault;
  }

  const excludes = conditions.filter((c) => c.mode === "EXCLUDE");
  if (excludes.some((c) => matchesSingleCondition(c, pathname))) {
    return false;
  }

  const includes = conditions.filter((c) => c.mode === "INCLUDE");
  if (includes.length === 0) return isDefault;
  return includes.some((c) => matchesSingleCondition(c, pathname));
}
