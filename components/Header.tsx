"use client";

import * as React from "react";
import LinkNext from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import {
  Search,
  Sun,
  Moon,
  User,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Profile, SiteSettings, Category } from "@/lib/types";
import { toast } from "sonner";

interface HeaderProps {
  user: Profile | null;
  siteSettings: SiteSettings | null;
  categories: Category[];
}

// ─── Search bar that uses useSearchParams ─────────────────────────────────────
// Must be in its own component wrapped by Suspense at the usage site
function HeaderSearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = React.useState(
    searchParams.get("q") || ""
  );

  React.useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/search");
    }
  };

  return (
    <>
      {/* Desktop search bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="hidden sm:flex items-center relative max-w-xs w-full"
      >
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
        <input
          type="search"
          placeholder="Cari berita..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full h-9 pl-9 pr-4 rounded-full border border-border bg-muted/50 focus:bg-card text-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring transition-all"
        />
      </form>
    </>
  );
}

// ─── Mobile search inside the drawer ─────────────────────────────────────────
function MobileSearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = React.useState(
    searchParams.get("q") || ""
  );

  React.useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/search");
    }
  };

  return (
    <form onSubmit={handleSearchSubmit} className="relative w-full">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <input
        type="search"
        placeholder="Cari berita..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full h-10 pl-9 pr-4 rounded-lg border border-border bg-muted/50"
      />
    </form>
  );
}

// ─── Main Header Component ────────────────────────────────────────────────────
export function Header({ user, siteSettings, categories }: HeaderProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = React.useState(false);

  const supabase = createClient();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Berhasil keluar.");
      router.refresh();
      router.push("/");
    } catch (err: any) {
      toast.error("Gagal keluar: " + err.message);
    }
  };

  const siteName = siteSettings?.site_name || "ARNews";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/60 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <LinkNext href="/" className="flex items-center gap-2 group shrink-0">
          <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-black text-xl shadow-md shadow-primary/20 group-hover:scale-105 transition-transform duration-200">
            AR
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-600 dark:to-indigo-400">
            {siteName}
          </span>
        </LinkNext>

        {/* Desktop Categories Menu */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {categories.slice(0, 4).map((cat) => (
            <LinkNext
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="text-muted-foreground hover:text-foreground transition-colors duration-150"
            >
              {cat.name}
            </LinkNext>
          ))}
          {categories.length > 4 && (
            <LinkNext
              href="/search"
              className="text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors duration-150"
            >
              <Compass className="h-4 w-4" /> Jelajah
            </LinkNext>
          )}
        </nav>

        {/* Global Search Bar — wrapped in Suspense to avoid CSR bailout */}
        <React.Suspense
          fallback={
            <div className="hidden sm:flex items-center relative max-w-xs w-full">
              <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
              <div className="w-full h-9 pl-9 pr-4 rounded-full border border-border bg-muted/50 animate-pulse" />
            </div>
          }
        >
          <HeaderSearchBar />
        </React.Suspense>

        {/* Action Elements */}
        <div className="flex items-center gap-2">
          {/* Mobile search indicator */}
          <LinkNext
            href="/search"
            className="sm:hidden p-2 text-muted-foreground hover:text-foreground"
          >
            <Search className="h-5 w-5" />
          </LinkNext>

          {/* Theme Toggle */}
          {mounted && (
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full cursor-pointer h-9 w-9 text-muted-foreground hover:text-foreground"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 animate-in spin-in-90 duration-300" />
              ) : (
                <Moon className="h-4 w-4 animate-in spin-in-90 duration-300" />
              )}
            </Button>
          )}

          {/* User Profile dropdown */}
          {user ? (
            <div className="relative shrink-0">
              <button
                onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                className="flex items-center gap-2 focus:outline-hidden group cursor-pointer"
              >
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.full_name || "Avatar"}
                    className="h-8 w-8 rounded-full object-cover border border-border group-hover:ring-2 group-hover:ring-primary/20 transition-all duration-150"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-all duration-150">
                    {user.full_name?.charAt(0).toUpperCase() || "U"}
                  </div>
                )}
              </button>

              {isUserDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsUserDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-lg border border-border bg-card p-1 shadow-lg z-50 animate-in fade-in-50 slide-in-from-top-1 duration-100">
                    <div className="px-3 py-2 border-b border-border/55">
                      <p className="text-sm font-semibold truncate">
                        {user.full_name || "Nama Pengguna"}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize font-medium">
                        Peran: {user.role}
                      </p>
                    </div>

                    <div className="py-1">
                      <LinkNext
                        href="/dashboard"
                        onClick={() => setIsUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard Admin
                      </LinkNext>

                      <LinkNext
                        href={`/author/${user.id}`}
                        onClick={() => setIsUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
                      >
                        <User className="h-4 w-4" />
                        Profil Publik Anda
                      </LinkNext>
                    </div>

                    <div className="border-t border-border/55 pt-1 mt-1">
                      <button
                        onClick={() => {
                          setIsUserDropdownOpen(false);
                          handleLogout();
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-md transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Keluar Akun
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <LinkNext href="/login">
              <Button
                size="sm"
                className="rounded-full shadow-md font-semibold cursor-pointer"
              >
                Masuk
              </Button>
            </LinkNext>
          )}

          {/* Mobile hamburger menu */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Menu Panel */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-background py-4 px-4 space-y-4 animate-in fade-in-50 slide-in-from-top-2 duration-200">
          {/* Mobile search also needs Suspense */}
          <React.Suspense
            fallback={
              <div className="w-full h-10 rounded-lg border border-border bg-muted/50 animate-pulse" />
            }
          >
            <MobileSearchBar />
          </React.Suspense>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider px-2">
              Kategori Berita
            </p>
            <div className="grid grid-cols-2 gap-1">
              {categories.map((cat) => (
                <LinkNext
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-2 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-all font-medium"
                >
                  {cat.name}
                </LinkNext>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
