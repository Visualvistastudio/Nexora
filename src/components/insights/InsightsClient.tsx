"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  author: string;
  category: string;
  coverImage: string;
  summary: string;
  readTimeMinutes: number;
  publishedAt: string | Date | null;
  featured: boolean;
}

export function InsightsBrowser({ articles }: { articles: ArticleSummary[] }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category)));
    return ["All", ...unique];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const catMatch = category === "All" || a.category === category;
      const queryMatch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [articles, category, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Article categories"
          className="flex flex-wrap gap-2"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => {
                setCategory(cat);
                trackEvent({
                  eventName: "article_category_filter",
                  label: cat,
                });
              }}
              className={cn(
                "px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer",
                category === cat
                  ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                  : "bg-white text-[#252525] border-[#252525]/20 hover:border-[#000000]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#252525]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles..."
            aria-label="Search articles"
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#252525]/20 bg-white text-sm text-[#252525] focus:border-[#000000] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#252525]/15 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#000000]">
            No articles match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("All");
              setQuery("");
            }}
            className="mt-4 px-4 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden flex flex-col justify-between hover:border-[#000000] transition-colors"
            >
              <div>
                {article.coverImage ? (
                  <Link href={`/insights/${article.slug}`} className="block border-b border-[#252525]/10 bg-[#F7F5EF]">
                    <img
                      src={article.coverImage}
                      alt={article.title}
                      className="w-full aspect-[16/10] object-cover"
                    />
                  </Link>
                ) : null}
                <div className="p-6">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#000000]/65 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F7F5EF] border border-[#252525]/10 text-[#000000]">
                      {article.category}
                    </span>
                    <span>{article.readTimeMinutes} min read</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#000000] mb-2.5 leading-snug">
                    <Link href={`/insights/${article.slug}`} className="hover:underline">
                      {article.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-[#252525]/75 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
              </div>
              <div className="px-6 pb-6 pt-3 border-t border-[#252525]/10 flex items-center justify-between text-xs">
                <span className="text-[#252525]/65">By {article.author}</span>
                <Link
                  href={`/insights/${article.slug}`}
                  className="inline-flex items-center gap-1 font-bold text-[#000000] hover:underline"
                >
                  <span>Read</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
