export type UserRole = 'admin' | 'editor' | 'author';
export type ArticleStatus = 'draft' | 'published' | 'archived';
export type CommentStatus = 'pending' | 'approved' | 'rejected' | 'spam';

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null; // HTML from TipTap
  thumbnail_url: string | null;
  status: ArticleStatus;
  author_id: string | null;
  category_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  og_image_url: string | null;
  view_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  
  // Joined relation fields (optional/populated via queries)
  author?: Profile | null;
  category?: Category | null;
  tags?: Tag[];
}

export interface ArticleTag {
  article_id: string;
  tag_id: string;
}

export interface Comment {
  id: string;
  article_id: string;
  user_id: string;
  content: string;
  status: CommentStatus;
  created_at: string;
  
  // Joined relation fields
  user?: Profile;
  article?: {
    title: string;
    slug: string;
  };
}

export interface ArticleView {
  id: string;
  article_id: string;
  viewer_ip: string | null;
  viewed_at: string;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  tagline: string;
  logo_url: string | null;
  auto_moderate_comments: boolean;
  meta_title: string | null;
  meta_description: string | null;
  og_image_url: string | null;
  updated_at: string;
}

export interface DashboardStats {
  totalArticles: number;
  totalViews: number;
  totalComments: number;
  totalAuthors: number;
}
