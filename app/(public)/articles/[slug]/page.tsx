import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import {
  getArticleBySlug,
  getArticleComments,
  getRelatedArticles,
  getCurrentUser,
} from "@/lib/supabase/queries";
import { formatDate, readTimeEstimate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { CommentsSection } from "@/components/article/CommentsSection";
import { ViewRecorder } from "@/components/article/ViewRecorder";
import {
  Calendar,
  Clock,
  Eye,
  Share2,
  ChevronLeft,
  Link2,
} from "lucide-react";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

// 1. Generate Dynamic Metadata for SEO
export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    return {
      title: "Artikel Tidak Ditemukan - ARNews",
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const ogImage =
    article.og_image_url ||
    article.thumbnail_url ||
    `${siteUrl}/og-placeholder.png`;

  return {
    title: `${article.meta_title || article.title} | ARNews`,
    description: article.meta_description || article.excerpt,
    alternates: {
      canonical: `${siteUrl}/articles/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description: article.excerpt || undefined,
      url: `${siteUrl}/articles/${article.slug}`,
      type: "article",
      publishedTime: article.published_at || undefined,
      modifiedTime: article.updated_at || undefined,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt || undefined,
      images: [ogImage],
    },
  };
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article || article.status !== "published") {
    notFound();
  }

  const [comments, relatedArticles, currentUser] = await Promise.all([
    getArticleComments(article.id),
    article.category_id
      ? getRelatedArticles(article.category_id, article.id, 3)
      : Promise.resolve([]),
    getCurrentUser(),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const articleUrl = `${siteUrl}/articles/${article.slug}`;

  // JSON-LD Structured Data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": article.title,
    "image": [article.thumbnail_url || `${siteUrl}/og-placeholder.png`],
    "datePublished": article.published_at || article.created_at,
    "dateModified": article.updated_at || article.created_at,
    "author": [
      {
        "@type": "Person",
        "name": article.author?.full_name || "ARNews Reporter",
        "url": `${siteUrl}/author/${article.author_id}`,
      },
    ],
  };

  return (
    <article className="max-w-4xl mx-auto space-y-10 py-6">
      {/* JSON-LD Script Output */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Record views */}
      <ViewRecorder articleId={article.id} />

      {/* Back button */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Kembali ke Beranda
        </Link>
      </div>

      {/* Article Header */}
      <div className="space-y-4">
        {article.category && (
          <Link href={`/category/${article.category.slug}`}>
            <Badge className="font-semibold px-3 py-1 cursor-pointer">
              {article.category.name}
            </Badge>
          </Link>
        )}

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
          {article.title}
        </h1>

        <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
          {article.excerpt}
        </p>

        {/* Author info & Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-y border-border/80 py-4">
          <div className="flex items-center gap-3">
            {article.author?.avatar_url ? (
              <img
                src={article.author.avatar_url}
                alt={article.author.full_name || "Author"}
                className="h-10 w-10 rounded-full object-cover border border-border"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                {article.author?.full_name?.charAt(0).toUpperCase() || "A"}
              </div>
            )}
            <div>
              <Link href={`/author/${article.author?.id}`}>
                <p className="text-sm font-bold hover:underline cursor-pointer">
                  {article.author?.full_name || "Penulis"}
                </p>
              </Link>
              <p className="text-xs text-muted-foreground capitalize">
                {article.author?.role || "Jurnalis"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground font-semibold uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(article.published_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {readTimeEstimate(article.content)} Menit Baca
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {article.view_count} Kali Dibaca
            </span>
          </div>
        </div>
      </div>

      {/* Main image */}
      {article.thumbnail_url && (
        <div className="aspect-video w-full rounded-2xl overflow-hidden shadow-md border border-border bg-muted">
          <img
            src={article.thumbnail_url}
            alt={article.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Article Content */}
      <div
        className="ProseMirror prose dark:prose-invert max-w-none text-foreground/90 selection:bg-indigo-500/20"
        dangerouslySetInnerHTML={{ __html: article.content || "" }}
      />

      {/* Tags list */}
      {article.tags && article.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-6">
          {article.tags.map((tag) => (
            <Link key={tag.id} href={`/tag/${tag.slug}`}>
              <Badge variant="secondary" className="hover:bg-muted transition-colors cursor-pointer font-medium">
                #{tag.name}
              </Badge>
            </Link>
          ))}
        </div>
      )}

      {/* Social media sharing panel */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border border-border bg-card rounded-2xl">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Share2 className="h-4 w-4 text-primary" /> Bagikan Artikel ini
        </div>
        <div className="flex gap-2">
          {/* Facebook */}
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm" className="gap-1.5 cursor-pointer">
              <svg className="h-4 w-4 text-blue-600 fill-current" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </Button>
          </a>

          {/* Twitter / X */}
          <a
            href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(articleUrl)}&text=${encodeURIComponent(article.title)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm" className="gap-1.5 cursor-pointer">
              <svg className="h-3.5 w-3.5 text-foreground fill-current" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              X / Twitter
            </Button>
          </a>

          {/* WhatsApp */}
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + " " + articleUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm" className="gap-1.5 cursor-pointer font-semibold text-emerald-600 dark:text-emerald-400">
              WhatsApp
            </Button>
          </a>
        </div>
      </div>

      {/* Related Articles Section */}
      {relatedArticles.length > 0 && (
        <div className="space-y-6 border-t border-border pt-10">
          <h3 className="text-xl font-bold tracking-tight">Artikel Terkait</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedArticles.map((rel) => (
              <Card
                key={rel.id}
                className="overflow-hidden flex flex-col h-full hover:scale-[1.01] transition-transform duration-200"
              >
                <Link
                  href={`/articles/${rel.slug}`}
                  className="relative block h-32 w-full bg-muted"
                >
                  {rel.thumbnail_url ? (
                    <img
                      src={rel.thumbnail_url}
                      alt={rel.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-indigo-500/5 to-purple-500/5" />
                  )}
                </Link>
                <CardContent className="p-4 flex-1 flex flex-col justify-between">
                  <h4 className="font-semibold text-sm leading-snug line-clamp-2 hover:text-primary">
                    <Link href={`/articles/${rel.slug}`}>{rel.title}</Link>
                  </h4>
                  <p className="text-xs text-muted-foreground mt-2">
                    {formatDate(rel.published_at)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Comments Section */}
      <div className="border-t border-border pt-10">
        <CommentsSection
          articleId={article.id}
          initialComments={comments}
          currentUser={currentUser}
        />
      </div>
    </article>
  );
}
