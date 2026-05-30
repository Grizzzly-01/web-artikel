import { notFound } from "next/navigation";
import Link from "next/link";
import { getCategoryArticles } from "@/lib/supabase/queries";
import { formatDate, truncateText } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const currentPage = Number(resolvedSearchParams.page) || 1;
  const limit = 10;

  const result = await getCategoryArticles(slug, currentPage, limit);

  if (!result) {
    notFound();
  }

  const { articles, category, totalCount } = result;
  const totalPages = Math.ceil(totalCount / limit);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-3 w-3" /> Kembali ke Beranda
        </Link>
        
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Kategori: {category.name}
        </h1>
        {category.description && (
          <p className="text-muted-foreground max-w-xl text-sm sm:text-base">
            {category.description}
          </p>
        )}
      </div>

      <hr className="border-border/60" />

      {/* Grid */}
      {articles.length === 0 ? (
        <Card className="p-8 text-center bg-card">
          <p className="text-muted-foreground">Belum ada artikel dalam kategori ini.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map((art) => (
            <Card
              key={art.id}
              className="overflow-hidden flex flex-col sm:flex-row h-full hover:scale-[1.005] hover:shadow-md transition-all duration-200"
            >
              <Link
                href={`/articles/${art.slug}`}
                className="relative block h-48 sm:h-auto sm:w-48 bg-muted shrink-0"
              >
                {art.thumbnail_url ? (
                  <img
                    src={art.thumbnail_url}
                    alt={art.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-indigo-500/5 to-purple-500/5" />
                )}
              </Link>
              <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(art.published_at)}
                  </div>
                  <h3 className="font-bold text-lg leading-snug line-clamp-2 hover:text-primary transition-colors">
                    <Link href={`/articles/${art.slug}`}>{art.title}</Link>
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                    {art.excerpt || truncateText(art.content || "", 120)}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground font-semibold">
                  Oleh {art.author?.full_name || "Redaksi"}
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
            href={currentPage > 1 ? `/category/${slug}?page=${currentPage - 1}` : "#"}
            className={currentPage > 1 ? "" : "pointer-events-none opacity-50"}
          >
            <Button variant="outline" size="sm" className="cursor-pointer">
              Sebelumnya
            </Button>
          </Link>
          <span className="text-xs font-bold px-4">
            Halaman {currentPage} dari {totalPages}
          </span>
          <Link
            href={currentPage < totalPages ? `/category/${slug}?page=${currentPage + 1}` : "#"}
            className={currentPage < totalPages ? "" : "pointer-events-none opacity-50"}
          >
            <Button variant="outline" size="sm" className="cursor-pointer">
              Berikutnya
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
