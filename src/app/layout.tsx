import type { Metadata } from "next";
import "@fontsource/archivo/400.css";
import "@fontsource/archivo/500.css";
import "@fontsource/archivo/600.css";
import "@fontsource/archivo/700.css";
import "@fontsource/archivo/800.css";
import "@fontsource/instrument-sans/400.css";
import "@fontsource/instrument-sans/500.css";
import "@fontsource/instrument-sans/600.css";
import "@fontsource/instrument-sans/700.css";
import "@fontsource/caveat/500.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "./globals.css";
import { MotionProvider } from "@/components/motion/MotionPrimitives";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AnalyticsAndConsent } from "@/components/analytics/CookieConsent";
import { FrontEndAdminBar } from "@/components/admin/FrontEndAdminBar";
import { GlobalRuntimeInjector } from "@/components/pages/GlobalRuntimeInjector";
import { getAdminSession } from "@/lib/auth";
import {
  DEFAULT_PUBLIC_DESIGN_TOKENS,
  getPublishedBuilderPopups,
  getPublishedCustomCmsPages,
  getPublishedGlobalDesignTokens,
  getPublishedThemeChrome,
  getSiteSettings,
} from "@/lib/cms";
import { getActivePluginRuntimeData } from "@/lib/plugins-sdk/service";
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  DEFAULT_PRIMARY_MENU_ITEMS,
} from "@/lib/studio/theme-defaults";
import { getSafeSiteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  let settings = null;
  try {
    settings = await getSiteSettings();
  } catch {
    settings = null;
  }

  const title = settings?.defaultSeoTitle || "Nexora | Digital Growth & Creative Agency";
  const description =
    settings?.defaultSeoDescription ||
    "We help e-commerce brands and ambitious businesses attract more customers, convert more opportunities, and grow revenue through strategic design, technology, and digital marketing.";

  return {
    title,
    description,
    metadataBase: new URL(getSafeSiteUrl()),
    openGraph: {
      title,
      description,
      type: "website",
      siteName: settings?.agencyName || "Nexora",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let settings;
  try {
    settings = await getSiteSettings();
  } catch {
    settings = {
      agencyName: "Nexora",
      tagline: "Digital Growth & Creative Agency",
      heroEyebrow: "DIGITAL GROWTH & CREATIVE AGENCY",
      heroHeadline: "We build the digital systems that help businesses grow.",
      heroSubheadline: "",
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
      budgetOptions: [],
      timelineOptions: [],
      defaultSeoTitle: "Nexora | Digital Growth & Creative Agency",
      defaultSeoDescription: "",
      aboutStoryContent: "",
      privacyPolicyContent: "",
      termsContent: "",
      cookiePolicyContent: "",
    };
  }

  let customNavPages: Array<{ label: string; href: string }> = [];
  try {
    const customPages = await getPublishedCustomCmsPages();
    customNavPages = customPages
      .filter((p) => p.showInNav)
      .map((p) => ({ label: p.title, href: p.routePath }));
  } catch {
    customNavPages = [];
  }

  let themeChrome = {
    header: DEFAULT_HEADER_CONFIG,
    footer: DEFAULT_FOOTER_CONFIG,
    menusBySlug: { "primary-navigation": DEFAULT_PRIMARY_MENU_ITEMS } as Record<
      string,
      typeof DEFAULT_PRIMARY_MENU_ITEMS
    >,
  };
  try {
    themeChrome = await getPublishedThemeChrome("/");
  } catch {
    // Keep clean defaults when database is unavailable
  }

  const headerMenu =
    themeChrome.menusBySlug[themeChrome.header.menuSlug] ||
    themeChrome.menusBySlug["primary-navigation"] ||
    DEFAULT_PRIMARY_MENU_ITEMS;

  const [adminSession, designTokens, pluginRuntime, builderPopups] =
    await Promise.all([
      getAdminSession().catch(() => null),
      getPublishedGlobalDesignTokens().catch(() => DEFAULT_PUBLIC_DESIGN_TOKENS),
      getActivePluginRuntimeData().catch(() => ({
        registeredWidgets: [],
        frontendCssBlocks: [],
        frontendJsBlocks: [],
        motionPresets: [],
        activePluginSlugs: [],
      })),
      getPublishedBuilderPopups().catch(() => []),
    ]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-[#252525]">
        <MotionProvider>
          {adminSession ? (
            <FrontEndAdminBar
              user={{
                email: adminSession.email,
                name: adminSession.name,
                role: adminSession.role || "ADMIN",
              }}
            />
          ) : null}
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#D5F36A] focus:text-[#000000] focus:font-bold"
          >
            Skip to content
          </a>
          <SiteHeader
            agencyName={settings.agencyName}
            announcementEnabled={settings.announcementEnabled}
            announcementText={settings.announcementText}
            announcementHref={settings.announcementHref}
            extraLinks={customNavPages}
            headerConfig={themeChrome.header}
            menuItems={headerMenu}
            hasAdminBar={Boolean(adminSession)}
          />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter
            settings={settings}
            footerConfig={themeChrome.footer}
            menusBySlug={themeChrome.menusBySlug}
          />
          <AnalyticsAndConsent gaId={process.env.NEXT_PUBLIC_GA_ID} />
          <GlobalRuntimeInjector
            tokens={designTokens}
            pluginRuntime={pluginRuntime}
            popups={builderPopups}
          />
        </MotionProvider>
      </body>
    </html>
  );
}
