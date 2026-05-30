"use server";

import { createClient, createAdminClient } from "./server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { ArticleStatus, CommentStatus, UserRole } from "@/lib/types";

// --- AUTH ACTIONS ---

export async function signInAction(email: string, password: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal masuk" };
  }
}

export async function signUpAction(email: string, password: string, fullName: string) {
  try {
    const supabase = await createClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
        emailRedirectTo: `${siteUrl}/api/auth/callback`,
      },
    });
    if (error) throw error;
    return { success: true, user: data.user };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mendaftar" };
  }
}

// --- COMMENTS ACTIONS ---

export async function createCommentAction(articleId: string, content: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw new Error("Anda harus masuk terlebih dahulu.");

    // Check auto moderation
    const { data: settings } = await supabase
      .from("site_settings")
      .select("auto_moderate_comments")
      .eq("id", 1)
      .single();

    const isAutoApproved = settings?.auto_moderate_comments ?? false;
    const status: CommentStatus = isAutoApproved ? "approved" : "pending";

    const { data, error } = await supabase
      .from("comments")
      .insert({
        article_id: articleId,
        user_id: user.id,
        content,
        status,
      })
      .select("*, user:profiles(*)")
      .single();

    if (error) throw error;

    revalidatePath(`/articles/[slug]`, "layout");
    return { success: true, comment: data, isAutoApproved };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mengirim komentar" };
  }
}

// --- ARTICLE VIEWS INCREMENT ---

export async function recordArticleViewAction(articleId: string) {
  try {
    const supabase = await createClient();
    const headersList = await headers();
    const ip = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown";

    // 1. Log views
    await supabase.from("article_views").insert({
      article_id: articleId,
      viewer_ip: ip,
    });

    // 2. Call RPC to increment count
    const { error: rpcError } = await supabase.rpc("increment_article_view", {
      article_uuid: articleId,
    });
    if (rpcError) throw rpcError;

    return { success: true };
  } catch (err: any) {
    console.error("Error logging article view:", err);
    return { success: false, error: err.message };
  }
}

// --- DASHBOARD: ARTICLES CRUD ---

export async function createArticleAction(payload: {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  thumbnail_url: string | null;
  status: ArticleStatus;
  category_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  og_image_url: string | null;
  published_at: string | null;
  tag_ids: string[];
}) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw new Error("Anda harus masuk.");

    // Validate that the user is allowed to insert (admin, editor, or author)
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || !["admin", "editor", "author"].includes(profile.role)) {
      throw new Error("Anda tidak memiliki izin.");
    }

    // Insert article
    const { data: article, error } = await supabase
      .from("articles")
      .insert({
        title: payload.title,
        slug: payload.slug,
        excerpt: payload.excerpt,
        content: payload.content,
        thumbnail_url: payload.thumbnail_url,
        status: payload.status,
        author_id: user.id,
        category_id: payload.category_id,
        meta_title: payload.meta_title,
        meta_description: payload.meta_description,
        og_image_url: payload.og_image_url,
        published_at: payload.published_at,
      })
      .select()
      .single();

    if (error) throw error;

    // Insert tags
    if (payload.tag_ids && payload.tag_ids.length > 0) {
      const tagRows = payload.tag_ids.map((tagId) => ({
        article_id: article.id,
        tag_id: tagId,
      }));
      const { error: tagError } = await supabase.from("article_tags").insert(tagRows);
      if (tagError) throw tagError;
    }

    revalidatePath("/", "layout");
    return { success: true, articleId: article.id };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal membuat artikel" };
  }
}

