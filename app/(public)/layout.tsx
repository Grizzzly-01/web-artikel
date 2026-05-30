import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import {
  getSiteSettings,
  getCategories,
  getCurrentUser,
} from "@/lib/supabase/queries";

// Force dynamic rendering because this layout uses cookies() via Supabase auth
export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [siteSettings, categories, user] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getCurrentUser(),
  ]);

  return (
    <>
      <Header user={user} siteSettings={siteSettings} categories={categories} />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
        {children}
      </main>
      <Footer siteSettings={siteSettings} categories={categories} />
    </>
  );
}
