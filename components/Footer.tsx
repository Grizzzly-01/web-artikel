import Link from "next/link";
import { SiteSettings, Category } from "@/lib/types";
import { Globe, ShieldAlert, BookOpen } from "lucide-react";

interface FooterProps {
  siteSettings: SiteSettings | null;
  categories: Category[];
}

export function Footer({ siteSettings, categories }: FooterProps) {
  const siteName = siteSettings?.site_name || "ARNews";
  const tagline = siteSettings?.tagline || "Portal Berita Modern Terpercaya";

  return (
    <footer className="w-full bg-card border-t border-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo & Tagline */}
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-black text-lg shadow-md shadow-primary/20 transition-transform duration-200">
                AR
              </div>
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-600 dark:to-indigo-400">
                {siteName}
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              {tagline}. Kami menyajikan artikel berita terkini dengan analisis mendalam, tajam, terpercaya, dan akurat.
            </p>
          </div>

          {/* Categories links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4">
              Kategori Terpopuler
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link href={`/category/${cat.slug}`} className="hover:text-primary transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Pages links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4">
              Halaman
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/search" className="hover:text-primary transition-colors">
                  Pencarian Berita
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-primary transition-colors">
                  Masuk Akun
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-primary transition-colors">
                  Daftar Baru
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer bottom */}
        <div className="border-t border-border mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} {siteName}. Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1">
              <Globe className="h-3 w-3" /> Indonesia
            </span>
            <Link href="/" className="hover:text-foreground transition-colors">
              Syarat & Ketentuan
            </Link>
            <Link href="/" className="hover:text-foreground transition-colors">
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
