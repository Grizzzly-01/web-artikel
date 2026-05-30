import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ArticlesTableClient } from "@/components/dashboard/ArticlesTableClient";
import { Plus, FileText } from "lucide-react";

export default async function DashboardArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string; q?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const params = await searchParams;
  const statusFilter = params.status || "all";
  const currentPage = Number(params.page) || 1;
  const searchQuery = params.q || "";
  const limit = 15;
  const from = (currentPage - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("articles")
    .select(
      `id, title, slug, status, view_count, published_at, created_at,
       author:profiles(id, full_name),
       category:categories(name)`,
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  // Role-based filter: authors only see their own
  if (profile?.role === "author") {
    query = query.eq("author_id", user.id);
  }

  if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  if (searchQuery) {
    query = query.ilike("title", `%${searchQuery}%`);
  }

  const { data: articles, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);

  const [{ data: categories }] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" /> Manajemen Artikel
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {count || 0} artikel ditemukan
          </p>
        </div>
        <Link href="/dashboard/articles/new">
          <Button className="gap-1.5 cursor-pointer font-semibold shadow-sm">
            <Plus className="h-4 w-4" /> Tulis Artikel Baru
          </Button>
        </Link>
      </div>

      <ArticlesTableClient
        articles={articles || []}
        categories={categories || []}
        profile={profile}
        currentPage={currentPage}
        totalPages={totalPages}
        statusFilter={statusFilter}
        searchQuery={searchQuery}
      />
    </div>
  );
}
