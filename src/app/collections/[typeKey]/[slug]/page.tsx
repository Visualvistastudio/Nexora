import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getDynamicEntryBySlug,
  getPublishedDynamicContentTypes,
  getPublishedDynamicVisualForRecord,
  getElementorLiveContext,
} from "@/lib/cms";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";
import { buildDefaultDynamicTemplate } from "@/lib/studio/data-binding";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ typeKey: string; slug: string }>;
}): Promise<Metadata> {
  const { typeKey, slug } = await params;
  const entry = await getDynamicEntryBySlug(typeKey, slug);
  if (!entry) return { title: "Entry Not Found | Nexora" };
  return {
    title: entry.seoTitle || `${entry.title} | Nexora`,
    description: entry.seoDescription || entry.summary,
  };
}

export default async function CustomCollectionSinglePage({
  params,
}: {
  params: Promise<{ typeKey: string; slug: string }>;
}) {
  const { typeKey, slug } = await params;
  const [types, entry] = await Promise.all([
    getPublishedDynamicContentTypes(),
    getDynamicEntryBySlug(typeKey, slug),
  ]);

  const contentType = types.find((t) => t.key === typeKey);
  if (!contentType || !entry) {
    notFound();
  }

  const activeRecord = {
    contentType: typeKey,
    id: entry.id,
    slug: entry.slug,
    title: entry.title,
    raw: {
      ...(entry as unknown as Record<string, unknown>),
      ...(entry.data || {}),
    },
  };

  const visual = await getPublishedDynamicVisualForRecord({
    contentType: typeKey,
    recordId: entry.id,
    templateType: "CUSTOM_SINGLE",
    pathname: `/collections/${typeKey}/${entry.slug}`,
  });

  const resolvedDoc =
    entry.useCustomLayout && entry.document
      ? entry.document
      : visual.document && visual.document.root.length > 0
        ? visual.document
        : buildDefaultDynamicTemplate("CUSTOM_SINGLE");

  const liveContext = await getElementorLiveContext({ activeRecord });

  return <StudioPageRenderer document={resolvedDoc} liveContext={liveContext} />;
}
