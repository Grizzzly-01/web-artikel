import { createClient } from "./server";
import { Profile, SiteSettings, Category, Tag, Article, Comment } from "@/lib/types";

// Helper to get error messages
function handleError(error: any, context: string): never {
  console.error(`Error in ${context}:`, error);
  throw new Error(`Gagal memuat data (${context}): ${error.message || error}`);
}

// 1. Get Site Settings
export async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .single();
      
    if (error && error.code !== "PGRST116") throw error; // PGRST116 is code for no rows returned
    return data;
  } catch (err) {
    console.error("Error fetching site settings:", err);
    return null;
  }
}

// 2. Get Categories
export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching categories:", err);
    return [];
  }
}

// 3. Get Tags
export async function getTags(): Promise<Tag[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tags")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching tags:", err);
    return [];
  }
}

// 4. Get Current User & Profile
export async function getCurrentUser(): Promise<Profile | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) throw error;
    return data;
  } catch (err) {
    console.error("Error fetching current user profile:", err);
    return null;
  }
}

// 5. Get Recent Articles (paginated)
export async function getRecentArticles(
  page: number = 1,
  limit: number = 12
): Promise<{ articles: Article[]; totalCount: number }> {
  try {
    const supabase = await createClient();
    
    // Total count query
    const { count, error: countError } = await supabase
      .from("articles")
      .select("*", { count: "exact", head: true })
      .eq("status", "published")
      .lte("published_at", new Date().toISOString());

    if (countError) throw countError;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Data query
    const { data, error } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .range(from, to);

    if (error) throw error;
    
    return {
      articles: data || [],
      totalCount: count || 0,
    };
  } catch (err) {
    handleError(err, "getRecentArticles");
  }
}

// 6. Get Featured Article (Hero)
export async function getFeaturedArticle(): Promise<Article | null> {
  try {
    const supabase = await createClient();
    
    // We select the latest published article as the featured one
    const { data, error } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  } catch (err) {
    console.error("Error fetching featured article:", err);
    return null;
  }
}

// 7. Get Popular Articles
export async function getPopularArticles(limit: number = 5): Promise<Article[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("view_count", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching popular articles:", err);
    return [];
  }
}

// 8. Get Related Articles
export async function getRelatedArticles(
  categoryId: string,
  excludeArticleId: string,
  limit: number = 3
): Promise<Article[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("status", "published")
      .eq("category_id", categoryId)
      .neq("id", excludeArticleId)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching related articles:", err);
    return [];
  }
}

// 9. Get Articles by Category Slug
export async function getCategoryArticles(
  slug: string,
  page: number = 1,
  limit: number = 10
): Promise<{ articles: Article[]; category: Category; totalCount: number } | null> {
  try {
    const supabase = await createClient();

    // Get the category first
    const { data: category, error: catError } = await supabase
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .single();

    if (catError) {
      if (catError.code === "PGRST116") return null;
      throw catError;
    }

    // Get count
    const { count, error: countError } = await supabase
      .from("articles")
      .select("*", { count: "exact", head: true })
      .eq("category_id", category.id)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString());

    if (countError) throw countError;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Get articles
    const { data: articles, error: artError } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("category_id", category.id)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .range(from, to);

    if (artError) throw artError;

    return {
      articles: articles || [],
      category,
      totalCount: count || 0,
    };
  } catch (err) {
    handleError(err, "getCategoryArticles");
  }
}

// 10. Get Articles by Tag Slug
export async function getTagArticles(
  slug: string,
  page: number = 1,
  limit: number = 10
): Promise<{ articles: Article[]; tag: Tag; totalCount: number } | null> {
  try {
    const supabase = await createClient();

    // Get the tag first
    const { data: tag, error: tagError } = await supabase
      .from("tags")
      .select("*")
      .eq("slug", slug)
      .single();

    if (tagError) {
      if (tagError.code === "PGRST116") return null;
      throw tagError;
    }

    // Get article IDs matching this tag
    const { data: articleTags, error: atError } = await supabase
      .from("article_tags")
      .select("article_id")
      .eq("tag_id", tag.id);

    if (atError) throw atError;
    const articleIds = (articleTags || []).map((at) => at.article_id);

    if (articleIds.length === 0) {
      return { articles: [], tag, totalCount: 0 };
    }

    // Get count
    const { count, error: countError } = await supabase
      .from("articles")
      .select("*", { count: "exact", head: true })
      .in("id", articleIds)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString());

    if (countError) throw countError;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Get articles
    const { data: articles, error: artError } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .in("id", articleIds)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .range(from, to);

    if (artError) throw artError;

    return {
      articles: articles || [],
      tag,
      totalCount: count || 0,
    };
  } catch (err) {
    handleError(err, "getTagArticles");
  }
}

// 11. Get Author Profile
export async function getAuthorProfile(id: string): Promise<Profile | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw error;
    }
    return data;
  } catch (err) {
    console.error("Error fetching author profile:", err);
    return null;
  }
}

// 12. Get Author Articles
export async function getAuthorArticles(
  authorId: string,
  page: number = 1,
  limit: number = 10
): Promise<{ articles: Article[]; totalCount: number }> {
  try {
    const supabase = await createClient();
    
    // Get count
    const { count, error: countError } = await supabase
      .from("articles")
      .select("*", { count: "exact", head: true })
      .eq("author_id", authorId)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString());

    if (countError) throw countError;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Get articles
    const { data: articles, error: artError } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("author_id", authorId)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .range(from, to);

    if (artError) throw artError;

    return {
      articles: articles || [],
      totalCount: count || 0,
    };
  } catch (err) {
    console.error("Error fetching author articles:", err);
    return { articles: [], totalCount: 0 };
  }
}

// 13. Get Single Article Detail by Slug
export async function getArticleBySlug(slug: string): Promise<Article | null> {
  try {
    const supabase = await createClient();
    
    // Fetch article details
    const { data: article, error } = await supabase
      .from("articles")
      .select(`
        *,
        author:profiles(*),
        category:categories(*)
      `)
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw error;
    if (!article) return null;

    // Fetch tags for this article
    const { data: tagRefs, error: tagRefError } = await supabase
      .from("article_tags")
      .select("tag:tags(*)")
      .eq("article_id", article.id);

    if (tagRefError) throw tagRefError;
    
    // Format tags
    const tags = (tagRefs || []).map((t: any) => t.tag).filter(Boolean);
    
    return {
      ...article,
      tags,
    };
  } catch (err) {
    console.error("Error fetching article by slug:", err);
    return null;
  }
}

// 14. Get Comments for Article
export async function getArticleComments(articleId: string): Promise<Comment[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("comments")
      .select(`
        *,
        user:profiles(*)
      `)
      .eq("article_id", articleId)
      .eq("status", "approved")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching article comments:", err);
    return [];
  }
}
