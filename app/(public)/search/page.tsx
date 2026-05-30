"use client";

import * as React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatDate, truncateText } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Calendar, Search, Loader2, Filter, X } from "lucide-react";
import { Category, Article } from "@/lib/types";

interface SearchResult {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  thumbnail_url: string | null;
  status: string;
  view_count: number;
  published_at: string | null;
  created_at: string;
  author_id: string | null;
  author_name: string | null;
  author_avatar: string | null;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
}

export default function SearchPage() {
  const supabase = createClient();

  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [page, setPage] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);
  const limit = 12;

  // Load categories on mount
  React.useEffect(() => {
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => {
        if (data) setCategories(data);
      });
  }, []);

  // Debounce the query input by 300ms
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Trigger search when debounced query or filters change
  React.useEffect(() => {
    if (debouncedQuery.trim() !== "" || categoryFilter || dateFrom || dateTo) {
      performSearch(1);
    } else {
      setResults([]);
      setHasSearched(false);
    }
  }, [debouncedQuery, categoryFilter, dateFrom, dateTo]);

  const performSearch = async (pageNum: number) => {
    setIsLoading(true);
    setHasSearched(true);
    try {
      const { data, error } = await supabase.rpc("search_articles", {
        query_text: debouncedQuery.trim() || null,
        category_slug_filter: categoryFilter || null,
        author_id_filter: null,
        date_from: dateFrom ? new Date(dateFrom).toISOString() : null,
        date_to: dateTo ? new Date(dateTo + "T23:59:59").toISOString() : null,
        limit_val: limit,
        offset_val: (pageNum - 1) * limit,
      });

      if (error) throw error;
      if (pageNum === 1) {
        setResults(data || []);
      } else {
        setResults((prev) => [...prev, ...(data || [])]);
      }
      // Note: To get exact count we'd need a separate count query; approximate here
      setTotalCount(data?.length === limit ? (pageNum * limit) + 1 : (pageNum - 1) * limit + (data?.length || 0));
      setPage(pageNum);
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const clearFilters = () => {
    setQuery("");
    setCategoryFilter("");
    setDateFrom("");
    setDateTo("");
    setResults([]);
    setHasSearched(false);
  };

  const hasFilters = query || categoryFilter || dateFrom || dateTo;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Cari Berita
        </h1>
        <p className="text-muted-foreground text-sm">
          Temukan artikel yang Anda cari menggunakan kata kunci, kategori, atau rentang tanggal.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
        {/* Main search input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Ketik kata kunci artikel..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 h-12 text-base"
            autoFocus
          />
          {isLoading && (
            <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {/* Filter row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="Semua Kategori"
            options={categories.map((c) => ({ label: c.name, value: c.slug }))}
          />
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Dari Tanggal</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Sampai Tanggal</label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-muted-foreground">
              {hasSearched && !isLoading && (
                <span>
                  Menemukan <span className="font-bold text-foreground">{results.length}</span> hasil
                </span>
              )}
            </p>
            <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-xs cursor-pointer">
              <X className="h-3 w-3" /> Hapus Filter
            </Button>
          </div>
        )}
      </div>

      {/* Results */}
      {!hasSearched && !isLoading && (
        <div className="text-center py-16 space-y-3 text-muted-foreground">
          <Search className="h-12 w-12 mx-auto opacity-20" />
          <p className="text-sm font-medium">Mulai ketik untuk mencari artikel</p>
          <p className="text-xs">Gunakan kata kunci, filter kategori, atau rentang tanggal</p>
        </div>
      )}

      {hasSearched && !isLoading && results.length === 0 && (
        <div className="text-center py-16 space-y-3 text-muted-foreground">
          <Search className="h-12 w-12 mx-auto opacity-20" />
          <p className="text-sm font-semibold">Tidak ada artikel ditemukan</p>
          <p className="text-xs">Coba gunakan kata kunci lain atau hapus beberapa filter</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {results.map((result) => (
              <Card
                key={result.id}
                className="flex flex-col sm:flex-row overflow-hidden hover:shadow-md hover:scale-[1.005] transition-all duration-200"
              >
                <Link
                  href={`/articles/${result.slug}`}
                  className="relative block h-40 sm:h-auto sm:w-44 bg-muted shrink-0 overflow-hidden"
                >
                  {result.thumbnail_url ? (
                    <img
                      src={result.thumbnail_url}
                      alt={result.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-indigo-500/5 to-purple-500/5" />
                  )}
                </Link>

                <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div className="space-y-1.5">
                    {result.category_name && (
                      <Link href={`/category/${result.category_slug}`}>
                        <Badge variant="secondary" className="text-xs cursor-pointer">
                          {result.category_name}
                        </Badge>
                      </Link>
                    )}
                    <h3 className="font-bold text-sm sm:text-base leading-snug line-clamp-2 hover:text-primary transition-colors">
                      <Link href={`/articles/${result.slug}`}>{result.title}</Link>
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {result.excerpt || truncateText(result.title, 100)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {result.published_at
                        ? new Date(result.published_at).toLocaleDateString("id-ID")
                        : "-"}
                    </span>
                    {result.author_name && (
                      <span className="font-medium">— {result.author_name}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Load more */}
          {results.length === page * limit && (
            <div className="text-center">
              <Button
                variant="outline"
                isLoading={isLoading}
                onClick={() => performSearch(page + 1)}
                className="cursor-pointer"
              >
                Muat Lebih Banyak
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
