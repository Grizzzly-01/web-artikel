import { getCategories, getTags } from "@/lib/supabase/queries";
import { ArticleForm } from "@/components/dashboard/ArticleForm";
import { FileText } from "lucide-react";

export default async function NewArticlePage() {
  const [categories, tags] = await Promise.all([
    getCategories(),
    getTags(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <FileText className="h-6 w-6 text-primary" /> Tulis Artikel Baru
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Buat dan terbitkan konten berita baru ke portal ARNews.
        </p>
      </div>

      <ArticleForm categories={categories} tags={tags} />
    </div>
  );
}
