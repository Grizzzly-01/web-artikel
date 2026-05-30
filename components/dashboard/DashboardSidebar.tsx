"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Profile } from "@/lib/types";
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  Tags,
  MessageSquare,
  Users,
  Settings,
  ChevronLeft,
  Menu,
} from "lucide-react";

interface DashboardSidebarProps {
  profile: Profile;
}

const navItems = [
  {
    href: "/dashboard",
    label: "Ringkasan",
    icon: LayoutDashboard,
    roles: ["admin", "editor", "author"],
    exact: true,
  },
  {
    href: "/dashboard/articles",
    label: "Artikel",
    icon: FileText,
    roles: ["admin", "editor", "author"],
  },
  {
    href: "/dashboard/categories",
    label: "Kategori",
    icon: FolderOpen,
    roles: ["admin", "editor"],
  },
  {
    href: "/dashboard/tags",
    label: "Tag",
    icon: Tags,
    roles: ["admin", "editor"],
  },
  {
    href: "/dashboard/comments",
    label: "Komentar",
    icon: MessageSquare,
    roles: ["admin", "editor"],
  },
  {
    href: "/dashboard/users",
    label: "Pengguna",
    icon: Users,
    roles: ["admin"],
  },
  {
    href: "/dashboard/settings",
    label: "Pengaturan",
    icon: Settings,
    roles: ["admin", "editor"],
  },
];

export function DashboardSidebar({ profile }: DashboardSidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);

  const filteredNav = navItems.filter((item) =>
    item.roles.includes(profile.role)
  );

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden p-2 rounded-lg bg-card border border-border shadow-md cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-full w-64 bg-card border-r border-border z-40 flex flex-col transition-transform duration-300 shadow-xl lg:shadow-none",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border/80 h-16 shrink-0">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-black text-base shadow-sm">
            AR
          </div>
          <div>
            <p className="font-extrabold text-base leading-none">ARNews</p>
            <p className="text-[10px] text-muted-foreground capitalize font-medium mt-0.5">
              {profile.role} Panel
            </p>
          </div>
          <button
            className="ml-auto lg:hidden cursor-pointer text-muted-foreground hover:text-foreground"
            onClick={() => setIsOpen(false)}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {filteredNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-100",
                isActive(item.href, item.exact)
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <item.icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive(item.href, item.exact) ? "text-primary" : "text-muted-foreground"
                )}
              />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Profile footer */}
        <div className="px-4 py-4 border-t border-border/80">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
              {profile.full_name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{profile.full_name}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{profile.role}</p>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
