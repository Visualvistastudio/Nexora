import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import {
  getPublishedDynamicContentTypes,
  getPublishedDynamicEntries,
} from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ typeKey: string }>;
}): Promise<Metadata> {
  const { typeKey } = await params;
  const types = await getPublishedDynamicContentTypes();
  const contentType = types.find((t) => t.key === typeKey);
  if (!contentType) return { title: "Collection Not Found | Nexora" };
  return {
    title: `${contentType.pluralName} | Nexora`,
    description:
      contentType.description ||
      `Explore ${contentType.pluralName} published through Nexora Studio Builder.`,
  };
}

export default async function CustomCollectionArchivePage({
  params,
}: {
  params: Promise<{ typeKey: string }>;
}) {
  const { typeKey } = await params;
  const types = await getPublishedDynamicContentTypes();
  const contentType = types.find((t) => t.key === typeKey);
  if (!contentType || !contentType.hasArchive) {
    notFound();
  }

  const entries = await getPublishedDynamicEntries(typeKey);

  return (
    <>
      <section className="bg-[#000000] text-white py-16 md:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#D5F36A]/15 border border-[#D5F36A]/45 text-[#D5F36A] text-xs font-bold uppercase tracking-widest mb-4">
            {contentType.pluralName} Archive
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            {contentType.pluralName}
          </h1>
          {contentType.description ? (
            <p className="mt-4 max-w-2xl text-base text-white/75 leading-relaxed">
              {contentType.description}
            </p>
          ) : null}
        </div>
      </section>

      <section className="bg-[#F7F5EF] py-16 min-h-[45vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {entries.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-black/10 text-center">
              <p className="font-display text-xl font-bold text-black">
                No published {contentType.pluralName.toLowerCase()} yet.
              </p>
              <p className="mt-2 text-sm text-black/65">
                Add entries in Admin Dashboard &rarr; Studio Builder &rarr; Custom Content Types.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {entries.map((entry) => (
                <Link
                  key={entry.id}
                  href={`/collections/${typeKey}/${entry.slug}`}
                  className="group rounded-2xl bg-white border border-black/10 hover:border-black overflow-hidden transition-all flex flex-col justify-between"
                >
                  <div>
                    {entry.featuredImage ? (
                      <div className="aspect-[16/10] bg-black overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={entry.featuredImage}
                          alt={entry.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                    ) : null}
                    <div className="p-6">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-black text-[#D5F36A] text-[10px] font-bold uppercase tracking-wider mb-3">
                        {contentType.singularName}
                      </span>
                      <h2
                        data-quick-edit-resource={`custom:${typeKey}`}
                        data-quick-edit-id={entry.id}
                        data-quick-edit-field="title"
                        className="font-display text-xl font-bold text-black"
                      >
                        {entry.title}
                      </h2>
                      <p
                        data-quick-edit-resource={`custom:${typeKey}`}
                        data-quick-edit-id={entry.id}
                        data-quick-edit-field="summary"
                        className="mt-2 text-sm text-black/70 line-clamp-3"
                      >
                        {entry.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-black/10 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black">
                    <span>Read {contentType.singularName}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
