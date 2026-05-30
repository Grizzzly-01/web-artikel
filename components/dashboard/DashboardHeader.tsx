"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { createClient } from "@/lib/supabase/client";
import { Profile } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Sun, Moon, LogOut, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface DashboardHeaderProps {
  profile: Profile;
}

export function DashboardHeader({ profile }: DashboardHeaderProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const supabase = createClient();

  React.useEffect(() => setMounted(true), []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Berhasil keluar.");
    router.push("/");
    router.refresh();
  };

  return (
    <header className="h-16 border-b border-border bg-card/80 backdrop-blur-sm flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3 pl-10 lg:pl-0">
        <h1 className="text-sm font-bold text-muted-foreground">
          Panel Admin
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <Link href="/" target="_blank">
          <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground cursor-pointer hidden sm:flex">
            <ExternalLink className="h-3.5 w-3.5" /> Lihat Website
          </Button>
        </Link>

        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full cursor-pointer text-muted-foreground"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
          onClick={handleLogout}
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Keluar</span>
        </Button>
      </div>
    </header>
  );
}
