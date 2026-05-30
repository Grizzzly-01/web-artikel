import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getTags } from "@/lib/supabase/queries";
import { ArticleForm } from "@/components/dashboard/ArticleForm";
import { FileText } from "lucide-react";

interface EditArticlePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditArticlePage({ params }: EditArticlePageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const [categories, tags, { data: article }] = await Promise.all([
    getCategories(),
    getTags(),
    supabase
      .from("articles")
      .select(`
        *,
        article_tags(
          tag:tags(*)
        )
      `)
      .eq("id", id)
      .single(),
  ]);

  if (!article) {
    notFound();
  }

  // Format the tags from article_tags relation to fit Article's tags property
  const formattedArticle = {
    ...article,
    tags: (article.article_tags || [])
      .map((at: any) => at.tag)
      .filter(Boolean),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <FileText className="h-6 w-6 text-primary" /> Edit Artikel
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Perbarui konten, kategori, thumbnail, atau optimasi SEO untuk artikel ini.
        </p>
      </div>

      <ArticleForm article={formattedArticle} categories={categories} tags={tags} />
    </div>
  );
}
