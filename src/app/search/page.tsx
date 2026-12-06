import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import {
  getPublishedServices,
  getPublishedProjects,
  getPublishedSolutions,
  getPublishedArticles,
  getPublishedCustomCmsPages,
  getPublishedDynamicContentTypes,
  getPublishedDynamicEntries,
} from "@/lib/cms";
import { SystemPageWrapper } from "@/components/pages/SystemPageWrapper";
import { AgencyButton } from "@/components/ui/SitePrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search & Archive | Nexora",
  description:
    "Search services, growth solutions, portfolio case studies, insights, and custom website collections across Nexora.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { q = "", type = "all" } = await searchParams;
  const query = q.trim().toLowerCase();

  const [services, projects, solutions, articles, pages, customTypes] =
    await Promise.all([
      getPublishedServices(),
      getPublishedProjects(false),
      getPublishedSolutions(),
      getPublishedArticles(),
      getPublishedCustomCmsPages(),
      getPublishedDynamicContentTypes(),
    ]);

  const customEntryGroups = await Promise.all(
    customTypes.map(async (ct) => ({
      type: ct,
      entries: await getPublishedDynamicEntries(ct.key),
    }))
  );

  interface SearchResultItem {
    id: string;
    title: string;
    summary: string;
    badge: string;
    href: string;
    typeKey: string;
  }

  const allItems: SearchResultItem[] = [
    ...services.map((s) => ({
      id: `srv-${s.id}`,
      title: s.name,
      summary: s.shortDescription,
      badge: `Service • ${s.category.replace(/_/g, " ")}`,
      href: `/services/${s.slug}`,
      typeKey: "services",
    })),
    ...projects.map((p) => ({
      id: `prj-${p.id}`,
      title: p.name,
      summary: p.shortDescription,
      badge: `${p.classification} • ${p.industry}`,
      href: `/work/${p.slug}`,
      typeKey: "projects",
    })),
    ...solutions.map((s) => ({
      id: `sol-${s.id}`,
      title: s.name,
      summary: s.shortDescription,
      badge: `Solution • ${s.audience}`,
      href: `/solutions/${s.slug}`,
      typeKey: "solutions",
    })),
    ...articles.map((a) => ({
      id: `art-${a.id}`,
      title: a.title,
      summary: a.summary,
      badge: `Insight • ${a.category}`,
      href: `/insights/${a.slug}`,
      typeKey: "articles",
    })),
    ...pages.map((p) => ({
      id: `pg-${p.id}`,
      title: p.title,
      summary: p.seoDescription || `Custom website page (${p.routePath})`,
      badge: "Page",
      href: p.routePath,
      typeKey: "pages",
    })),
    ...customEntryGroups.flatMap((grp) =>
      grp.entries.map((entry) => ({
        id: `dyn-${entry.id}`,
        title: entry.title,
        summary: entry.summary,
        badge: grp.type.singularName,
        href: `/collections/${grp.type.key}/${entry.slug}`,
        typeKey: grp.type.key,
      }))
    ),
  ];

  const filtered = allItems.filter((item) => {
    if (type !== "all" && item.typeKey !== type) return false;
    if (!query) return true;
    return `${item.title} ${item.summary} ${item.badge}`
      .toLowerCase()
      .includes(query);
  });

  const typeTabs = [
    { key: "all", label: "All Content" },
    { key: "services", label: "Services" },
    { key: "projects", label: "Portfolio" },
    { key: "solutions", label: "Solutions" },
    { key: "articles", label: "Insights" },
    ...customTypes.map((ct) => ({ key: ct.key, label: ct.pluralName })),
  ];

  return (
    <SystemPageWrapper slug="search">
      <section className="bg-[#000000] text-white py-16 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#D5F36A]/15 border border-[#D5F36A]/45 text-[#D5F36A] text-xs font-bold uppercase tracking-widest mb-4">
            Website Search & Archive
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            {query ? `Results for “${q}”` : "Explore Nexora Archive"}
          </h1>
          <form action="/search" method="GET" className="mt-6 max-w-2xl flex gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-black/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search services, projects, solutions, insights..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-black text-sm focus:outline-none focus:ring-2 focus:ring-[#D5F36A]"
              />
            </div>
            <input type="hidden" name="type" value={type} />
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#D5F36A] text-black text-sm font-bold hover:bg-[#e1fa80] transition-colors"
            >
              Search
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-2">
            {typeTabs.map((tab) => {
              const active = type === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={`/search?type=${encodeURIComponent(tab.key)}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    active
                      ? "bg-[#D5F36A] text-black"
                      : "bg-white/10 text-white/80 hover:bg-white/15"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#F7F5EF] py-16 min-h-[45vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm font-semibold text-black/70">
              Showing {filtered.length} matching {filtered.length === 1 ? "result" : "results"}
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-black/10 text-center space-y-4">
              <h2 className="font-display text-2xl font-bold text-black">
                No matching entries found.
              </h2>
              <p className="text-sm text-black/65">
                Try broadening your keywords or browse our full capabilities.
              </p>
              <AgencyButton href="/services" variant="lime">
                Browse Services
              </AgencyButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group p-6 rounded-2xl bg-white border border-black/10 hover:border-black transition-all flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold uppercase tracking-wider mb-3">
                      {item.badge}
                    </span>
                    <h2 className="font-display text-lg font-bold text-black group-hover:text-black">
                      {item.title}
                    </h2>
                    <p className="mt-2 text-sm text-black/70 line-clamp-3">
                      {item.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-black/10 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black">
                    <span>Open Page</span>
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </SystemPageWrapper>
  );
}
