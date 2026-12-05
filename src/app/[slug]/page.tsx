import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublishedCmsPageBySlug,
  getElementorLiveContext,
} from "@/lib/cms";
import { ElementorPageRenderer } from "@/components/pages/ElementorPageRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublishedCmsPageBySlug(slug);
  if (!page || page.pageType !== "CUSTOM") {
    notFound();
  }
  return {
    title: page.seoTitle || `${page.title} | Nexora`,
    description: page.seoDescription || undefined,
  };
}

export default async function CustomCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublishedCmsPageBySlug(slug);
  if (!page || page.pageType !== "CUSTOM") {
    notFound();
  }

  const liveContext = await getElementorLiveContext();
  return (
    <ElementorPageRenderer
      sections={page.sections}
      liveContext={liveContext}
    />
  );
}
