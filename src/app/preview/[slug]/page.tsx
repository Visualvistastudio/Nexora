import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getCmsPageDraftBySlug, getElementorLiveContext } from "@/lib/cms";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";
import { v1SectionsToStudioDocument } from "@/lib/studio/convert";

export const dynamic = "force-dynamic";

export default async function StudioDraftPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { slug } = await params;
  const page = await getCmsPageDraftBySlug(slug);
  if (!page) {
    notFound();
  }

  const liveContext = await getElementorLiveContext();
  const doc = page.document || v1SectionsToStudioDocument(page.sections);

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-40 bg-[#000000] text-white border-b border-[#D5F36A]/40 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded-full bg-[#D5F36A] text-[#000000] font-bold uppercase tracking-wider text-[10px]">
              Draft Preview
            </span>
            <span className="font-semibold text-white">{page.title}</span>
            <span className="text-white/60">({page.routePath})</span>
            <span className="hidden sm:inline text-white/55">
              — Live public page stays unchanged until you click Publish
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={page.routePath}
              className="px-3 py-1 rounded-full border border-white/20 text-white/80 hover:border-white hover:text-white"
            >
              View Live Route
            </Link>
            <Link
              href="/admin"
              className="px-3 py-1 rounded-full bg-[#D5F36A] text-[#000000] font-bold hover:bg-white"
            >
              Return to Admin
            </Link>
          </div>
        </div>
      </div>
      <StudioPageRenderer document={doc} liveContext={liveContext} />
    </div>
  );
}
