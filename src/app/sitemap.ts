import type { MetadataRoute } from "next";
import {
  getPublishedServices,
  getPublishedSolutions,
  getPublishedProjects,
  getPublishedArticles,
  getPublishedCustomCmsPages,
} from "@/lib/cms";
import { getSafeSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSafeSiteUrl();

  const staticRoutes = [
    "",
    "/services",
    "/solutions",
    "/work",
    "/about",
    "/testimonials",
    "/insights",
    "/contact",
    "/start-a-project",
    "/privacy-policy",
    "/terms-and-conditions",
    "/cookie-policy",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1.0 : 0.8,
  }));

  let dynamicEntries: MetadataRoute.Sitemap = [];
  try {
    const [services, solutions, projects, articles, customPages] =
      await Promise.all([
        getPublishedServices(),
        getPublishedSolutions(),
        getPublishedProjects(false),
        getPublishedArticles(),
        getPublishedCustomCmsPages(),
      ]);

    dynamicEntries = [
      ...customPages.map((p) => ({
        url: `${baseUrl}${p.routePath}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...services.map((s) => ({
        url: `${baseUrl}/services/${s.slug}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.75,
      })),
      ...solutions.map((s) => ({
        url: `${baseUrl}/solutions/${s.slug}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.9,
      })),
      ...projects.map((p) => ({
        url: `${baseUrl}/work/${p.slug}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.75,
      })),
      ...articles.map((a) => ({
        url: `${baseUrl}/insights/${a.slug}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    dynamicEntries = [];
  }

  return [...staticRoutes, ...dynamicEntries];
}
