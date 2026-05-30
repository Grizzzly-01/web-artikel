"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { TipTapEditor } from "@/components/editor/TipTapEditor";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { createArticleAction, updateArticleAction } from "@/lib/supabase/actions";
import { createClient } from "@/lib/supabase/client";
import { generateSlug } from "@/lib/utils";
import { toast } from "sonner";
import { Article, Category, Tag } from "@/lib/types";
import {
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  X,
  Upload,
  Save,
  Send,
  Loader2,
} from "lucide-react";

interface ArticleFormProps {
  article?: Article;
  categories: Category[];
  tags: Tag[];
}

export function ArticleForm({ article, categories, tags }: ArticleFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const isEditing = !!article;

  const [title, setTitle] = React.useState(article?.title || "");
  const [slug, setSlug] = React.useState(article?.slug || "");
  const [excerpt, setExcerpt] = React.useState(article?.excerpt || "");
  const [content, setContent] = React.useState(article?.content || "");
  const [categoryId, setCategoryId] = React.useState(article?.category_id || "");
  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>(
    article?.tags?.map((t) => t.id) || []
  );
  const [thumbnailUrl, setThumbnailUrl] = React.useState(article?.thumbnail_url || "");
  const [status, setStatus] = React.useState<"draft" | "published">(
    article?.status === "published" ? "published" : "draft"
  );
  const [publishedAt, setPublishedAt] = React.useState(
    article?.published_at
      ? new Date(article.published_at).toISOString().slice(0, 16)
      : ""
  );
  const [metaTitle, setMetaTitle] = React.useState(article?.meta_title || "");
  const [metaDesc, setMetaDesc] = React.useState(article?.meta_description || "");
  const [ogImage, setOgImage] = React.useState(article?.og_image_url || "");
  const [seoOpen, setSeoOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  // Auto-generate slug from title
  React.useEffect(() => {
    if (!isEditing && title) {
      setSlug(generateSlug(title));
    }
  }, [title, isEditing]);

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const uploadThumbnail = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setIsUploading(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `thumbnail-${Date.now()}.${fileExt}`;
      try {
        const { error } = await supabase.storage
          .from("article-images")
          .upload(`thumbnails/${fileName}`, file, { upsert: true });
        if (error) throw error;
        const { data } = supabase.storage
          .from("article-images")
          .getPublicUrl(`thumbnails/${fileName}`);
        setThumbnailUrl(data.publicUrl);
        toast.success("Thumbnail berhasil diunggah!");
      } catch (err: any) {
        toast.error("Gagal mengunggah: " + err.message);
      } finally {
        setIsUploading(false);
      }
    };
    input.click();
  };

  const handleSubmit = async (submitStatus: "draft" | "published") => {
    if (!title.trim()) {
      toast.error("Judul artikel wajib diisi.");
      return;
    }
    if (!slug.trim()) {
      toast.error("Slug artikel wajib diisi.");
      return;
    }

    setIsSaving(true);
    const payload = {
      title,
      slug,
      excerpt: excerpt || null,
      content: content || null,
      thumbnail_url: thumbnailUrl || null,
      status: submitStatus,
      category_id: categoryId || null,
      meta_title: metaTitle || null,
      meta_description: metaDesc || null,
      og_image_url: ogImage || null,
      published_at: publishedAt
        ? new Date(publishedAt).toISOString()
        : submitStatus === "published"
        ? new Date().toISOString()
        : null,
      tag_ids: selectedTagIds,
    };

    try {
      let res;
      if (isEditing && article) {
        res = await updateArticleAction(article.id, payload);
      } else {
        res = await createArticleAction(payload);
      }
      if (res.success) {
        toast.success(
          submitStatus === "published" ? "Artikel berhasil ditayangkan!" : "Draft tersimpan!"
        );
        router.push("/dashboard/articles");
        router.refresh();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan artikel.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Column */}
      <div className="xl:col-span-2 space-y-5">
        {/* Title */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold">
                Judul Artikel <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="Tulis judul artikel yang menarik..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-base font-medium"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-muted-foreground">Slug (URL)</label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground whitespace-nowrap">/articles/</span>
                <Input
                  placeholder="slug-artikel"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-muted-foreground">Ringkasan (Excerpt)</label>
              <Textarea
                placeholder="Tulis ringkasan singkat artikel (opsional)..."
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        {/* TipTap Editor */}
        <Card>
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold">Konten Artikel</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <TipTapEditor value={content} onChange={setContent} />
          </CardContent>
        </Card>

        {/* SEO Accordion */}
        <Card>
          <button
            type="button"
            onClick={() => setSeoOpen(!seoOpen)}
            className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-muted/30 transition-colors rounded-xl"
          >
            <span className="text-sm font-bold">🔍 Pengaturan SEO (Opsional)</span>
            {seoOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </button>
          {seoOpen && (
            <CardContent className="px-5 pb-5 pt-0 space-y-3 border-t border-border/50">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Meta Title</label>
                <Input
                  placeholder="Judul untuk mesin pencari"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  maxLength={60}
                />
                <p className="text-[10px] text-muted-foreground">{metaTitle.length}/60 karakter</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Meta Description</label>
                <Textarea
                  placeholder="Deskripsi singkat untuk mesin pencari..."
                  value={metaDesc}
                  onChange={(e) => setMetaDesc(e.target.value)}
                  maxLength={160}
                  rows={2}
                />
                <p className="text-[10px] text-muted-foreground">{metaDesc.length}/160 karakter</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">OG Image URL</label>
                <Input
                  placeholder="https://... (URL gambar untuk sharing)"
                  value={ogImage}
                  onChange={(e) => setOgImage(e.target.value)}
                />
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Sidebar Column */}
      <div className="space-y-5">
        {/* Publish Actions */}
        <Card>
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold">Publikasi</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Jadwal Tayang</label>
              <Input
                type="datetime-local"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="text-xs"
              />
              <p className="text-[10px] text-muted-foreground">
                Kosongkan untuk tayang segera. Isi tanggal masa depan untuk penjadwalan.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button
                variant="outline"
                isLoading={isSaving}
                onClick={() => handleSubmit("draft")}
                className="w-full gap-1.5 cursor-pointer font-semibold"
              >
                <Save className="h-4 w-4" /> Simpan sebagai Draft
              </Button>
              <Button
                isLoading={isSaving}
                onClick={() => handleSubmit("published")}
                className="w-full gap-1.5 cursor-pointer font-semibold"
              >
                <Send className="h-4 w-4" /> Tayangkan Sekarang
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Thumbnail */}
        <Card>
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold">Thumbnail / Cover</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-3">
            {thumbnailUrl ? (
              <div className="relative rounded-lg overflow-hidden border border-border">
                <img src={thumbnailUrl} alt="Thumbnail" className="w-full h-36 object-cover" />
                <button
                  type="button"
                  onClick={() => setThumbnailUrl("")}
                  className="absolute top-2 right-2 h-6 w-6 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div
                onClick={uploadThumbnail}
                className="border-2 border-dashed border-border rounded-lg h-36 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
              >
                {isUploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                ) : (
                  <>
                    <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground font-medium">Klik untuk upload gambar</p>
                  </>
                )}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={uploadThumbnail}
              isLoading={isUploading}
              className="w-full gap-1.5 cursor-pointer text-xs"
            >
              <Upload className="h-3.5 w-3.5" /> Ganti Thumbnail
            </Button>
          </CardContent>
        </Card>

        {/* Category */}
        <Card>
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold">Kategori</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <Select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              placeholder="Pilih Kategori"
              options={categories.map((c) => ({ label: c.name, value: c.id }))}
            />
          </CardContent>
        </Card>

        {/* Tags */}
        <Card>
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold">Tag</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant={selectedTagIds.includes(tag.id) ? "default" : "outline"}
                  onClick={() => toggleTag(tag.id)}
                  className="cursor-pointer select-none text-xs py-1 px-2.5 font-medium transition-all"
                >
                  #{tag.name}
                  {selectedTagIds.includes(tag.id) && (
                    <X className="h-3 w-3 ml-1" />
                  )}
                </Badge>
              ))}
              {tags.length === 0 && (
                <p className="text-xs text-muted-foreground">Belum ada tag. Buat di menu Tag.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
