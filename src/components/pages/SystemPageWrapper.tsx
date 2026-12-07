import React from "react";
import {
  getPublishedCmsPageBySlug,
  getElementorLiveContext,
} from "@/lib/cms";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";
import { v1SectionsToStudioDocument } from "@/lib/studio/convert";
import { stripInactivePluginNodesFromDocument } from "@/lib/plugins-sdk/registry-runtime";

/**
 * Resolves Studio Builder page overrides for built-in system pages without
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
  const doc =
    cmsPage?.document ||
    (cmsPage ? v1SectionsToStudioDocument(cmsPage.sections) : null);
  const hasNodes = Boolean(doc && doc.root.length > 0);

  if (
    (mode === "BUILDER_FULL" || mode === "BUILDER_APPEND") &&
    hasNodes &&
    doc
  ) {
    const liveContext = await getElementorLiveContext();
    const safeDoc = stripInactivePluginNodesFromDocument(
      doc,
      liveContext.pluginRuntime?.activePluginSlugs || []
    );
    if (mode === "BUILDER_FULL") {
      return <StudioPageRenderer document={safeDoc} liveContext={liveContext} />;
    }
    return (
      <>
        {children}
        <StudioPageRenderer document={safeDoc} liveContext={liveContext} />
      </>
    );
  }

  return <>{children}</>;
}
