import { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://arnews.my.id";
  const supabase = await createClient();

  // Fetch all categories
  const { data: categories } = await supabase
    .from("categories")
    .select("slug, created_at");

  // Fetch all published articles
  const { data: articles } = await supabase
    .from("articles")
    .select("slug, updated_at, published_at")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString());

  const categoryUrls = (categories || []).map((cat) => ({
    url: `${siteUrl}/category/${cat.slug}`,
    lastModified: cat.created_at ? new Date(cat.created_at) : new Date(),
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  const articleUrls = (articles || []).map((art) => ({
    url: `${siteUrl}/articles/${art.slug}`,
    lastModified: art.updated_at ? new Date(art.updated_at) : art.published_at ? new Date(art.published_at) : new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "always",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/search`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    ...categoryUrls,
    ...articleUrls,
  ];
}
