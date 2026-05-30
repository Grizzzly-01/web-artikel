"use client";

import * as React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createCommentAction } from "@/lib/supabase/actions";
import { Comment, Profile } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { toast } from "sonner";
import { Send, MessageSquare } from "lucide-react";

interface CommentsSectionProps {
  articleId: string;
  initialComments: Comment[];
  currentUser: Profile | null;
}

export function CommentsSection({
  articleId,
  initialComments,
  currentUser,
}: CommentsSectionProps) {
  const [comments, setComments] = React.useState<Comment[]>(initialComments);
  const [content, setContent] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const supabase = createClient();

  // Function to refetch comments from client
  const refreshComments = React.useCallback(async () => {
    const { data, error } = await supabase
      .from("comments")
      .select("*, user:profiles(*)")
      .eq("article_id", articleId)
      .eq("status", "approved")
      .order("created_at", { ascending: true });

    if (!error && data) {
      setComments(data as Comment[]);
    }
  }, [articleId, supabase]);

  // Realtime comments subscription
  React.useEffect(() => {
    const channel = supabase
      .channel(`realtime:comments:${articleId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
          filter: `article_id=eq.${articleId}`,
        },
        () => {
          refreshComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [articleId, supabase, refreshComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await createCommentAction(articleId, content.trim());
      if (res.success) {
        setContent("");
        if (res.isAutoApproved) {
          toast.success("Komentar berhasil dikirim!");
        } else {
          toast.info("Komentar Anda sedang menunggu moderasi.");
        }
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengirim komentar");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8" id="comments">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-bold">Komentar ({comments.length})</h3>
      </div>

      {/* Form Submit */}
      {currentUser ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            placeholder="Tulis opini atau pertanyaan Anda..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={1000}
            className="resize-none"
            required
          />
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>Maksimal 1000 karakter</span>
            <Button
              type="submit"
              size="sm"
              isLoading={isSubmitting}
              className="gap-1 cursor-pointer"
            >
              Kirim <Send className="h-3 w-3" />
            </Button>
          </div>
        </form>
      ) : (
        <div className="p-4 bg-muted/40 rounded-lg text-center border border-dashed border-border text-sm">
          Silakan{" "}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Login
          </Link>{" "}
          terlebih dahulu untuk mengirim komentar.
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-6">
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Belum ada komentar. Jadilah yang pertama berkomentar!
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 text-sm animate-in fade-in-50 duration-200">
              {comment.user?.avatar_url ? (
                <img
                  src={comment.user.avatar_url}
                  alt={comment.user.full_name || "User"}
                  className="h-8 w-8 rounded-full object-cover shrink-0 mt-0.5 border border-border"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-secondary text-foreground flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-border">
                  {comment.user?.full_name?.charAt(0).toUpperCase() || "U"}
                </div>
              )}
              <div className="flex-1 bg-card border border-border rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-bold hover:underline cursor-pointer">
                    {comment.user?.full_name || "Nama Pengguna"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(comment.created_at)}
                  </span>
                </div>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {comment.content}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
