import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Calendar, Clock, User } from "lucide-react";
import {
  getArticleBySlug,
  getPublishedArticles,
  getPublishedDynamicVisualForRecord,
  getElementorLiveContext,
} from "@/lib/cms";
import {
  SectionEntrance,
  HeadingReveal,
} from "@/components/motion/MotionPrimitives";
import { AgencyButton } from "@/components/ui/SitePrimitives";
import { MarkdownContent } from "@/components/insights/MarkdownContent";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Article Not Found | Nexora" };
  return {
    title: article.seoTitle || `${article.title} | Nexora Insights`,
    description: article.seoDescription || article.summary,
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const visual = await getPublishedDynamicVisualForRecord({
    contentType: "articles",
    recordId: article.id,
    templateType: "SINGLE_POST",
    pathname: `/insights/${article.slug}`,
  });

  if (visual.document && visual.document.root.length > 0) {
    const liveContext = await getElementorLiveContext({
      activeRecord: {
        contentType: "articles",
        id: article.id,
        slug: article.slug,
        title: article.title,
        raw: article as unknown as Record<string, unknown>,
      },
    });
    return <StudioPageRenderer document={visual.document} liveContext={liveContext} />;
  }

  const allArticles = await getPublishedArticles();
  const related = allArticles
    .filter(
      (a) =>
        a.slug !== article.slug &&
        (article.relatedArticleSlugs.includes(a.slug) ||
          a.category === article.category)
    )
    .slice(0, 2);

  const formattedDate = article.publishedAt
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(article.publishedAt))
    : "Editorial Guide";

  return (
    <>
      <section className="bg-[#000000] text-white pt-12 pb-16 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/insights"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70 hover:text-[#D5F36A] mb-7"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Insights</span>
          </Link>

          <span className="inline-block px-3.5 py-1 rounded-full bg-[#D5F36A]/15 border border-[#D5F36A]/45 text-[#D5F36A] text-xs font-bold uppercase tracking-wider mb-5">
            {article.category}
          </span>

          <HeadingReveal immediate>
            <h1
              data-quick-edit-resource="articles"
              data-quick-edit-id={article.id}
              data-quick-edit-field="title"
              className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight"
            >
              {article.title}
            </h1>
          </HeadingReveal>

          <p
            data-quick-edit-resource="articles"
            data-quick-edit-id={article.id}
            data-quick-edit-field="summary"
            className="mt-5 text-lg text-white/80 leading-relaxed"
          >
            {article.summary}
          </p>

          <div className="mt-6 pt-6 border-t border-white/15 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#D5F36A]" />
              <span>{article.author}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#D5F36A]" />
              <span>{formattedDate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#D5F36A]" />
              <span>{article.readTimeMinutes} min read</span>
            </span>
          </div>
        </div>
      </section>

      <SectionEntrance surface="white">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          {article.coverImage ? (
            <div className="rounded-3xl overflow-hidden border border-[#252525]/15 mb-10 bg-[#F7F5EF]">
              <img
                src={article.coverImage}
                alt={article.title}
                className="w-full aspect-[16/10] object-cover"
              />
            </div>
          ) : null}

          <MarkdownContent content={article.content} />

          {/* Article CTA */}
          <div className="mt-14 rounded-3xl bg-[#000000] text-white p-8 sm:p-10 border border-[#000000]">
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-3">
              {article.ctaTitle || "Ready to apply these principles?"}
            </h2>
            {article.ctaDescription ? (
              <p className="text-white/80 mb-6">{article.ctaDescription}</p>
            ) : null}
            <AgencyButton
              href={article.ctaHref || "/start-a-project"}
              variant="lime"
            >
              {article.ctaLabel || "Start a Project"}
            </AgencyButton>
          </div>
        </article>
      </SectionEntrance>

      {related.length > 0 ? (
        <SectionEntrance surface="ivory">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#000000] mb-6">
              Related Insights
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/insights/${r.slug}`}
                  className="rounded-2xl border border-[#252525]/15 bg-white p-6 hover:border-[#000000] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#000000]/60">
                      {r.category}
                    </span>
                    <h3 className="mt-2 font-display text-xl font-bold text-[#000000]">
                      {r.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#252525]/75">{r.summary}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#000000]">
                    <span>Read Article</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </SectionEntrance>
      ) : null}
    </>
  );
}