export async function updateArticleAction(
  articleId: string,
  payload: {
    title: string;
    slug: string;
    excerpt: string | null;
    content: string | null;
    thumbnail_url: string | null;
    status: ArticleStatus;
    category_id: string | null;
    meta_title: string | null;
    meta_description: string | null;
    og_image_url: string | null;
    published_at: string | null;
    tag_ids: string[];
  }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw new Error("Anda harus masuk.");

    // Update article
    const { error } = await supabase
      .from("articles")
      .update({
        title: payload.title,
        slug: payload.slug,
        excerpt: payload.excerpt,
        content: payload.content,
        thumbnail_url: payload.thumbnail_url,
        status: payload.status,
        category_id: payload.category_id,
        meta_title: payload.meta_title,
        meta_description: payload.meta_description,
        og_image_url: payload.og_image_url,
        published_at: payload.published_at,
        updated_at: new Date().toISOString(),
      })
      .eq("id", articleId);

    if (error) throw error;

    // Delete existing tags mapping
    await supabase.from("article_tags").delete().eq("article_id", articleId);

    // Insert new tags mapping
    if (payload.tag_ids && payload.tag_ids.length > 0) {
      const tagRows = payload.tag_ids.map((tagId) => ({
        article_id: articleId,
        tag_id: tagId,
      }));
      const { error: tagError } = await supabase.from("article_tags").insert(tagRows);
      if (tagError) throw tagError;
    }

    revalidatePath("/", "layout");
    revalidatePath(`/articles/${payload.slug}`);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memperbarui artikel" };
  }
}

export async function deleteArticleAction(articleId: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("articles").delete().eq("id", articleId);
    if (error) throw error;
    
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menghapus artikel" };
  }
}

export async function bulkUpdateArticleStatusAction(articleIds: string[], status: ArticleStatus) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("articles")
      .update({ status, updated_at: new Date().toISOString() })
      .in("id", articleIds);

    if (error) throw error;
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memproses bulk action" };
  }
}

export async function bulkDeleteArticlesAction(articleIds: string[]) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("articles").delete().in("id", articleIds);
    if (error) throw error;
    
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memproses hapus massal" };
  }
}

// --- DASHBOARD: CATEGORIES CRUD ---

export async function createCategoryAction(name: string, slug: string, description: string | null) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("categories")
      .insert({ name, slug, description });
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal membuat kategori" };
  }
}

export async function updateCategoryAction(id: string, name: string, slug: string, description: string | null) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("categories")
      .update({ name, slug, description })
      .eq("id", id);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memperbarui kategori" };
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menghapus kategori" };
  }
}

// --- DASHBOARD: TAGS CRUD ---

export async function createTagAction(name: string, slug: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("tags").insert({ name, slug });
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal membuat tag" };
  }
}

export async function updateTagAction(id: string, name: string, slug: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("tags")
      .update({ name, slug })
      .eq("id", id);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memperbarui tag" };
  }
}

export async function deleteTagAction(id: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("tags").delete().eq("id", id);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menghapus tag" };
  }
}

// --- DASHBOARD: COMMENTS MODERATION ---

export async function moderateCommentAction(id: string, status: CommentStatus) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("comments")
      .update({ status })
      .eq("id", id);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memoderasi komentar" };
  }
}

export async function deleteCommentAction(id: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menghapus komentar" };
  }
}

export async function bulkModerateCommentsAction(ids: string[], status: CommentStatus) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("comments")
      .update({ status })
      .in("id", ids);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memproses bulk action" };
  }
}

export async function bulkDeleteCommentsAction(ids: string[]) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("comments").delete().in("id", ids);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal memproses hapus massal" };
  }
}

// --- DASHBOARD: USER MANAGEMENT (ADMIN ONLY) ---

export async function updateUserRoleAction(userId: string, role: UserRole) {
  try {
    const supabase = await createAdminClient();
    
    // Update role inside profiles (RLS allows admin to do all, but we use admin client to bypass any issue)
    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", userId);

    if (error) throw error;
    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mengubah role pengguna" };
  }
}

export async function toggleSuspendUserAction(userId: string, active: boolean) {
  try {
    const supabase = await createAdminClient();
    
    // In Supabase, suspending a user is done by banning them or updating their auth status via admin API
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      ban_duration: active ? "none" : "876600h", // Ban for 100 years if disabling
    });

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mengubah status penangguhan" };
  }
}

// --- DASHBOARD: WEBSITE SETTINGS ---

export async function updateSiteSettingsAction(payload: {
  site_name: string;
  tagline: string;
  logo_url: string | null;
  auto_moderate_comments: boolean;
  meta_title: string | null;
  meta_description: string | null;
  og_image_url: string | null;
}) {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("site_settings")
      .update({
        ...payload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) throw error;
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menyimpan pengaturan" };
  }
}
