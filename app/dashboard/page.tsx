import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import {
  FileText,
  Eye,
  MessageSquare,
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

async function getDashboardData() {
  const supabase = await createClient();

  const [
    { count: totalArticles },
    { count: totalComments },
    { count: totalAuthors },
    { data: viewsData },
    { data: popularArticles },
    { data: recentComments },
    { data: weeklyArticles },
  ] = await Promise.all([
    supabase.from("articles").select("*", { count: "exact", head: true }),
    supabase.from("comments").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("articles").select("view_count"),
    supabase
      .from("articles")
      .select("id, title, slug, view_count, status, published_at, author:profiles(full_name)")
      .eq("status", "published")
      .order("view_count", { ascending: false })
      .limit(5),
    supabase
      .from("comments")
      .select("id, content, status, created_at, user:profiles(full_name), article:articles(title, slug)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("articles")
      .select("created_at")
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: true }),
  ]);

  const totalViews = (viewsData || []).reduce((sum, a) => sum + (a.view_count || 0), 0);

  // Build per-day chart data for last 7 days
  const days: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric" });
    const count = (weeklyArticles || []).filter((a) => {
      const ad = new Date(a.created_at);
      return ad.toDateString() === d.toDateString();
    }).length;
    days.push({ label, count });
  }

  return {
    totalArticles: totalArticles || 0,
    totalViews,
    totalComments: totalComments || 0,
    totalAuthors: totalAuthors || 0,
    popularArticles: popularArticles || [],
    recentComments: recentComments || [],
    weeklyChartData: days,
  };
}

export default async function DashboardPage() {
  const {
    totalArticles,
    totalViews,
    totalComments,
    totalAuthors,
    popularArticles,
    recentComments,
    weeklyChartData,
  } = await getDashboardData();

  const stats = [
    { label: "Total Artikel", value: totalArticles, icon: FileText, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Total Views", value: totalViews.toLocaleString("id"), icon: Eye, color: "text-violet-500", bg: "bg-violet-500/10" },
    { label: "Total Komentar", value: totalComments, icon: MessageSquare, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Total Penulis", value: totalAuthors, icon: Users, color: "text-amber-500", bg: "bg-amber-500/10" },
  ];

  const maxCount = Math.max(...weeklyChartData.map((d) => d.count), 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Ringkasan Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Selamat datang kembali di panel admin ARNews.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-5 flex items-center gap-4">
              <div className={`h-11 w-11 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold tracking-tight truncate">{stat.value}</p>
                <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Weekly Chart */}
        <Card className="xl:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Artikel per Hari (7 Hari Terakhir)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="flex items-end gap-2 h-40">
              {weeklyChartData.map((day) => (
                <div key={day.label} className="flex-1 flex flex-col items-center gap-1.5">
                  <span className="text-xs font-bold text-primary">{day.count > 0 ? day.count : ""}</span>
                  <div
                    className="w-full bg-primary/15 rounded-t-md transition-all duration-500 hover:bg-primary/30 relative group"
                    style={{ height: `${Math.max((day.count / maxCount) * 100, day.count > 0 ? 8 : 4)}%`, minHeight: "4px" }}
                  >
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-primary rounded-t-md"
                      style={{ height: `${Math.max((day.count / maxCount) * 100, day.count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground text-center leading-tight">{day.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Comments */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" /> Komentar Terbaru
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-3">
            {recentComments.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">Belum ada komentar.</p>
            ) : (
              recentComments.map((comment: any) => (
                <div key={comment.id} className="flex gap-2 text-xs">
                  <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {comment.user?.full_name?.charAt(0) || "U"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{comment.user?.full_name || "Pengguna"}</p>
                    <p className="text-muted-foreground line-clamp-1">{comment.content}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {comment.status === "approved" ? (
                        <CheckCircle className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <AlertCircle className="h-3 w-3 text-amber-500" />
                      )}
                      <span className="text-muted-foreground/70">{formatDate(comment.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
            <Link href="/dashboard/comments" className="text-xs text-primary font-semibold hover:underline block text-center pt-1">
              Lihat semua komentar →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Popular Articles Table */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> 5 Artikel Terpopuler
            </CardTitle>
            <Link href="/dashboard/articles" className="text-xs text-primary font-semibold hover:underline">
              Lihat semua
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Judul</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Penulis</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {popularArticles.map((article: any) => (
                  <tr key={article.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/dashboard/articles/${article.id}/edit`}
                        className="font-medium hover:text-primary transition-colors line-clamp-1"
                      >
                        {article.title}
                      </Link>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {formatDate(article.published_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell text-muted-foreground text-xs">
                      {(article.author as any)?.full_name || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          article.status === "published"
                            ? "success"
                            : article.status === "draft"
                            ? "warning"
                            : "secondary"
                        }
                        className="text-[10px] py-0.5 px-2"
                      >
                        {article.status === "published" ? "Tayang" : article.status === "draft" ? "Draft" : "Arsip"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-sm">
                      {article.view_count.toLocaleString("id")}
                    </td>
                  </tr>
                ))}
                {popularArticles.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground text-sm">
                      Belum ada artikel dipublikasikan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
