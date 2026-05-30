import { notFound } from "next/navigation";
import Link from "next/link";
import { getAuthorProfile, getAuthorArticles } from "@/lib/supabase/queries";
import { formatDate, truncateText } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Calendar, ChevronLeft } from "lucide-react";

interface AuthorPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function AuthorProfilePage({
  params,
  searchParams,
}: AuthorPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const currentPage = Number(resolvedSearchParams.page) || 1;
  const limit = 10;

  const author = await getAuthorProfile(id);

  if (!author) {
    notFound();
  }

  const { articles, totalCount } = await getAuthorArticles(id, currentPage, limit);
  const totalPages = Math.ceil(totalCount / limit);

  return (
    <div className="space-y-10">
      {/* Back button */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-3 w-3" /> Kembali ke Beranda
        </Link>
      </div>

      {/* Author Card Profile */}
      <div className="flex flex-col sm:flex-row items-center gap-6 p-6 border border-border bg-card rounded-2xl shadow-xs">
        {author.avatar_url ? (
          <img
            src={author.avatar_url}
            alt={author.full_name || "Author"}
            className="h-24 w-24 sm:h-28 sm:w-28 rounded-full object-cover border border-border shadow-sm"
          />
        ) : (
          <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-3xl border border-primary/20">
            {author.full_name?.charAt(0).toUpperCase() || "A"}
          </div>
        )}
        <div className="flex-1 space-y-2 text-center sm:text-left">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {author.full_name || "Penulis"}
          </h1>
          <p className="text-xs uppercase tracking-wider font-semibold text-primary">
            Jurnalis &bull; Peran: {author.role}
          </p>
          {author.bio ? (
            <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
              {author.bio}
            </p>
          ) : (
            <p className="text-muted-foreground text-sm italic">
              Penulis belum menuliskan biografi singkat mereka.
            </p>
          )}
        </div>
      </div>

      {/* Articles Grid */}
      <div className="space-y-6">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight border-b border-border/80 pb-3">
          Artikel oleh {author.full_name} ({totalCount})
        </h2>

        {articles.length === 0 ? (
          <Card className="p-8 text-center bg-card">
            <p className="text-muted-foreground">Penulis belum menerbitkan artikel.</p>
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
                  {art.category && (
                    <span className="text-xs text-primary font-bold">
                      Kategori: {art.category.name}
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <Link
            href={currentPage > 1 ? `/author/${id}?page=${currentPage - 1}` : "#"}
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
            href={currentPage < totalPages ? `/author/${id}?page=${currentPage + 1}` : "#"}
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
