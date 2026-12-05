import React from "react";
import {
  getPublishedCmsPageBySlug,
  getElementorLiveContext,
} from "@/lib/cms";
import { ElementorPageRenderer } from "@/components/pages/ElementorPageRenderer";

/**
 * Resolves Elementor page-builder overrides for built-in system pages without
 * altering default rendering when renderMode is DEFAULT or empty.
 */
export async function SystemPageWrapper({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  const cmsPage = await getPublishedCmsPageBySlug(slug);
  const mode = cmsPage?.renderMode || "DEFAULT";
  const hasSections = Boolean(cmsPage && cmsPage.sections.length > 0);

  if (
    (mode === "BUILDER_FULL" || mode === "BUILDER_APPEND") &&
    hasSections &&
    cmsPage
  ) {
    const liveContext = await getElementorLiveContext();
    if (mode === "BUILDER_FULL") {
      return (
        <ElementorPageRenderer
          sections={cmsPage.sections}
          liveContext={liveContext}
        />
      );
    }
    return (
      <>
        {children}
        <ElementorPageRenderer
          sections={cmsPage.sections}
          liveContext={liveContext}
        />
      </>
    );
  }

  return <>{children}</>;
}
