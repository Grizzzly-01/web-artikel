import Link from "next/link";
import {
  getFeaturedArticle,
  getRecentArticles,
  getPopularArticles,
  getCategories,
  getTags,
} from "@/lib/supabase/queries";
import { formatDate, readTimeEstimate, truncateText, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Calendar, Clock, Eye, ChevronLeft, ChevronRight, TrendingUp } from "lucide-react";

interface HomeProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function HomePage({ searchParams }: HomeProps) {
  const resolvedSearchParams = await searchParams;
  const currentPage = Number(resolvedSearchParams.page) || 1;
  const articlesPerPage = 12;

  // Fetch all home data in parallel
  const [
    featuredArticle,
    { articles, totalCount },
    popularArticles,
    categories,
    tags,
  ] = await Promise.all([
    getFeaturedArticle(),
    getRecentArticles(currentPage, articlesPerPage),
    getPopularArticles(5),
    getCategories(),
    getTags(),
  ]);

  const totalPages = Math.ceil(totalCount / articlesPerPage);

  return (
    <div className="space-y-12">
      {/* 1. Hero Section - Featured Article */}
      {featuredArticle && currentPage === 1 && (
        <section className="relative rounded-2xl overflow-hidden bg-card border border-border shadow-md transition-all duration-300 hover:shadow-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 relative h-72 sm:h-96 lg:h-[450px]">
              {featuredArticle.thumbnail_url ? (
                <img
                  src={featuredArticle.thumbnail_url}
                  alt={featuredArticle.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 flex items-center justify-center">
                  <span className="text-muted-foreground font-medium text-sm">No cover image</span>
                </div>
              )}
              {/* Category Badge */}
              {featuredArticle.category && (
                <div className="absolute top-4 left-4">
                  <Link href={`/category/${featuredArticle.category.slug}`}>
                    <Badge className="bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-3 py-1 cursor-pointer">
                      {featuredArticle.category.name}
                    </Badge>
                  </Link>
                </div>
              )}
            </div>
            
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(featuredArticle.published_at)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {readTimeEstimate(featuredArticle.content)} mnt baca
                  </span>
                </div>
                
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight hover:text-primary transition-colors">
                  <Link href={`/articles/${featuredArticle.slug}`}>
                    {featuredArticle.title}
                  </Link>
                </h1>
                
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  {truncateText(featuredArticle.excerpt || featuredArticle.content, 180)}
                </p>
              </div>

              {/* Author info & CTA */}
              <div className="pt-6 border-t border-border/60 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {featuredArticle.author?.avatar_url ? (
                    <img
                      src={featuredArticle.author.avatar_url}
                      alt={featuredArticle.author.full_name || "Author"}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {featuredArticle.author?.full_name?.charAt(0).toUpperCase() || "A"}
                    </div>
                  )}
                  <div>
                    <Link href={`/author/${featuredArticle.author?.id}`}>
                      <p className="text-sm font-semibold hover:underline cursor-pointer">
                        {featuredArticle.author?.full_name || "Penulis"}
                      </p>
                    </Link>
                    <p className="text-xs text-muted-foreground">Editor</p>
                  </div>
                </div>

                <Link href={`/articles/${featuredArticle.slug}`}>
                  <Button size="sm" className="font-semibold cursor-pointer">Baca Artikel</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. Main Content Grid & Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Articles List */}
        <div className="lg:col-span-8 space-y-8">
          <div className="flex items-center justify-between border-b border-border/80 pb-4">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Artikel Terbaru
            </h2>
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              Total: {totalCount} berita
            </span>
          </div>

          {articles.length === 0 ? (
            <Card className="p-8 text-center bg-card">
              <p className="text-muted-foreground">Belum ada artikel yang dipublikasikan.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {articles.map((art) => (
                <Card
                  key={art.id}
                  className="overflow-hidden flex flex-col h-full hover:-translate-y-1 transition-all duration-300 shadow-xs hover:shadow-md border border-border"
                >
                  <Link href={`/articles/${art.slug}`} className="relative block h-48 w-full group overflow-hidden">
                    {art.thumbnail_url ? (
                      <img
                        src={art.thumbnail_url}
                        alt={art.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-muted to-border/40 flex items-center justify-center">
                        <span className="text-xs text-muted-foreground">No Thumbnail</span>
                      </div>
                    )}
                    {art.category && (
                      <div className="absolute top-3 left-3">
                        <Badge variant="secondary" className="bg-background/90 text-foreground backdrop-blur-xs font-semibold">
                          {art.category.name}
                        </Badge>
                      </div>
                    )}
                  </Link>

                  <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(art.published_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {art.view_count}
                        </span>
                      </div>

                      <h3 className="font-bold text-base sm:text-lg leading-snug line-clamp-2 hover:text-primary transition-colors">
                        <Link href={`/articles/${art.slug}`}>{art.title}</Link>
                      </h3>

                      <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                        {art.excerpt || truncateText(art.content || "", 120)}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-border/40 flex items-center gap-2">
                      {art.author?.avatar_url ? (
                        <img
                          src={art.author.avatar_url}
                          alt={art.author.full_name || "Author"}
                          className="h-6 w-6 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">
                          {art.author?.full_name?.charAt(0).toUpperCase() || "A"}
                        </div>
                      )}
                      <span className="text-xs font-semibold text-muted-foreground">
                        By {art.author?.full_name || "Penulis"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              <Link
                href={currentPage > 1 ? `/?page=${currentPage - 1}` : "#"}
                className={cn("pointer-events-none opacity-50", {
                  "pointer-events-auto opacity-100": currentPage > 1,
                })}
              >
                <Button variant="outline" size="sm" className="gap-1 cursor-pointer">
                  <ChevronLeft className="h-4 w-4" /> Sebelumnya
                </Button>
              </Link>

              <span className="text-xs font-bold px-4">
                Halaman {currentPage} dari {totalPages}
              </span>

              <Link
                href={currentPage < totalPages ? `/?page=${currentPage + 1}` : "#"}
                className={cn("pointer-events-none opacity-50", {
                  "pointer-events-auto opacity-100": currentPage < totalPages,
                })}
              >
                <Button variant="outline" size="sm" className="gap-1 cursor-pointer">
                  Berikutnya <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Right: Sidebar widgets */}
        <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-24">
          {/* Categories Widget */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-border/80 pb-3 mb-4 flex items-center gap-2">
              Kategori Terpopuler
            </h3>
            <div className="flex flex-col gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="flex items-center justify-between text-sm py-2 px-3 hover:bg-muted rounded-lg transition-all font-medium hover:text-primary group"
                >
                  <span>{cat.name}</span>
                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              ))}
            </div>
          </div>

          {/* Popular Articles Widget */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-border/80 pb-3 mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Artikel Terpopuler
            </h3>
            <div className="space-y-4">
              {popularArticles.map((art, idx) => (
                <div key={art.id} className="flex gap-3 group">
                  <div className="font-extrabold text-2xl text-muted-foreground/30 group-hover:text-primary transition-colors w-6 text-center">
                    {idx + 1}
                  </div>
                  <div className="flex-1 space-y-1">
                    <h4 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                      <Link href={`/articles/${art.slug}`}>{art.title}</Link>
                    </h4>
                    <p className="text-xs text-muted-foreground">{art.view_count} views</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tags Cloud Widget */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b border-border/80 pb-3 mb-4">
              Kumpulan Tag
            </h3>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {tags.map((tag) => (
                <Link key={tag.id} href={`/tag/${tag.slug}`}>
                  <Badge variant="outline" className="hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors text-xs py-1 px-2.5 font-medium cursor-pointer">
                    #{tag.name}
                  </Badge>
                </Link>
              ))}
              {tags.length === 0 && (
                <p className="text-xs text-muted-foreground">Belum ada tag.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
