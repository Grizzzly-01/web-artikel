import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !["admin", "editor", "author"].includes(profile.role)) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar profile={profile} />
      <div className="flex-1 flex flex-col min-w-0 ml-0 lg:ml-64">
        <DashboardHeader profile={profile} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
