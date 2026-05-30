"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import {
  moderateCommentAction,
  deleteCommentAction,
  bulkModerateCommentsAction,
  bulkDeleteCommentsAction,
} from "@/lib/supabase/actions";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { toast } from "sonner";
import {
  MessageSquare,
  CheckCircle,
  XCircle,
  Trash2,
  Loader2,
  Clock,
  ExternalLink,
} from "lucide-react";

interface Comment {
  id: string;
  content: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  user: {
    full_name: string;
    avatar_url: string | null;
  } | null;
  article: {
    title: string;
    slug: string;
  } | null;
}

export default function CommentsPage() {
  const supabase = createClient();

  const [comments, setComments] = React.useState<Comment[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<string>("pending");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [isProcessing, setIsProcessing] = React.useState(false);

  React.useEffect(() => {
    fetchComments();
  }, [activeTab]);

  const fetchComments = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("comments")
        .select(`
          id,
          content,
          status,
          created_at,
          user:profiles(full_name, avatar_url),
          article:articles(title, slug)
        `)
        .eq("status", activeTab)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setComments((data as any) || []);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat komentar");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.length === comments.length ? [] : comments.map((c) => c.id)
    );
  };

  const handleModeration = async (id: string, status: "approved" | "rejected") => {
    try {
      const res = await moderateCommentAction(id, status);
      if (res.success) {
        toast.success(`Komentar ${status === "approved" ? "disetujui" : "ditolak"}.`);
        fetchComments();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses moderasi");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus komentar ini secara permanen?")) return;
    try {
      const res = await deleteCommentAction(id);
      if (res.success) {
        toast.success("Komentar dihapus.");
        fetchComments();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus komentar");
    }
  };

  const handleBulkModeration = async (status: "approved" | "rejected") => {
    if (selectedIds.length === 0) return;
    setIsProcessing(true);
    try {
      const res = await bulkModerateCommentsAction(selectedIds, status);
      if (res.success) {
        toast.success(`${selectedIds.length} komentar diproses.`);
        fetchComments();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses aksi massal");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Yakin ingin menghapus secara permanen ${selectedIds.length} komentar?`)) return;
    setIsProcessing(true);
    try {
      const res = await bulkDeleteCommentsAction(selectedIds);
      if (res.success) {
        toast.success("Komentar berhasil dihapus massal.");
        fetchComments();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses hapus massal");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" /> Moderasi Komentar
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Tinjau, setujui, tolak, atau hapus komentar pembaca di artikel.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-3">
        <Tabs
          tabs={[
            { id: "pending", label: "Menunggu Tinjauan" },
            { id: "approved", label: "Disetujui" },
            { id: "rejected", label: "Ditolak" },
          ]}
          activeTabId={activeTab}
          onChange={(id) => {
            setActiveTab(id);
            setSelectedIds([]);
          }}
        />

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-semibold">
              Terpilih {selectedIds.length} item:
            </span>
            {activeTab !== "approved" && (
              <Button
                size="sm"
                variant="secondary"
                className="gap-1 cursor-pointer text-xs"
                isLoading={isProcessing}
                onClick={() => handleBulkModeration("approved")}
              >
                <CheckCircle className="h-3.5 w-3.5" /> Setujui
              </Button>
            )}
            {activeTab !== "rejected" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1 cursor-pointer text-xs"
                isLoading={isProcessing}
                onClick={() => handleBulkModeration("rejected")}
              >
                <XCircle className="h-3.5 w-3.5" /> Tolak
              </Button>
            )}
            <Button
              size="sm"
              variant="destructive"
              className="gap-1 cursor-pointer text-xs"
              isLoading={isProcessing}
              onClick={handleBulkDelete}
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus
            </Button>
          </div>
        )}
      </div>

      <div className="pt-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : comments.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">
            Belum ada komentar dalam status ini.
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Select All Row */}
            <div className="flex items-center gap-2 px-2 text-xs font-semibold text-muted-foreground">
              <input
                type="checkbox"
                checked={selectedIds.length === comments.length}
                onChange={handleSelectAll}
                className="rounded cursor-pointer"
              />
              <span>Pilih Semua Komentar</span>
            </div>

            {comments.map((comment) => (
              <Card
                key={comment.id}
                className={`p-4 border transition-all duration-200 ${
                  selectedIds.includes(comment.id) ? "border-primary bg-primary/5" : "border-border hover:shadow-xs"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(comment.id)}
                    onChange={() => handleSelect(comment.id)}
                    className="rounded cursor-pointer mt-1"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">
                          {comment.user?.full_name || "Pembaca"}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(comment.created_at)}
                        </span>
                      </div>

                      {/* Badges & Actions */}
                      <div className="flex items-center gap-1.5">
                        {activeTab !== "approved" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleModeration(comment.id, "approved")}
                            className="cursor-pointer"
                          >
                            Setujui
                          </Button>
                        )}
                        {activeTab !== "rejected" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleModeration(comment.id, "rejected")}
                            className="cursor-pointer"
                          >
                            Tolak
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 cursor-pointer"
                          onClick={() => handleDelete(comment.id)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed">{comment.content}</p>

                    {comment.article && (
                      <div className="bg-muted/40 rounded-lg p-2 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground truncate">
                          Artikel: <strong className="text-foreground">{comment.article.title}</strong>
                        </span>
                        <a
                          href={`/articles/${comment.article.slug}`}
                          target="_blank"
                          className="text-primary font-semibold hover:underline flex items-center gap-1 shrink-0 ml-2"
                        >
                          Lihat <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
