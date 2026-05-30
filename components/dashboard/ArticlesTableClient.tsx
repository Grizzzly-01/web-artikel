"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  deleteArticleAction,
  bulkUpdateArticleStatusAction,
  bulkDeleteArticlesAction,
} from "@/lib/supabase/actions";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { toast } from "sonner";
import {
  Edit,
  Trash2,
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
} from "lucide-react";

interface Article {
  id: string;
  title: string;
  slug: string;
  status: string;
  view_count: number;
  published_at: string | null;
  created_at: string;
  author: any;
  category: any;
}

interface ArticlesTableClientProps {
  articles: Article[];
  categories: { id: string; name: string }[];
  profile: any;
  currentPage: number;
  totalPages: number;
  statusFilter: string;
  searchQuery: string;
}

const statusOptions = [
  { label: "Semua Status", value: "all" },
  { label: "Tayang", value: "published" },
  { label: "Draft", value: "draft" },
  { label: "Arsip", value: "archived" },
];

export function ArticlesTableClient({
  articles,
  categories,
  profile,
  currentPage,
  totalPages,
  statusFilter,
  searchQuery,
}: ArticlesTableClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [localSearch, setLocalSearch] = React.useState(searchQuery);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const updateUrl = (updates: Record<string, string>) => {
    const p = new URLSearchParams(params.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v) p.set(k, v);
      else p.delete(k);
    });
    p.delete("page");
    router.push(`${pathname}?${p.toString()}`);
  };

  // Debounced search
  React.useEffect(() => {
    const timer = setTimeout(() => {
      updateUrl({ q: localSearch });
    }, 400);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const toggleAll = () =>
    setSelectedIds(selectedIds.length === articles.length ? [] : articles.map((a) => a.id));

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin hapus artikel ini?")) return;
    const res = await deleteArticleAction(id);
    if (res.success) toast.success("Artikel dihapus.");
    else toast.error(res.error);
    router.refresh();
  };

  const handleBulkAction = async (action: string) => {
    if (selectedIds.length === 0) {
      toast.warning("Pilih minimal satu artikel.");
      return;
    }
    if (!confirm(`Lakukan aksi "${action}" pada ${selectedIds.length} artikel?`)) return;
    setIsProcessing(true);
    try {
      let res;
      if (action === "delete") {
        res = await bulkDeleteArticlesAction(selectedIds);
      } else {
        res = await bulkUpdateArticleStatusAction(selectedIds, action as any);
      }
      if (res.success) {
        toast.success("Aksi berhasil dilakukan.");
        setSelectedIds([]);
      } else {
        toast.error(res.error);
      }
      router.refresh();
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "published") return <Badge variant="success" className="text-[10px]">Tayang</Badge>;
    if (status === "draft") return <Badge variant="warning" className="text-[10px]">Draft</Badge>;
    return <Badge variant="secondary" className="text-[10px]">Arsip</Badge>;
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari judul artikel..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => updateUrl({ status: e.target.value })}
          options={statusOptions}
        />
        {selectedIds.length > 0 && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              isLoading={isProcessing}
              onClick={() => handleBulkAction("published")}
              className="cursor-pointer text-xs"
            >
              Tayangkan ({selectedIds.length})
            </Button>
            <Button
              size="sm"
              variant="secondary"
              isLoading={isProcessing}
              onClick={() => handleBulkAction("archived")}
              className="cursor-pointer text-xs"
            >
              Arsipkan
            </Button>
            <Button
              size="sm"
              variant="destructive"
              isLoading={isProcessing}
              onClick={() => handleBulkAction("delete")}
              className="cursor-pointer text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === articles.length && articles.length > 0}
                    onChange={toggleAll}
                    className="rounded cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Judul</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Penulis</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Kategori</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Views</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {articles.map((article) => (
                <tr key={article.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(article.id)}
                      onChange={() => toggleSelect(article.id)}
                      className="rounded cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-3.5 min-w-[200px]">
                    <p className="font-semibold line-clamp-1 hover:text-primary transition-colors">
                      <Link href={`/dashboard/articles/${article.id}/edit`}>{article.title}</Link>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(article.created_at)}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground hidden lg:table-cell">
                    {article.author?.full_name || "—"}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground hidden md:table-cell">
                    {article.category?.name || "—"}
                  </td>
                  <td className="px-4 py-3.5">{getStatusBadge(article.status)}</td>
                  <td className="px-4 py-3.5 text-right font-semibold text-xs hidden sm:table-cell">
                    {article.view_count.toLocaleString("id")}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1 justify-end">
                      {article.status === "published" && (
                        <Link href={`/articles/${article.slug}`} target="_blank">
                          <Button variant="ghost" size="icon" className="h-7 w-7 cursor-pointer">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      )}
                      <Link href={`/dashboard/articles/${article.id}/edit`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7 cursor-pointer text-primary">
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 cursor-pointer text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(article.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {articles.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    Tidak ada artikel ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Link
            href={currentPage > 1 ? `?page=${currentPage - 1}&status=${statusFilter}&q=${searchQuery}` : "#"}
            className={currentPage <= 1 ? "pointer-events-none opacity-50" : ""}
          >
            <Button variant="outline" size="sm" className="gap-1 cursor-pointer">
              <ChevronLeft className="h-4 w-4" /> Sebelumnya
            </Button>
          </Link>
          <span className="text-xs font-bold px-3">
            {currentPage} / {totalPages}
          </span>
          <Link
            href={currentPage < totalPages ? `?page=${currentPage + 1}&status=${statusFilter}&q=${searchQuery}` : "#"}
            className={currentPage >= totalPages ? "pointer-events-none opacity-50" : ""}
          >
            <Button variant="outline" size="sm" className="gap-1 cursor-pointer">
              Berikutnya <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
