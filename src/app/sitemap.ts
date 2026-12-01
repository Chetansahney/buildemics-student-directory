import type { MetadataRoute } from "next";
import { getPublicProfiles } from "@/lib/directory";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const rows = await getPublicProfiles();
  const latest = rows.reduce((d, p) => (p.updatedAt > d ? p.updatedAt : d), new Date(0));
  return [
    { url: base, lastModified: rows.length ? latest : new Date(), changeFrequency: "daily", priority: 1 },
    ...rows.map((p) => ({
      url: `${base}/students/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.featured ? 0.9 : 0.7,
    })),
  ];
}
